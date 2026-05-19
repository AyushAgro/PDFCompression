# 📄 PDF Toolkit

A powerful, browser-based PDF processing suite built with React, TypeScript, and Web Workers. Compress, convert, merge, and edit PDF files — all client-side, with no file uploads to external servers.

Live Website :- https://editablefile.com/
---

## ✨ Features

- **PDF Compression** — Reduce file size with quality presets and DPI optimization
- **PDF to Image** — Convert PDF pages to PNG/JPG with configurable DPI
- **PDF Merger** — Drag-and-drop interface to merge multiple PDFs
- **PDF Editor** — Add text overlays, insert images, and manipulate pages
- **Web Worker Processing** — Heavy PDF tasks run off the main thread for smooth UI
- **Multi-language Support** — i18n-ready with React context
- **Dark / Light Theme** — System-aware theming via `next-themes`
- **Fully Client-Side** — Your files never leave your browser

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Styling | Tailwind CSS, Radix UI, shadcn/ui |
| PDF Processing | pdf-lib, pdfjs-dist |
| State Management | TanStack Query |
| Routing | React Router v6 |
| Backend | Express (SSR + API) |
| Deployment | Netlify (Serverless Functions) |
| Testing | Vitest |
| Animation | Framer Motion |

---

## 🚀 Getting Started

### Prerequisites

- Node.js >= 18
- npm

### Installation

```bash
# Clone the repo
git clone https://github.com/AyushAgro/PDFCompression.git
cd PDFCompression

# Install dependencies
npm install
```

### Development

```bash
npm run dev
```

Opens at `http://localhost:5066`

### Build

```bash
# Build both client and server
npm run build

# Build client only
npm run build:client

# Build server only
npm run build:server
```

### Run Production Server

```bash
npm start
```

### Run Tests

```bash
npm test
```

---

## 📁 Project Structure

```
PDFCompression/
├── client/
│   ├── components/       # UI components (PDFCompressor, PDFMerger, PDFEditor, etc.)
│   ├── pages/            # Route-level pages
│   ├── hooks/            # Custom React hooks
│   └── contexts/         # Theme & language contexts
├── server/               # Express server (SSR)
├── shared/               # Shared types between client and server
├── netlify/functions/    # Serverless function handlers
├── public/               # Static assets
├── tests/                # Vitest test suites
├── deployment/           # Deployment scripts (Hostinger, etc.)
└── generate_pdf.py       # Python utility for PDF generation
```

---

## 🌐 Deployment

### Netlify (Recommended)

The project includes a `netlify.toml` config. Just connect the repo on Netlify and it will auto-deploy.

```toml
# netlify.toml handles build + function routing automatically
```

### Hostinger / VPS

Use the included deployment script:

```bash
bash deployment/deploy.sh
```

---

## 🧪 Testing

Tests are written with **Vitest** and cover:

- DPI calculation logic
- Web Worker integration
- PDF processing utilities

```bash
npm test
```

---

## 📦 Python Utility

A helper script for generating test PDFs:

```bash
# Install Python dependencies
pipenv install

# Generate a sample PDF
python generate_pdf.py
```

---

## 🤝 Contributing

1. Fork the repo
2. Create your branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

---

## 📄 License

This project is private. All rights reserved © Ayush Agrawal.
