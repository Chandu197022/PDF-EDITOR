import io
import json
import os
import re
from typing import List

import fitz
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

app = FastAPI(title="PDF Studio API", version="2.0.0")

origins = [x.strip() for x in os.getenv("FRONTEND_ORIGINS", "*").split(",") if x.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if "*" in origins else origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

MAX_FILE_BYTES = 25 * 1024 * 1024


async def read_pdf(upload: UploadFile) -> bytes:
    if not upload.filename or not upload.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Please upload a PDF file.")
    data = await upload.read(MAX_FILE_BYTES + 1)
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(413, "File is larger than the 25 MB limit.")
    if not data.startswith(b"%PDF"):
        raise HTTPException(400, "The uploaded file does not appear to be a valid PDF.")
    return data


def open_pdf(data: bytes) -> fitz.Document:
    try:
        return fitz.open(stream=data, filetype="pdf")
    except Exception as exc:
        raise HTTPException(400, f"Could not open PDF: {exc}")


def pdf_response(data: bytes, filename: str):
    return StreamingResponse(
        io.BytesIO(data),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


def parse_range(value: str, count: int):
    if not value.strip():
        raise HTTPException(400, "Enter pages, for example 1-3,5.")
    selected = set()
    for part in value.split(","):
        part = part.strip()
        match = re.fullmatch(r"(\d+)(?:\s*-\s*(\d+))?", part)
        if not match:
            raise HTTPException(400, f"Invalid page range: {part}")
        start = int(match.group(1))
        end = int(match.group(2) or start)
        if start < 1 or end < start or end > count:
            raise HTTPException(400, f"Page numbers must be between 1 and {count}.")
        selected.update(range(start - 1, end))
    return sorted(selected)


@app.get("/")
def root():
    return {"name": "PDF Studio API", "status": "ok", "docs": "/docs"}


@app.get("/api/health")
def health():
    return {"status": "ok", "engine": "PyMuPDF"}


@app.post("/api/inspect")
async def inspect_pdf(file: UploadFile = File(...)):
    data = await read_pdf(file)
    doc = open_pdf(data)
    items = []
    try:
        for page_index, page in enumerate(doc):
            raw = page.get_text("dict")
            for block in raw.get("blocks", []):
                if "lines" not in block:
                    continue
                for line in block["lines"]:
                    for span in line.get("spans", []):
                        text = span.get("text", "").strip()
                        bbox = span.get("bbox")
                        if not text or not bbox:
                            continue
                        items.append({
                            "id": f"{page_index}-{len(items)}",
                            "page": page_index + 1,
                            "text": text,
                            "bbox": [round(float(v), 2) for v in bbox],
                            "font": span.get("font", "Helvetica"),
                            "font_size": round(float(span.get("size", 11)), 2),
                            "color": int(span.get("color", 0)),
                            "flags": int(span.get("flags", 0))
                        })
        return {"page_count": doc.page_count, "items": items}
    finally:
        doc.close()


@app.post("/api/replace")
async def replace_text(
    file: UploadFile = File(...),
    page: int = Form(...),
    bbox: str = Form(...),
    new_text: str = Form(...)
):
    data = await read_pdf(file)
    if not new_text.strip():
        raise HTTPException(400, "Replacement text cannot be empty.")
    try:
        rect_values = json.loads(bbox)
        if not isinstance(rect_values, list) or len(rect_values) != 4:
            raise ValueError()
        rect = fitz.Rect(*[float(v) for v in rect_values])
    except Exception:
        raise HTTPException(400, "Invalid text selection coordinates.")

    doc = open_pdf(data)
    try:
        if page < 1 or page > doc.page_count:
            raise HTTPException(400, "Selected page does not exist.")
        target = doc[page - 1]
        page_rect = target.rect
        if rect.is_empty or not page_rect.contains(rect):
            raise HTTPException(400, "Selected text area is outside the page.")

        # Redact only the selected span's rectangle, then write replacement text.
        # PyMuPDF permanently removes the original text inside this area.
        pad_x = max(0.5, min(1.5, rect.width * 0.015))
        pad_y = max(0.3, min(1.0, rect.height * 0.06))
        redaction_rect = fitz.Rect(
            max(page_rect.x0, rect.x0 - pad_x),
            max(page_rect.y0, rect.y0 - pad_y),
            min(page_rect.x1, rect.x1 + pad_x),
            min(page_rect.y1, rect.y1 + pad_y)
        )
        target.add_redact_annot(redaction_rect, fill=(1, 1, 1), cross_out=False)
        target.apply_redactions(images=fitz.PDF_REDACT_IMAGE_NONE, graphics=fitz.PDF_REDACT_LINE_ART_NONE)

        # Use a built-in font for predictable portability. Shrink only as needed.
        fontsize = max(5.0, min(24.0, rect.height * 0.82))
        insert_rect = fitz.Rect(rect.x0, rect.y0 - 0.5, page_rect.x1 - 18, rect.y1 + max(2, rect.height * 0.25))
        inserted = False
        while fontsize >= 5:
            spare = target.insert_textbox(
                insert_rect,
                new_text,
                fontname="helv",
                fontsize=fontsize,
                color=(0, 0, 0),
                align=fitz.TEXT_ALIGN_LEFT,
                overlay=True
            )
            if spare >= 0:
                inserted = True
                break
            fontsize -= 0.5
        if not inserted:
            # Wider fallback box; text may wrap onto additional lines.
            fallback = fitz.Rect(rect.x0, rect.y0 - 1, page_rect.x1 - 24, min(page_rect.y1 - 12, rect.y1 + rect.height * 2.2))
            spare = target.insert_textbox(fallback, new_text, fontname="helv", fontsize=5, color=(0, 0, 0))
            if spare < 0:
                raise HTTPException(422, "Replacement text does not fit in the available page area. Use shorter text.")
        output = doc.tobytes(garbage=4, deflate=True)
        return pdf_response(output, "pdf-studio-edited.pdf")
    finally:
        doc.close()


@app.post("/api/merge")
async def merge_pdfs(files: List[UploadFile] = File(...)):
    if len(files) < 2:
        raise HTTPException(400, "Upload at least two PDF files.")
    output = fitz.open()
    try:
        for upload in files:
            data = await read_pdf(upload)
            source = open_pdf(data)
            try:
                output.insert_pdf(source)
            finally:
                source.close()
        return pdf_response(output.tobytes(garbage=4, deflate=True), "merged.pdf")
    finally:
        output.close()


@app.post("/api/split")
async def split_pdf(file: UploadFile = File(...), page_range: str = Form(...)):
    data = await read_pdf(file)
    source = open_pdf(data)
    output = fitz.open()
    try:
        indexes = parse_range(page_range, source.page_count)
        for index in indexes:
            output.insert_pdf(source, from_page=index, to_page=index)
        return pdf_response(output.tobytes(garbage=4, deflate=True), "split-pages.pdf")
    finally:
        source.close()
        output.close()


@app.post("/api/rotate")
async def rotate_pdf(file: UploadFile = File(...), angle: int = Form(90)):
    if angle not in (90, 180, 270):
        raise HTTPException(400, "Rotation must be 90, 180 or 270 degrees.")
    data = await read_pdf(file)
    doc = open_pdf(data)
    try:
        for page in doc:
            page.set_rotation((page.rotation + angle) % 360)
        return pdf_response(doc.tobytes(garbage=4, deflate=True), "rotated.pdf")
    finally:
        doc.close()
