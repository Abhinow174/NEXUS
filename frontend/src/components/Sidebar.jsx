import {
  Orbit,
  Plus,
  FileText,
  PanelLeftClose,
  Layers,
  BookOpen,
  Database,
  Cpu,
} from "lucide-react";

export default function Sidebar({
  document,
  online,
  onReset,
  onClose,
  busy,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <Orbit size={27} strokeWidth={1.4} />
        <span className="brand-name">NEXUS</span>

        <button
          className="icon-button sidebar-toggle"
          onClick={onClose}
          aria-label="Close sidebar"
        >
          <PanelLeftClose size={17} />
        </button>
      </div>

      <button
        className="new-session"
        onClick={onReset}
        disabled={busy}
      >
        <Plus size={17} />
        New session
      </button>

      <div className="sidebar-section">
        <p className="section-label">WORKSPACE</p>

        {document ? (
          <div className="document-card">
            <FileText size={22} strokeWidth={1.5} />
            <div className="document-info">
              <p className="document-name">{document.filename}</p>
              <span className="muted small">Indexed successfully</span>
            </div>
            <span className="status-dot online" />
          </div>
        ) : (
          <div className="empty-document">
            <FileText size={18} strokeWidth={1.4} />
            <span>No active document</span>
          </div>
        )}
      </div>

      {document && (
        <div className="sidebar-section">
          <p className="section-label">DOCUMENT INSIGHTS</p>

          <div className="stat-row">
            <BookOpen size={15} />
            <span>Pages</span>
            <strong>{document.pages}</strong>
          </div>

          <div className="stat-row">
            <Layers size={15} />
            <span>Text chunks</span>
            <strong>{document.chunks}</strong>
          </div>
        </div>
      )}

      <div className="sidebar-section">
        <p className="section-label">INTELLIGENCE ENGINE</p>

        <div className="engine-row">
          <Cpu size={16} />
          <div>
            <p>Gemini</p>
            <span>Language model</span>
          </div>
        </div>

        <div className="engine-row">
          <Database size={16} />
          <div>
            <p>ChromaDB</p>
            <span>Vector intelligence</span>
          </div>
        </div>
      </div>

      <div className="sidebar-bottom">
        <p className="section-label">SYSTEM STATUS</p>

        <div className="system-status">
          <span className={`status-dot ${online ? "online" : "offline"}`} />
          {online ? "System operational" : "Backend unavailable"}
        </div>

        <div className="version">NEXUS / VERSION 01</div>
      </div>
    </aside>
  );
}
