# NEXUS — Document Intelligence

An AI-powered document intelligence platform built using
Retrieval-Augmented Generation (RAG).

NEXUS transforms PDF documents into interactive knowledge
bases, enabling users to ask natural language questions
and receive context-grounded answers with page-level
source citations.

## Features

- Drag-and-drop PDF upload
- Semantic document search
- Retrieval-Augmented Generation
- Local Hugging Face embeddings
- MMR-based document retrieval
- Page-level source citations
- Markdown and LaTeX rendering
- Independent document sessions
- Automatic session expiration
- API rate limiting
- Responsive monochrome interface
- Animated intelligence visualization
- Docker-ready backend

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Styling | Tailwind CSS, Custom CSS |
| Animations | Framer Motion |
| Icons | Lucide React |
| Backend | FastAPI, Python |
| RAG Framework | LangChain |
| Language Model | Gemini 3.1 Flash-Lite |
| Embeddings | all-MiniLM-L6-v2 |
| Vector Database | ChromaDB |
| PDF Processing | PyPDF |
| Retrieval Strategy | Maximum Marginal Relevance |
| Containerization | Docker |

## System Architecture

```mermaid
flowchart TD
    A[React Frontend] --> B[FastAPI Backend]
    B --> C[PDF Processing]
    C --> D[Text Extraction]
    D --> E[Recursive Text Chunking]
    E --> F[Hugging Face Embeddings]
    F --> G[ChromaDB Vector Store]

    A --> H[User Question]
    H --> B
    B --> I[MMR Retriever]
    G --> I
    I --> J[Prompt Augmentation]
    J --> K[Gemini LLM]
    K --> L[Answer and Source Citations]
    L --> A
```

## RAG Pipeline

### Document Indexing

1. Validate the uploaded PDF.
2. Extract text using PyPDF.
3. Preserve page-level metadata.
4. Split text into overlapping chunks.
5. Generate 384-dimensional vector embeddings.
6. Store embeddings in an independent ChromaDB collection.

### Question Answering

1. Receive a natural language question.
2. Retrieve relevant document chunks using MMR.
3. Augment the prompt with retrieved context.
4. Generate a grounded answer using Gemini.
5. Return the answer with retrieved source passages.

## Retrieval Configuration

| Parameter | Value |
|---|---|
| Chunk size | 1000 characters |
| Chunk overlap | 200 characters |
| Embedding dimensions | 384 |
| Retrieval method | MMR |
| Candidate chunks | 10 |
| Retrieved chunks | 4 |
| MMR lambda | 0.5 |
| LLM temperature | 0 |

## Project Structure

```text
NEXUS/
├── backend/
│   ├── main.py
│   ├── rag.py
│   ├── requirements.txt
│   ├── requirements-lock.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatInterface.jsx
│   │   │   ├── FileUpload.jsx
│   │   │   ├── IntelligenceOrb.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   └── SourceCard.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Local Installation

### Prerequisites

- Python 3.12
- Node.js
- npm
- uv
- Google Gemini API key

### Backend Setup

```bash
cd backend

uv venv --python 3.12
source .venv/bin/activate

uv pip install -r requirements.txt

cp .env.example .env
```

Add your Gemini API key to the backend `.env` file:

```env
GOOGLE_API_KEY=your_api_key_here
```

Start the backend:

```bash
uvicorn main:app --port 8000
```

Backend URL:

http://localhost:8000

Interactive API documentation:

http://localhost:8000/docs

### Frontend Setup

Open a separate terminal:

```bash
cd frontend

npm install
cp .env.example .env
npm run dev
```

Frontend URL:

http://localhost:5173

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | / | API information |
| GET | /health | Backend health check |
| POST | /upload | Upload and index a PDF |
| POST | /chat | Query an indexed document |
| DELETE | /session/{session_id} | Delete a document session |

### Chat Request

```json
{
  "session_id": "your_session_id",
  "question": "Explain the key concepts in this document."
}
```

### Chat Response

```json
{
  "status": "success",
  "answer": "Generated answer with page references.",
  "sources": [
    {
      "page": 1,
      "text": "Retrieved document passage",
      "filename": "document.pdf"
    }
  ]
}
```

## Resource Management

| Configuration | Default |
|---|---|
| Maximum PDF size | 10 MB |
| Maximum pages | 200 |
| Maximum text chunks | 1000 |
| Maximum extracted characters | 800000 |
| Maximum active sessions | 5 |
| Session inactivity timeout | 30 minutes |
| Cleanup interval | 60 seconds |
| Global chat requests per minute | 5 |
| Global chat requests per 24 hours | 50 |
| Maximum question length | 4000 characters |

## Security and Reliability

- Server-side PDF validation
- File size and document resource limits
- Per-IP and global API rate limiting
- Environment-based secret management
- Configurable CORS policy
- Thread-safe model initialization
- Session-level concurrency control
- Automatic vector collection cleanup
- Context-grounding and prompt injection mitigation

These measures provide baseline protection for a lightweight
application and are not a substitute for production-grade
authentication, sandboxing or abuse prevention.

## Deployment

The planned deployment architecture consists of:

- Vercel for the React frontend
- Hugging Face Spaces for the Dockerized FastAPI backend
- Google Gemini API for language model inference

The application currently runs locally.

## Current Limitations

- Text-based PDFs only; OCR is not supported.
- Single-document sessions.
- Questions are processed independently without conversational memory.
- Sessions and rate limits are stored in memory.
- Session data is lost when the backend restarts.
- Retrieved passages may not always contain sufficient context.
- Generated answers may contain inaccuracies.

## Future Improvements

- Conversational RAG with chat memory
- Multi-document retrieval
- Hybrid semantic and keyword search
- Cross-encoder reranking
- OCR for scanned documents
- Streaming LLM responses
- User authentication
- Persistent document storage
- RAG evaluation using faithfulness and relevance metrics
- Observability and tracing
- Agentic RAG workflows

## Author

Abhinav Roshan Singh

Computer Engineering | AI/ML | Generative AI

---

Built with FastAPI, React, LangChain, ChromaDB,
Hugging Face and Google Gemini.
