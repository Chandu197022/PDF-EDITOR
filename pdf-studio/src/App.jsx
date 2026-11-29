import { useMemo, useState } from "react";
import {
  FileText, Combine, Scissors, RotateCw, Type, ShieldCheck, Menu,
  ArrowRight, Sparkles, Download, LoaderCircle, CheckCircle2, X, FilePlus2
} from "lucide-react";
import UploadBox from "./components/UploadBox";
import {
  mergePdfs, splitPdf, rotatePdf, addTextToPdf, loadPdfInfo,
  downloadPdf
} from "./services/pdfService";

const tools = [
  { id: "edit", name: "Add text to PDF", desc: "Place new text on the first page.", icon: Type, color: "violet" },
  { id: "merge", name: "Merge PDF", desc: "Combine multiple PDFs into one file.", icon: Combine, color: "blue" },
  { id: "split", name: "Split PDF", desc: "Extract the pages you need.", icon: Scissors, color: "orange" },
  { id: "rotate", name: "Rotate PDF", desc: "Rotate every page by 90° or 180°.", icon: RotateCw, color: "green" }
];

export default function App() {
  const [activeTool, setActiveTool] = useState("edit");
  const [files, setFiles] = useState([]);
  const [splitRange, setSplitRange] = useState("1-2");
  const [text, setText] = useState("Your text here");
  const [angle, setAngle] = useState("90");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [fileInfo, setFileInfo] = useState(null);

  const currentTool = useMemo(() => tools.find(t => t.id === activeTool), [activeTool]);

  async function handleFiles(nextFiles) {
    setFiles(nextFiles);
    setFileInfo(null);
    setNotice(null);
    if (nextFiles.length === 1) {
      try { setFileInfo(await loadPdfInfo(nextFiles[0])); } catch { /* invalid PDF is reported when processing */ }
    }
  }

  function selectTool(id) {
    setActiveTool(id);
    setFiles([]);
    setFileInfo(null);
    setNotice(null);
  }

  async function processPdf() {
    setNotice(null);
    if (!files.length) return setNotice({ type: "error", text: "Please choose a PDF file first." });
    if (activeTool === "merge" && files.length < 2) return setNotice({ type: "error", text: "Please add at least two PDF files." });
    setBusy(true);
    try {
      let bytes;
      let filename;
      if (activeTool === "merge") {
        bytes = await mergePdfs(files);
        filename = "merged-document.pdf";
      } else if (activeTool === "split") {
        bytes = await splitPdf(files[0], splitRange);
        filename = "split-pages.pdf";
      } else if (activeTool === "rotate") {
        bytes = await rotatePdf(files[0], angle);
        filename = "rotated-document.pdf";
      } else {
        if (!text.trim()) throw new Error("Enter the text you want to add.");
        bytes = await addTextToPdf(files[0], text.trim());
        filename = "edited-document.pdf";
      }
      downloadPdf(bytes, filename);
      setNotice({ type: "success", text: "Your PDF is ready. The download should begin automatically." });
    } catch (error) {
      setNotice({ type: "error", text: error.message || "Something went wrong while processing this PDF." });
    } finally {
      setBusy(false);
    }
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark"><FileText size={22}/></span><span>PDF<span className="brand-accent">Studio</span></span></a>
      <nav className="nav-links"><a href="#tools">All tools</a><a href="#how">How it works</a><a href="#privacy">Privacy</a></nav>
      <a className="header-cta" href="#workspace">Open editor <ArrowRight size={16}/></a>
    </header>

    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={14}/> SIMPLE PDF TOOLS, RIGHT IN YOUR BROWSER</div>
          <h1>Make PDFs work<br/><span>for you.</span></h1>
          <p className="hero-lead">Edit, merge, split and organise your PDF files with a clean, simple workspace. No account required.</p>
          <a className="primary-button" href="#workspace">Start editing for free <ArrowRight size={17}/></a>
          <div className="trust-line"><ShieldCheck size={16}/> Your files stay on your device in this version</div>
        </div>
        <div className="hero-art">
          <div className="paper paper-back"><div/><div/><div/></div>
          <div className="paper paper-front"><div className="pdf-label">PDF</div><div className="paper-line wide"/><div className="paper-line"/><div className="paper-line short"/><div className="paper-block"/></div>
          <div className="float-chip chip-one"><Combine size={17}/> Merge files</div>
          <div className="float-chip chip-two"><CheckCircle2 size={17}/> Ready to download</div>
        </div>
      </section>

      <section className="tool-section" id="tools">
        <div className="section-heading"><div><div className="eyebrow">YOUR EVERYDAY PDF TOOLKIT</div><h2>Everything you need, in one place.</h2></div><span className="section-note">Free browser-based tools</span></div>
        <div className="tool-grid">
          {tools.map(tool => <button key={tool.id} className={`tool-card ${activeTool === tool.id ? "selected" : ""}`} onClick={() => selectTool(tool.id)}>
            <span className={`tool-icon ${tool.color}`}><tool.icon size={22}/></span><strong>{tool.name}</strong><p>{tool.desc}</p><span className="card-arrow"><ArrowRight size={17}/></span>
          </button>)}
        </div>
      </section>

      <section className="workspace-section" id="workspace">
        <div className="workspace-heading"><div className="eyebrow">PDF WORKSPACE</div><h2>Let's get it done.</h2><p>Select a tool, add your PDF and download the result.</p></div>
        <div className="workspace-card">
          <aside className="tool-sidebar">
            <div className="sidebar-label">PDF TOOLS</div>
            {tools.map(tool => <button key={tool.id} onClick={() => selectTool(tool.id)} className={`sidebar-tool ${activeTool === tool.id ? "active" : ""}`}><tool.icon size={18}/>{tool.name}</button>)}
            <div className="sidebar-tip"><ShieldCheck size={18}/><strong>Private by design</strong><span>Files are processed locally in your browser.</span></div>
          </aside>
          <div className="workspace-main">
            <div className="active-tool-heading"><div className={`tool-icon ${currentTool.color}`}><currentTool.icon size={21}/></div><div><h3>{currentTool.name}</h3><p>{currentTool.desc}</p></div></div>
            <UploadBox files={files} setFiles={handleFiles} multiple={activeTool === "merge"}/>
            {fileInfo && files.length === 1 && <div className="file-info"><CheckCircle2 size={16}/> PDF detected · {fileInfo.pages} pages · {fileInfo.size}</div>}
            {activeTool === "split" && <label className="field-label">Pages to extract <input value={splitRange} onChange={e => setSplitRange(e.target.value)} placeholder="Example: 1-3,5"/></label>}
            {activeTool === "rotate" && <label className="field-label">Rotation angle <select value={angle} onChange={e => setAngle(e.target.value)}><option value="90">90° clockwise</option><option value="180">180°</option><option value="270">270° clockwise</option></select></label>}
            {activeTool === "edit" && <label className="field-label">Text to add to the first page <textarea value={text} onChange={e => setText(e.target.value)} rows="3" placeholder="Type the text you want to add..."/></label>}
            {activeTool === "merge" && <p className="helper-text"><FilePlus2 size={15}/> Add two or more PDFs. They will be merged in the order shown above.</p>}
            {notice && <div className={`notice ${notice.type}`}><span>{notice.text}</span><button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={16}/></button></div>}
            <button className="process-button" disabled={busy || !files.length} onClick={processPdf}>{busy ? <><LoaderCircle className="spin" size={18}/> Processing...</> : <><Download size={18}/> Process & download PDF</>}</button>
            <p className="fine-print">By using this tool, you agree to process files that you have the right to use.</p>
          </div>
        </div>
      </section>

      <section className="how-section" id="how"><div className="eyebrow">THREE SIMPLE STEPS</div><h2>PDF editing, made easy.</h2><div className="steps"><div><span>01</span><strong>Choose a tool</strong><p>Select the PDF task you want to complete.</p></div><div><span>02</span><strong>Add your file</strong><p>Upload or drop your PDF into the workspace.</p></div><div><span>03</span><strong>Download</strong><p>Process your document and save the result.</p></div></div></section>
      <section className="privacy-section" id="privacy"><ShieldCheck size={24}/><div><strong>Your documents stay yours.</strong><p>This starter version processes PDFs in your browser. Files are not sent to a PDF Studio server.</p></div></section>
    </main>
    <footer><a className="brand" href="#"><span className="brand-mark"><FileText size={19}/></span><span>PDF<span className="brand-accent">Studio</span></span></a><span>Independent PDF toolkit · Built with open-source software</span><span>© {new Date().getFullYear()} PDF Studio</span></footer>
  </div>;
}