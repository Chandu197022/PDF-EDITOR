import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";

export async function mergePdfs(files) {
  if (files.length < 2) throw new Error("Choose at least two PDF files to merge.");
  const merged = await PDFDocument.create();
  for (const file of files) {
    const source = await PDFDocument.load(await file.arrayBuffer());
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach(page => merged.addPage(page));
  }
  return merged.save();
}

export async function splitPdf(file, rangeText) {
  const source = await PDFDocument.load(await file.arrayBuffer());
  const indexes = parsePageRange(rangeText, source.getPageCount());
  const output = await PDFDocument.create();
  const pages = await output.copyPages(source, indexes);
  pages.forEach(page => output.addPage(page));
  return output.save();
}

export async function rotatePdf(file, angle) {
  const pdf = await PDFDocument.load(await file.arrayBuffer());
  pdf.getPages().forEach(page => {
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + Number(angle)) % 360));
  });
  return pdf.save();
}

export async function addTextToPdf(file, text, options = {}) {
  const pdf = await PDFDocument.load(await file.arrayBuffer());
  const pages = pdf.getPages();
  if (!pages.length) throw new Error("This PDF has no pages.");
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pages[0];
  const { width, height } = page.getSize();
  const size = Number(options.size || 18);
  page.drawText(text, {
    x: 48,
    y: Math.max(48, height - 90),
    size,
    font,
    color: rgb(0.12, 0.16, 0.28),
    maxWidth: Math.max(100, width - 96),
    lineHeight: size * 1.3
  });
  return pdf.save();
}

export async function loadPdfInfo(file) {
  const pdf = await PDFDocument.load(await file.arrayBuffer());
  return { pages: pdf.getPageCount(), size: formatBytes(file.size) };
}

export function parsePageRange(input, pageCount) {
  if (!input?.trim()) throw new Error("Enter pages, for example 1-3,5.");
  const result = new Set();
  for (const part of input.split(",").map(x => x.trim())) {
    if (!part) continue;
    const match = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
    if (!match) throw new Error(`Invalid page range: "${part}".`);
    const start = Number(match[1]);
    const end = Number(match[2] || match[1]);
    if (start < 1 || end < start || end > pageCount) {
      throw new Error(`Page range must be between 1 and ${pageCount}.`);
    }
    for (let page = start; page <= end; page++) result.add(page - 1);
  }
  if (!result.size) throw new Error("No pages selected.");
  return [...result].sort((a, b) => a - b);
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function downloadPdf(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}