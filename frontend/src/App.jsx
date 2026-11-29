import { useEffect, useMemo, useState } from "react";
import {
  FileText, Upload, Search, Replace, Combine, Scissors, RotateCw,
  Download, ShieldCheck, ChevronLeft, ChevronRight, LoaderCircle,
  CheckCircle2, AlertCircle, Trash2, Sparkles
} from "lucide-react";
import PdfCanvas from "./components/PdfCanvas";
import { inspectPdf, replacePdfText, transformPdf, saveBlob, healthCheck } from "./services/api";

const tools = [
  { id: "edit", label: "Edit existing text", icon: Replace },
  { id: "merge", label: "Merge PDFs", icon: Combine },
  { id: "split", label: "Split PDF", icon: Scissors },
  { id: "rotate", label: "Rotate PDF", icon: RotateCw }
];

function App() {
  const [tool, setTool] = useState("edit");
  const [files, setFiles] = useState([]);
  const [info, setInfo] = useState(null);
  const [selected, setSelected] = useState(null);
  const [replacement, setReplacement] = useState("");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [range, setRange] = useState("1-2");
  const [angle, setAngle] = useState("90");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const [apiStatus, setApiStatus] = useState("checking");

  useEffect(() => { healthCheck().then(() => setApiStatus("online")).catch(() => setApiStatus("offline")); }, []);

  const file = files[0] || null;
  const pageItems = useMemo(() => (info?.items || []).filter(x => x.page === page), [info, page]);
  const filteredItems = useMemo(() => pageItems.filter(x => x.text.toLowerCase().includes(query.toLowerCase())), [pageItems, query]);

  function changeTool(id) {
    setTool(id); setFiles([]); setInfo(null); setSelected(null); setMessage(null);
  }

  async function chooseFiles(list) {
    const picked = Array.from(list || []);
    setFiles(tool === "merge" ? picked : picked.slice(0, 1));
    setInfo(null); setSelected(null); setMessage(null);
    if (tool === "edit" && picked[0]) {
      setBusy(true);
      try {
        const result = await inspectPdf(picked[0]);
        setInfo(result);
        setPage(1);
        setMessage({ type: "success", text: `Found ${result.items.length} selectable text blocks across ${result.page_count} pages.` });
      } catch (e) {
        setMessage({ type: "error", text: e.message });
      } finally { setBusy(false); }
    }
  }

  function selectItem(item) {
    setSelected(item);
    setReplacement(item.text);
    setPage(item.page);
  }

  async function run() {
    setMessage(null);
    if (!files.length) return setMessage({ type: "error", text: "Choose a PDF file first." });
    setBusy(true);
    try {
      if (tool === "edit") {
        if (!selected) throw new Error("Select a text block from the extracted text list first.");
        if (!replacement.trim()) throw new Error("Replacement text cannot be empty. Use the remove option only if you intend to redact the text.");
        const response = await replacePdfText(file, selected.page, selected.bbox, replacement);
        saveBlob(await response.blob(), "pdf-studio-edited.pdf");
        setMessage({ type: "success", text: "Replacement completed. Review the downloaded PDF carefully for spacing and formatting." });
      } else if (tool === "merge") {
        if (files.length < 2) throw new Error("Choose at least two PDFs to merge.");
        const response = await transformPdf("/api/merge", files);
        saveBlob(await response.blob(), "merged.pdf");
        setMessage({ type: "success", text: "PDFs merged successfully." });
      } else if (tool === "split") {
        const response = await transformPdf("/api/split", [file], { page_range: range });
        saveBlob(await response.blob(), "split-pages.pdf");
        setMessage({ type: "success", text: "Selected pages exported successfully." });
      } else {
        const response = await transformPdf("/api/rotate", [file], { angle });
        saveBlob(await response.blob(), "rotated.pdf");
        setMessage({ type: "success", text: "PDF pages rotated successfully." });
      }
    } catch (e) {
      setMessage({ type: "error", text: e.message });
    } finally { setBusy(false); }
  }

  return <div className="app">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-icon"><FileText/></span>PDF<span>Studio</span></a>
      <nav><a href="#tools">Tools</a><a href="#editor">Workspace</a><a href="#privacy">Privacy</a></nav>
      <span className={`api-pill ${apiStatus}`}><i/> API {apiStatus}</span>
    </header>

    <main>
      <section className="hero">
        <div className="eyebrow"><Sparkles size={14}/> YOUR PDF WORKSPACE</div>
        <h1>Edit your PDFs.<br/><em>Keep moving.</em></h1>
        <p>Replace existing text, merge documents, extract pages and rotate PDFs in one simple workspace.</p>
        <a className="cta" href="#editor">Open PDF editor <ChevronRight size={17}/></a>
        <div className="hero-foot"><ShieldCheck size={15}/> Files are processed by your connected PDF Studio API.</div>
      </section>

      <section id="tools" className="tools">
        <div className="section-title"><div><div className="eyebrow">PDF TOOLKIT</div><h2>What would you like to do?</h2></div></div>
        <div className="tool-grid">{tools.map(t => <button key={t.id} className={`tool-card ${tool === t.id ? "active" : ""}`} onClick={() => changeTool(t.id)}><t.icon/><strong>{t.label}</strong><small>{t.id === "edit" ? "Find and replace existing page text" : t.id === "merge" ? "Combine documents in order" : t.id === "split" ? "Export selected page ranges" : "Rotate every page"}</small></button>)}</div>
      </section>

      <section id="editor" className="workspace">
        <div className="workspace-head"><div className="eyebrow">WORKSPACE</div><h2>{tools.find(t => t.id === tool)?.label}</h2><p>Upload a PDF and choose an operation.</p></div>
        <div className="work-card">
          <aside className="sidebar">
            <div className="side-label">TOOLS</div>
            {tools.map(t => <button key={t.id} onClick={() => changeTool(t.id)} className={tool === t.id ? "chosen" : ""}><t.icon size={17}/>{t.label}</button>)}
            <div className="privacy"><ShieldCheck size={18}/><b>Document privacy</b><small>Temporary in-memory processing. Files are not saved to a permanent server folder.</small></div>
          </aside>
          <div className="work-main">
            <label className="upload">
              <Upload size={23}/><b>{files.length ? `${files.length} file(s) selected` : "Choose PDF file(s)"}</b>
              <small>PDF only · {tool === "merge" ? "Select two or more files" : "One file at a time"}</small>
              <input type="file" accept="application/pdf,.pdf" multiple={tool === "merge"} onChange={e => chooseFiles(e.target.files)}/>
            </label>
            {files.length > 0 && <div className="file-chips">{files.map((f,i)=><span key={`${f.name}-${i}`}><FileText size={14}/>{f.name}<button onClick={() => setFiles(curr => curr.filter((_,j)=>j!==i))} aria-label="Remove file"><Trash2 size={13}/></button></span>)}</div>}

            {tool === "edit" && file && info && <div className="editor-grid">
              <div className="preview-panel">
                <div className="panel-head"><b>Page preview</b><div className="page-nav"><button disabled={page<=1} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={16}/></button><span>{page} / {info.page_count}</span><button disabled={page>=info.page_count} onClick={()=>setPage(p=>p+1)}><ChevronRight size={16}/></button></div></div>
                <PdfCanvas file={file} pageNumber={page} selectedBox={selected?.bbox}/>
              </div>
              <div className="text-panel">
                <div className="panel-head"><b>Text found on page</b><span>{pageItems.length} blocks</span></div>
                <div className="search"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search page text"/></div>
                <div className="text-list">{filteredItems.map(item=><button key={item.id} onClick={()=>selectItem(item)} className={selected?.id===item.id ? "selected" : ""}><span>{item.text}</span><small>{item.font_size.toFixed(1)} pt · {item.font}</small></button>)}{filteredItems.length===0&&<p className="empty">No text blocks found on this page.</p>}</div>
                <label className="replace-label">Replacement text<textarea value={replacement} onChange={e=>setReplacement(e.target.value)} rows={3} placeholder="Select a text block above, then enter replacement text."/></label>
                <p className="hint">The selected text area is permanently redacted in the output, then replacement text is inserted. Always review the result.</p>
              </div>
            </div>}

            {tool === "split" && <label className="field">Pages to extract<input value={range} onChange={e=>setRange(e.target.value)} placeholder="e.g. 1-3,5"/></label>}
            {tool === "rotate" && <label className="field">Rotation<select value={angle} onChange={e=>setAngle(e.target.value)}><option value="90">90° clockwise</option><option value="180">180°</option><option value="270">270° clockwise</option></select></label>}
            {tool === "merge" && <p className="hint">Files will be merged in the order selected. Choose at least two PDFs.</p>}
            {message && <div className={`message ${message.type}`}><span>{message.type==="success"?<CheckCircle2 size={17}/>:<AlertCircle size={17}/>}</span>{message.text}</div>}
            <button className="run" disabled={busy || !files.length || (tool==="edit" && !selected)} onClick={run}>{busy?<><LoaderCircle className="spin"/> Processing…</>:<><Download size={17}/> {tool==="edit"?"Replace text & download":"Process & download PDF"}</>}</button>
            <small className="disclaimer">Text replacement works on selectable text in text-based PDFs. Scanned documents need OCR. Font matching and line layout may vary.</small>
          </div>
        </div>
      </section>

      <section className="privacy-banner" id="privacy"><ShieldCheck/><div><b>Privacy-conscious processing</b><p>Uploads are handled in memory and are not written to persistent storage. Use documents you have permission to edit.</p></div></section>
    </main>
    <footer><b>PDF Studio</b><span>Independent PDF toolkit · Open-source components</span><span>© {new Date().getFullYear()}</span></footer>
  </div>;
}
export default App;