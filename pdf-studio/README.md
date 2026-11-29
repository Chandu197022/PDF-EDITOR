# PDF Studio

A browser-based PDF toolkit starter built with React, Vite, PDF.js-ready architecture and pdf-lib.

## Included in this first working version
- Responsive landing page and PDF workspace
- Add text to the first page of a PDF (adds a new text layer; does not edit existing text)
- Merge multiple PDFs
- Extract selected pages (for example `1-3,5`)
- Rotate all pages by 90°, 180° or 270°
- Download processed PDFs
- Local browser processing for these features

## Requirements
- Node.js 18.18+ (Node.js 20 LTS recommended)
- npm

## Install and run
```bash
npm install
npm run dev
```
Open the local URL printed by Vite, usually http://localhost:5173.

## Production build
```bash
npm run build
npm run preview
```

## Important limitations
- “Add text” overlays new text on the first page. It does not modify existing PDF text or preserve arbitrary original font styling.
- The current version does not yet implement OCR, true PDF-to-Word conversion, password removal, digital certificate signatures, or high-quality compression.
- Re-saving a PDF with pdf-lib does not guarantee a smaller file.
- Password-protected, malformed, or very large PDFs may fail or use substantial browser memory.
- This app does not upload files to a server. Keep dependencies updated and test with non-sensitive files before production use.

## Next development milestones
1. Add page thumbnails and a visual PDF preview with PDF.js.
2. Add image insertion, drawing, annotations and page reordering.
3. Add OCR using Tesseract.js for scanned PDFs.
4. Add optional backend jobs for heavier conversions, with strict file limits, automatic deletion and security controls.
5. Add tests, accessibility improvements, and deployment configuration.

## License
This starter project is provided as an educational starting point. Review third-party package licenses before commercial distribution.
