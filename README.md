# PDF Studio 2.0 — React + FastAPI + PyMuPDF

This project is a two-service PDF toolkit:
- `frontend/`: React + Vite app, deploy as a Vercel project.
- `backend/`: FastAPI API using PyMuPDF, deploy as a Render Web Service.

## Features
- Inspect PDF pages and extract selectable text spans.
- Select a text span and replace it using a true redaction + insertion workflow.
- Merge PDFs.
- Extract page ranges.
- Rotate pages.
- Browser PDF preview using PDF.js.
- Upload processing is in-memory; backend does not write user uploads to disk.

## Local development

### 1. Start backend (Terminal 1)
Windows PowerShell:
```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
$env:FRONTEND_ORIGINS="http://localhost:5173"
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Start frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Open the Vite URL, normally `http://localhost:5173`.

## Deploy backend to Render (free tier)
1. Push this project to a GitHub repository.
2. In Render choose **New → Web Service** and connect the repository.
3. Set Root Directory to `backend`.
4. Runtime: Python.
5. Build command: `pip install -r requirements.txt`
6. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
7. Add environment variable `FRONTEND_ORIGINS` with your Vercel site origin, e.g. `https://editpdfandconvertpdf.vercel.app`.
8. Deploy and copy the Render service URL, e.g. `https://your-api.onrender.com`.
9. Test `https://your-api.onrender.com/api/health`.

Render free web services may sleep after 15 minutes idle and take about a minute to wake. Local filesystem is ephemeral; this API does not persist uploads.

## Deploy frontend to Vercel
1. Import the same GitHub repository into Vercel.
2. Set Root Directory to `frontend`.
3. Framework preset: Vite.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Add environment variable:
   `VITE_API_URL=https://your-api.onrender.com`
7. Redeploy.

If keeping your existing Vercel project, change its Root Directory to `frontend`, then set `VITE_API_URL` and redeploy.

## Important: PyMuPDF licensing
PyMuPDF is available under AGPLv3 or a commercial license. If you deploy a network service using the AGPL version, you must review and comply with AGPL obligations, including making the corresponding source available to users interacting with the service. This starter is published for open-source use; do not treat it as a proprietary closed-source SaaS without obtaining appropriate licensing advice or a commercial license. See https://pymupdf.io/licensing.

## Text replacement limitations
The backend uses PyMuPDF's `search`/redaction primitives via selected span bounding boxes. It permanently removes the selected text content from the output and inserts replacement text in the same general area. It does not guarantee exact font, colour, line-spacing, or layout preservation. Current redaction fill is white, so it is best for plain white page backgrounds. Scanned PDFs need OCR (not included). Always review the result.

## Production hardening still required
Before accepting public users, add authentication or abuse protection, rate limits, file/page limits, monitoring, privacy/retention disclosures, error logging, and automated tests. Do not use free-tier ephemeral storage for persistent user documents.
