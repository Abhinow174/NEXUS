import { useState } from "react";
import { FileText, ChevronDown } from "lucide-react";

export default function SourceCard({ source }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={`source-card ${expanded ? "expanded" : ""}`}>
      <button
        className="source-header"
        onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded}
      >
        <FileText size={14} />
        <span>Page {source.page}</span>
        <ChevronDown
          size={13}
          className={expanded ? "rotated" : ""}
        />
      </button>

      {expanded && (
        <div className="source-content">
          <p className="section-label">{source.filename}</p>
          <p>{source.text}</p>
        </div>
      )}
    </div>
  );
}
