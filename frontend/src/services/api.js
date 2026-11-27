import axios from "axios";
import { Client, handle_file } from "@gradio/client";

const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8000";

const API_MODE =
  import.meta.env.VITE_API_MODE || "fastapi";

const HF_SPACE =
  import.meta.env.VITE_HF_SPACE ||
  "abhinowOp/nexus-backend";

const api = axios.create({
  baseURL: API_URL,
  timeout: 180000,
});

let clientPromise = null;

async function getClient() {
  if (!clientPromise) {
    clientPromise = Client.connect(HF_SPACE).catch((error) => {
      clientPromise = null;
      throw error;
    });
  }

  return clientPromise;
}

async function predict(endpoint, inputs = []) {
  try {
    const client = await getClient();

    const result = await client.predict(
      endpoint,
      inputs
    );

    const data = result.data?.[0];

    if (!data) {
      throw new Error("Empty response from NEXUS backend.");
    }

    return data;
  } catch (error) {
    const message =
      error?.message ||
      "Unable to connect to NEXUS backend.";

    const normalizedError = new Error(message);

    normalizedError.response = {
      data: {
        detail: message,
      },
    };

    throw normalizedError;
  }
}

export async function checkHealth() {
  if (API_MODE === "gradio") {
    return predict("/health");
  }

  const response = await api.get("/health");
  return response.data;
}

export async function uploadDocument(file) {
  if (API_MODE === "gradio") {
    return predict("/upload", [
      handle_file(file),
    ]);
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post(
    "/upload",
    formData
  );

  return response.data;
}

export async function sendMessage(sessionId, question) {
  if (API_MODE === "gradio") {
    return predict("/chat", [
      sessionId,
      question,
    ]);
  }

  const response = await api.post("/chat", {
    session_id: sessionId,
    question,
  });

  return response.data;
}

export async function deleteSession(sessionId) {
  if (API_MODE === "gradio") {
    return predict("/delete_session", [
      sessionId,
    ]);
  }

  const response = await api.delete(
    `/session/${sessionId}`
  );

  return response.data;
}
