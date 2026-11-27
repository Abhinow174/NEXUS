import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  ArrowUp,
  Orbit,
  Copy,
  Check,
  LoaderCircle,
  ArrowUpRight,
} from "lucide-react";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

import SourceCard from "./SourceCard";
import "katex/dist/katex.min.css";

function Message({ message }) {
  const [copied, setCopied] = useState(false);

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  if (message.role === "user") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="user-message"
      >
        {message.content}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="assistant-message"
    >
      <div className="assistant-avatar">
        <Orbit size={25} strokeWidth={1.4} />
      </div>

      <div className="assistant-content">
        <p className="section-label assistant-label">
          NEXUS / INTELLIGENCE
        </p>

        <div className="markdown-content">
          <ReactMarkdown
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeKatex]}
          >
            {message.content}
          </ReactMarkdown>
        </div>

        {message.sources?.length > 0 && (
          <div className="sources-section">
            <p className="section-label">RETRIEVED SOURCES</p>

            <div className="sources-list">
              {message.sources.map((source, index) => (
                <SourceCard key={index} source={source} />
              ))}
            </div>
          </div>
        )}

        <button
          className="icon-button copy-button"
          onClick={copyAnswer}
          aria-label="Copy answer"
          title="Copy answer"
        >
          {copied ? <Check size={15} /> : <Copy size={15} />}
        </button>
      </div>
    </motion.div>
  );
}

export default function ChatInterface({
  messages,
  onSend,
  loading,
  document,
}) {
  const [question, setQuestion] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function submit(event) {
    event?.preventDefault();

    if (!question.trim() || loading || !document) return;

    onSend(question.trim());
    setQuestion("");
  }

  return (
    <div className="chat-layout">
      <div className="chat-scroll">
        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="chat-welcome">
              <Orbit size={48} strokeWidth={1} />

              <p className="section-label">DOCUMENT INDEXED</p>
              <h2>Your knowledge awaits.</h2>
              <p>{document.filename} is ready to explore.</p>

              <div className="suggestions">
                {[
                  "Summarize this document",
                  "Explain the key concepts",
                  "What are the main takeaways?",
                ].map((text) => (
                  <button
                    key={text}
                    onClick={() => onSend(text)}
                    disabled={loading}
                  >
                    {text}
                    <ArrowUpRight size={13} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <Message key={index} message={message} />
          ))}

          {loading && (
            <div className="thinking">
              <LoaderCircle size={18} className="spinner" />
              <span>Retrieving knowledge...</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className="composer-wrapper">
        <form className="chat-composer" onSubmit={submit}>
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="What would you like to understand?"
            rows={2}
            maxLength={4000}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                submit();
              }
            }}
          />

          <div className="composer-footer">
            <span className="section-label">
              GEMINI / RAG ENABLED
            </span>

            <button
              type="submit"
              className="send-button"
              disabled={loading || !question.trim()}
              aria-label="Send message"
            >
              <ArrowUp size={19} />
            </button>
          </div>
        </form>

        <p className="disclaimer">
          AI can make mistakes. Verify important information
          against the retrieved sources.
        </p>
      </div>
    </div>
  );
}
