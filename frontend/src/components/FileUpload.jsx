import { useRef, useState } from "react";
import { UploadCloud, LoaderCircle, ArrowUpRight } from "lucide-react";

export default function FileUpload({ onUpload, loading }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);

    if (!loading && event.dataTransfer.files[0]) {
      onUpload(event.dataTransfer.files[0]);
    }
  }

  return (
    <div
      className={`upload-zone ${dragging ? "dragging" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        if (!loading) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        disabled={loading}
        onChange={(event) => {
          const file = event.target.files[0];
          if (file) onUpload(file);
          event.target.value = "";
        }}
      />

      {loading ? (
        <>
          <LoaderCircle size={30} className="spinner" />
          <h3>Understanding your document</h3>
          <p>Extracting, embedding and indexing your knowledge.</p>

          <div className="processing-track">
            <div className="processing-bar" />
          </div>

          <span className="section-label">PROCESSING DOCUMENT</span>
        </>
      ) : (
        <>
          <div className="upload-icon">
            <UploadCloud size={25} strokeWidth={1.4} />
          </div>

          <h3>Drop your document here</h3>
          <p>PDF format · Maximum 10 MB</p>

          <button
            className="primary-button"
            onClick={() => inputRef.current?.click()}
          >
            Browse files
            <ArrowUpRight size={15} />
          </button>
        </>
      )}
    </div>
  );
}
