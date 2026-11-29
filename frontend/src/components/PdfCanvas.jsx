import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export default function PdfCanvas({ file, pageNumber, selectedBox }) {
  const canvasRef = useRef(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    let task;
    async function render() {
      if (!file) return;
      setError("");
      try {
        const bytes = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
        if (cancelled) return;
        const page = await pdf.getPage(pageNumber);
        const hostWidth = canvasRef.current?.parentElement?.clientWidth || 680;
        const natural = page.getViewport({ scale: 1 });
        const scale = Math.min(1.45, (hostWidth - 36) / natural.width);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        task = page.render({ canvasContext: context, viewport });
        await task.promise;
      } catch (e) {
        if (!cancelled) setError("Could not preview this PDF page. You can still try processing the document.");
      }
    }
    render();
    return () => { cancelled = true; try { task?.cancel(); } catch {} };
  }, [file, pageNumber]);

  return <div className="pdf-preview">
    {error && <div className="preview-error">{error}</div>}
    <div className="canvas-wrap">
      <canvas ref={canvasRef}/>
      {selectedBox && <div className="selection-note">Selected text is highlighted in the text list</div>}
    </div>
  </div>;
}