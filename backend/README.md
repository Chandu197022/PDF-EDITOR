# PDF Studio API

FastAPI + PyMuPDF backend. It processes uploads in memory and does not persist uploaded files.

## Local setup (Windows PowerShell)

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
$env:FRONTEND_ORIGINS="http://localhost:5173"
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API health: http://127.0.0.1:8000/api/health  
Interactive API docs: http://127.0.0.1:8000/docs

## API endpoints
- `GET /api/health`
- `POST /api/inspect` — multipart field `file`; returns selectable text spans, page numbers and bounding boxes.
- `POST /api/replace` — multipart fields `file`, `page` (1-based), `bbox` (JSON array `[x0,y0,x1,y1]`), `new_text`.
- `POST /api/merge` — multipart repeated fields `files`.
- `POST /api/split` — multipart fields `file`, `page_range` (e.g. `1-3,5`).
- `POST /api/rotate` — multipart fields `file`, `angle` (90, 180, 270).

## Important replacement behavior
This MVP lists selectable text spans from a PDF. A user chooses a span and replaces it. The backend applies a real PDF redaction to that span's rectangle, then inserts replacement text. This removes the old underlying text from the saved PDF, unlike simply drawing over it.

It is not a full layout-preserving desktop publishing editor:
- Text spans may share a bounding box or have complex shaping.
- The replacement uses a built-in Helvetica font; original font embedding/style is not preserved.
- White redaction fill is unsuitable on coloured, patterned, image, or gradient backgrounds.
- Long replacement text may shrink or fail to fit.
- Scanned/image-only PDFs have no selectable text; OCR is not included yet.
- Review every output before relying on it, especially legal, financial or identity documents.
- The current API has a 25 MB per-file limit and no authentication or rate limiting. Do not expose it to heavy public traffic without adding abuse protection, quotas and request limits.

## CORS
Set `FRONTEND_ORIGINS` to a comma-separated list of exact frontend origins, for example:
`https://your-site.vercel.app,http://localhost:5173`
Use `*` only for local testing.
