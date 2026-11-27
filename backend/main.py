import os
import uuid
import time
import asyncio
import logging

from collections import defaultdict, deque
from contextlib import asynccontextmanager, suppress
from threading import RLock

from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from rag import process_document, generate_answer

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configuration

MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_SESSIONS = 5
SESSION_TTL = 30 * 60
CLEANUP_INTERVAL = 60

UPLOAD_LIMIT = 3
CHAT_LIMIT = 5

GLOBAL_CHAT_RPM = int(os.getenv("GLOBAL_CHAT_RPM", "5"))
GLOBAL_CHAT_DAILY = int(os.getenv("GLOBAL_CHAT_DAILY", "50"))
GLOBAL_UPLOAD_RPM = 3

sessions = {}
session_lock = RLock()

rate_lock = RLock()
rate_buckets = defaultdict(deque)


# Rate limiting

def enforce_rate_limits(rules):
    now = time.monotonic()

    with rate_lock:
        for key, limit, window in rules:
            bucket = rate_buckets[key]

            while bucket and now - bucket[0] >= window:
                bucket.popleft()

            if len(bucket) >= limit:
                retry_after = max(
                    1,
                    int(window - (now - bucket[0])) + 1
                )

                raise HTTPException(
                    status_code=429,
                    detail="Rate limit reached. Please try again later.",
                    headers={"Retry-After": str(retry_after)}
                )

        for key, _, _ in rules:
            rate_buckets[key].append(now)


def client_ip(request):
    return request.client.host if request.client else "unknown"


# Vector collection cleanup

def destroy_document(document):
    if not document:
        return

    try:
        document["vectorstore"].delete_collection()
    except Exception:
        logger.exception("Vector collection cleanup failed")


def cleanup_sessions():
    now = time.monotonic()
    expired = []

    with session_lock:
        for session_id, session in list(sessions.items()):
            if session["busy"]:
                continue

            if now - session["last_access"] >= SESSION_TTL:
                expired.append(session["document"])
                sessions.pop(session_id, None)

    for document in expired:
        destroy_document(document)

    if expired:
        logger.info("Removed %s expired sessions", len(expired))

    with rate_lock:
        for key, bucket in list(rate_buckets.items()):
            window = 86400 if key == "global_chat_daily" else 60

            while bucket and now - bucket[0] >= window:
                bucket.popleft()

            if not bucket:
                rate_buckets.pop(key, None)


async def cleanup_loop():
    while True:
        await asyncio.sleep(CLEANUP_INTERVAL)
        await run_in_threadpool(cleanup_sessions)


@asynccontextmanager
async def lifespan(app):
    task = asyncio.create_task(cleanup_loop())

    try:
        yield
    finally:
        task.cancel()

        with suppress(asyncio.CancelledError):
            await task

        with session_lock:
            documents = [
                session["document"]
                for session in sessions.values()
            ]
            sessions.clear()

        for document in documents:
            await run_in_threadpool(destroy_document, document)


# FastAPI initialization

app = FastAPI(
    title="NEXUS API",
    description="NEXUS Document Intelligence Backend",
    version="1.1.0",
    lifespan=lifespan
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"]
)


# Request models

class ChatRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=64)
    question: str = Field(min_length=1, max_length=4000)


# Home endpoint

@app.get("/")
def home():
    return {
        "name": "NEXUS",
        "description": "Document Intelligence API",
        "version": "1.1.0",
        "status": "online"
    }


# Health endpoint

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "NEXUS API"
    }


# PDF upload

@app.post("/upload")
async def upload_document(
    request: Request,
    file: UploadFile = File(...)
):
    try:
        enforce_rate_limits([
            (f"upload:{client_ip(request)}", UPLOAD_LIMIT, 60),
            ("global_upload", GLOBAL_UPLOAD_RPM, 60)
        ])

        filename = file.filename or "document.pdf"

        if not filename.lower().endswith(".pdf"):
            raise HTTPException(
                status_code=400,
                detail="Only PDF files are supported."
            )

        contents = await file.read(MAX_FILE_SIZE + 1)

    finally:
        await file.close()

    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Maximum file size is 10 MB."
        )

    if b"%PDF-" not in contents[:1024]:
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file."
        )

    await run_in_threadpool(cleanup_sessions)

    session_id = uuid.uuid4().hex

    with session_lock:
        if len(sessions) >= MAX_SESSIONS:
            raise HTTPException(
                status_code=503,
                detail="Session capacity reached. Try again later."
            )

        sessions[session_id] = {
            "document": None,
            "last_access": time.monotonic(),
            "busy": True
        }

    document = None
    success = False

    try:
        document = await run_in_threadpool(
            process_document,
            contents,
            filename
        )

        response = {
            "status": "success",
            "session_id": session_id,
            "filename": document["filename"],
            "pages": document["pages"],
            "readable_pages": document["readable_pages"],
            "chunks": document["chunks"]
        }

        with session_lock:
            sessions[session_id] = {
                "document": document,
                "last_access": time.monotonic(),
                "busy": False
            }

        success = True
        return response

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception:
        logger.exception("Document processing failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to process document."
        )

    finally:
        if not success:
            with session_lock:
                sessions.pop(session_id, None)

            await run_in_threadpool(
                destroy_document,
                document
            )


# Chat endpoint

@app.post("/chat")
def chat(request: ChatRequest, http_request: Request):

    question = request.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )

    cleanup_sessions()

    with session_lock:
        session = sessions.get(request.session_id)

        if session is None or session["document"] is None:
            raise HTTPException(
                status_code=404,
                detail="Session expired or not found. Upload a PDF first."
            )

        if session["busy"]:
            raise HTTPException(
                status_code=409,
                detail="A request is already being processed."
            )

        enforce_rate_limits([
            (
                f"chat:{client_ip(http_request)}",
                CHAT_LIMIT,
                60
            ),
            ("global_chat", GLOBAL_CHAT_RPM, 60),
            ("global_chat_daily", GLOBAL_CHAT_DAILY, 86400)
        ])

        session["busy"] = True
        session["last_access"] = time.monotonic()
        document = session["document"]

    # The global session lock is released before generation.

    try:
        result = generate_answer(
            document["retriever"],
            question
        )

        return {
            "status": "success",
            "answer": result["answer"],
            "sources": result["sources"]
        }

    except Exception:
        logger.exception("Answer generation failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to generate an answer. Try again later."
        )

    finally:
        with session_lock:
            session["busy"] = False
            session["last_access"] = time.monotonic()


# Delete session

@app.delete("/session/{session_id}")
def delete_session(session_id: str):

    with session_lock:
        session = sessions.get(session_id)

        if session is None:
            raise HTTPException(
                status_code=404,
                detail="Session not found."
            )

        if session["busy"]:
            raise HTTPException(
                status_code=409,
                detail="Session is currently processing a request."
            )

        sessions.pop(session_id, None)

    destroy_document(session["document"])

    return {
        "status": "success",
        "message": "Session deleted."
    }
