import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  PanelLeft,
  FileText,
  Orbit,
  X,
  ShieldCheck,
  Zap,
  Layers,
} from "lucide-react";

import Sidebar from "./components/Sidebar";
import IntelligenceOrb from "./components/IntelligenceOrb";
import FileUpload from "./components/FileUpload";
import ChatInterface from "./components/ChatInterface";

import {
  checkHealth,
  uploadDocument,
  sendMessage,
  deleteSession,
} from "./services/api";

export default function App() {
  const [document, setDocument] = useState(null);
  const [messages, setMessages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(
    () => window.innerWidth > 768
  );

  const busy = uploading || thinking || resetting;

  useEffect(() => {
    let mounted = true;

    async function verifyBackend() {
      try {
        await checkHealth();
        if (mounted) setOnline(true);
      } catch {
        if (mounted) setOnline(false);
      }
    }

    verifyBackend();
    const interval = setInterval(verifyBackend, 15000);

    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  function getErrorMessage(error, fallback) {
    const detail = error.response?.data?.detail;
    return typeof detail === "string" ? detail : fallback;
  }

  async function handleUpload(file) {
    if (busy) return;

    setError("");

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a PDF document.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Maximum file size is 10 MB.");
      return;
    }

    setUploading(true);

    try {
      const result = await uploadDocument(file);
      setDocument(result);
      setMessages([]);
    } catch (error) {
      setError(
        getErrorMessage(
          error,
          "Unable to process document. Check your backend."
        )
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSend(question) {
    if (!document || busy || !question.trim()) return;

    setError("");
    setThinking(true);

    setMessages((previous) => [
      ...previous,
      { role: "user", content: question },
    ]);

    try {
      const result = await sendMessage(
        document.session_id,
        question
      );

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content: result.answer,
          sources: result.sources,
        },
      ]);
    } catch (error) {
      setError(
        getErrorMessage(
          error,
          "Unable to generate an answer. Please try again."
        )
      );
    } finally {
      setThinking(false);
    }
  }

  async function handleReset() {
    if (busy) return;

    setResetting(true);
    setError("");

    try {
      if (document) {
        await deleteSession(document.session_id);
      }

      setDocument(null);
      setMessages([]);
    } catch (error) {
      if (error.response?.status === 404) {
        setDocument(null);
        setMessages([]);
      } else {
        setError("Unable to clear the session. Try again.");
      }
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <>
          <div
            className="mobile-overlay"
            onClick={() => setSidebarOpen(false)}
          />

          <Sidebar
            document={document}
            online={online}
            busy={busy}
            onReset={handleReset}
            onClose={() => setSidebarOpen(false)}
          />
        </>
      )}

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            {!sidebarOpen && (
              <button
                className="icon-button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
              >
                <PanelLeft size={19} />
              </button>
            )}

            <Orbit size={19} strokeWidth={1.4} />
            <span className="topbar-brand">NEXUS</span>
            <span className="header-divider" />

            <span className="muted small header-subtitle">
              Document Intelligence
            </span>
          </div>

          {document ? (
            <div className="active-document">
              <FileText size={14} />
              <span>{document.filename}</span>
              <span className="status-dot online" />
            </div>
          ) : (
            <div className="workspace-label">
              <span className={`status-dot ${online ? "online" : "offline"}`} />
              <span className="section-label">WORKSPACE / 01</span>
            </div>
          )}
        </header>

        {error && (
          <div className="error-banner" role="alert">
            <span>{error}</span>

            <button
              className="icon-button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {!document ? (
          <div className="landing-scroll">
            <motion.div
              className="landing"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <IntelligenceOrb active={uploading} />

              <p className="section-label hero-label">
                THE NEXT GENERATION OF DOCUMENT INTELLIGENCE
              </p>

              <h1>Knowledge, connected.</h1>

              <p className="hero-description">
                Go beyond reading. Start understanding.
              </p>

              <FileUpload
                onUpload={handleUpload}
                loading={uploading}
              />

              <div className="feature-strip">
                <span><ShieldCheck size={14} /> Grounded answers</span>
                <span><Zap size={14} /> Semantic retrieval</span>
                <span><Layers size={14} /> Source citations</span>
              </div>

              <div className="workflow-label">
                <span>01 / UPLOAD</span>
                <span>—</span>
                <span>02 / UNDERSTAND</span>
                <span>—</span>
                <span>03 / EXPLORE</span>
              </div>
            </motion.div>

            <footer className="landing-footer">
              <span>NEXUS INTELLIGENCE SYSTEM</span>
              <span>Powered by Retrieval-Augmented Generation</span>
              <span>V.01</span>
            </footer>
          </div>
        ) : (
          <ChatInterface
            key={document.session_id}
            document={document}
            messages={messages}
            loading={thinking || resetting}
            onSend={handleSend}
          />
        )}
      </main>
    </div>
  );
}
