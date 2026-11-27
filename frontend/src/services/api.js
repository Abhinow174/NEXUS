import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000",
  timeout: 180000,
});

export async function checkHealth() {
  const response = await api.get("/health");
  return response.data;
}

export async function uploadDocument(file) {
  const formData = new FormData();
  formData.append("file", file);
  const response = await api.post("/upload", formData);
  return response.data;
}

export async function sendMessage(sessionId, question) {
  const response = await api.post("/chat", {
    session_id: sessionId,
    question,
  });
  return response.data;
}

export async function deleteSession(sessionId) {
  const response = await api.delete(`/session/${sessionId}`);
  return response.data;
}
