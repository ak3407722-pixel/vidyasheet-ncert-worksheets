# VidyaSheet — NCERT Worksheet, Practice Sheet & Revision Notes Generator (Classes 1–8)

A full-stack educational web application aligned with the **NCERT curriculum (India)** for **Classes 1 to 8**, supporting both **Classic / Rationalised NCERT Editions** and **New NCF-SE Editions (2024–27)** across **English**, **Hindi (हिन्दी)**, and **Sanskrit (संस्कृतम्)**.

## Key Features

- **4-Step Dynamic NCERT Selector**: Class (1–8) → Language → Subject → All official textbook chapters (687 verified chapters across 50 NCERT textbooks) with search, single/multi/select-all selection, edition switcher, and revised syllabus chapter updates.
- **Upload Your Chapter (OCR + PDF)**: Upload single/multiple textbook page photos (PNG, JPG, WebP, BMP) or PDF files — real OCR extraction via `tesseract.js` + `pdf-parse` + optional AI Vision, with key concept, term, and definition detection.
- **Multiple Generation Modes**:
  - **Mixed Questions** (customizable counts across 10 question types)
  - **Practice Sheets**
  - **Objective Questions Only** (MCQs, True/False, Fill in the Blanks, Match the Following, Choose Correct, One-Word)
  - **Revision Notes** (Summary, Definitions, Key Points, Important Facts, Terms & Meanings, Important Q&A, Quick Revision, Memory Tips)
- **Printable A4 Editor & Separate Answer Key**: Live inline editing, add/delete/reorder questions, single-question AI regeneration, font size controls, and automatic separate A4 Answer Key page.
- **High-Resolution Export**: Export as **PNG** (per-page or multi-page ZIP), **JPG**, **multi-page A4 PDF**, and **A4 Print**.
- **Saved History**: Persistent storage using built-in **SQLite** (zero setup) or **MongoDB** (via `MONGODB_URI`), with search and filters by class, subject, mode, and chapter.

---

## Quick Setup (PC / Laptop / VPS Server)

### 1. Prerequisites
Install **Node.js 22+** from https://nodejs.org

### 2. Clone the Repository
```bash
git clone https://github.com/ak3407722-pixel/vidyasheet-ncert-worksheets.git
cd vidyasheet-ncert-worksheets
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Edit `.env` and add your Gemini API key (free from https://aistudio.google.com/apikey):
```env
PORT=8080
HOST=0.0.0.0
GEMINI_API_KEY=your_gemini_api_key_here
# Optional: MONGODB_URI=mongodb://localhost:27017/ncert_worksheet_studio
```

### 4. Install, Build & Run
```bash
npm install
npm run build
npm start
```

Open in your browser:
- **Local PC/Laptop:** `http://localhost:8080`
- **VPS / Linux Server:** `http://<YOUR_SERVER_IP>:8080` (ensure firewall allows port `8080`)
