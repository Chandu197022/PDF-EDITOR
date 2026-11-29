import { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { FileUp, FileText } from "lucide-react";
import { formatBytes } from "../services/pdfService";

export default function UploadBox({ files, setFiles, multiple = false }) {
  const onDrop = useCallback(accepted => {
    setFiles(current => multiple ? [...current, ...accepted] : accepted.slice(0, 1));
  }, [multiple, setFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    multiple
  });

  return <div className="upload-wrap">
    <div {...getRootProps()} className={`dropzone ${isDragActive ? "dragging" : ""}`}>
      <input {...getInputProps()} />
      <div className="upload-icon"><FileUp size={27}/></div>
      <h3>{isDragActive ? "Drop your PDF here" : "Choose a PDF file"}</h3>
      <p>Drag and drop your PDF here, or <span>browse files</span></p>
      <small>PDF files only · processed in your browser</small>
    </div>
    {files.length > 0 && <div className="file-list">
      {files.map((file, index) => <div className="file-row" key={`${file.name}-${index}`}>
        <FileText size={19}/>
        <div className="file-meta"><strong>{file.name}</strong><small>{formatBytes(file.size)}</small></div>
        <button className="remove-file" onClick={() => setFiles(current => current.filter((_, i) => i !== index))}>Remove</button>
      </div>)}
    </div>}
  </div>;
}