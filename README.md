# ZipPix - Privacy-First Image Compression PWA

<p align="center">
  <img src="public/icon.webp" alt="ZipPix Logo" width="128" height="128">
</p>

ZipPix is a modern, privacy-focused image compression and editing tool built with React, TypeScript, and Vite. It runs entirely in your browser using Web Workers and client-side AI, ensuring that **your images never leave your device**.

## ✨ Features

### Core Features

- **🔒 Privacy First** - 100% client-side processing. No server uploads.
- **🖼️ Modern Formats** - WebP, AVIF, PNG and JPEG output (formats your browser cannot encode are detected and disabled).
- **🗜️ Better Encoders** - MozJPEG and OxiPNG (WASM, the same codecs Squoosh uses) for JPEG and PNG, falling back to the browser encoder if they can't load.
- **⚙️ Advanced Options** - Lossless WebP, full colour detail (4:4:4 chroma) for JPEG and AVIF, and AVIF encoding effort.
- **🎨 Reduce Colours** - Quantize PNGs to 2–256 colours (like TinyPNG) for screenshots and graphics up to ~80% smaller.
- **📉 Never Larger** - If re-encoding wouldn't shrink an unedited image, ZipPix hands back your original (only when it has no metadata to strip).
- **📱 HEIC Input** - iPhone photos (HEIC/HEIF) are decoded in the browser, so they work in every browser, not just Safari.
- **📐 Resizing** - Percentage scaling or exact dimensions, applied after crop and rotation without distortion.
- **⚡ Smart Presets** - Quick options for Web, Smallest, Photo and Lossless.
- **🔍 Live Comparison** - Split-slider to compare original vs. compressed, with zoom (buttons, Ctrl/⌘ + scroll, pinch, double-click for 100%) and pan to inspect compression artefacts pixel by pixel.
- **🗑️ Metadata Stripping** - Automatically removes EXIF/IPTC/XMP for privacy.
- **💾 Remembered Settings** - Your last format, quality and target size are kept in the browser for next time.

### Image Editing (Non-Destructive)

- **✂️ Crop** - Freeform and aspect ratio presets (1:1, 16:9, 4:5, etc.)
- **🔄 Rotate & Flip** - 90° rotation and horizontal/vertical flip
- **🎨 Filters** - One-tap looks, plus brightness, contrast, and saturation adjustments
- **💧 Watermark** - Mark a copy of an ID or photo with text, font, colour, size, rotation and opacity. Drag it into place or repeat it as a pattern. One tap fills in "Verification" and today's date.
- **🧹 Background Removal** - Client-side AI-powered background removal using ONNX runtime (no server needed)
- **↩️ Undo & Redo** - Step back and forth, hold to see the original, or revert everything

### Batch Processing

- **📦 Up to 20 Images** - Process multiple images at once
- **🏷️ Rename Outputs** - Edit filenames before download
- **📥 ZIP Download** - Download all compressed images as a single ZIP file
- **🎯 Target Size** - Set a maximum file size; each image gets the highest quality that fits
- **📊 Progress Tracking** - Per-image status and format conversion display

### Security

- **🛡️ Content Security Policy** - Strict CSP with `object-src 'none'`, `form-action 'none'`, and `base-uri 'self'`
- **🔐 Security Headers** - Full HTTP security headers in production (HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy)
- **🧬 Magic Byte Validation** - File signatures are verified against expected formats to prevent extension spoofing
- **📛 Filename Sanitization** - Path traversal, XSS vectors, null bytes, and reserved filenames are all neutralized
- **🔑 Extension Whitelist** - Only known image extensions are allowed in output filenames
- **📵 Permissions Policy** - Camera, microphone, geolocation, and payment APIs are disabled

### PWA & Offline

- **📱 Installable** - Works as a standalone app on desktop and mobile
- **✈️ Offline Support** - Fully functional without internet connection

## 🛠️ Tech Stack

| Category           | Technology                            |
| ------------------ | ------------------------------------- |
| Framework          | React 19 + TypeScript                 |
| Build Tool         | Vite 8                                |
| Styling            | Tailwind CSS v4                       |
| UI Components      | Radix Primitives (Slider, Switch)     |
| State Management   | Zustand                               |
| Image Processing   | OffscreenCanvas + Web Worker pool     |
| Codecs             | jSquash (MozJPEG, OxiPNG, AVIF)       |
| Background Removal | @imgly/background-removal (ONNX/WASM) |
| Cropping           | react-image-crop                      |
| ZIP Generation     | fflate (lazy-loaded)                  |
| Icons              | Lucide React                          |
| Routing            | React Router DOM                      |

## 🚀 Getting Started

### Prerequisites

- Bun 1.4.4+

### Installation

```bash
# Clone the repository
git clone https://github.com/IfanRamza/ZipPix.git
cd ZipPix

# Install dependencies
bun install

# Start development server
bun dev
```

Open http://localhost:5173 in your browser.

## 🏗️ Building for Production

```bash
bun run build   # Build for production
bun run preview # Preview the production build
```

The output will be in the `dist/` directory.

### Docker

```bash
docker build -t zippix .
docker run -p 4001:4001 zippix
```

The production server runs on port 4001 with full security headers and path traversal protection.

## 🧪 Running Tests

```bash
# Unit Tests (Bun Test)
bun test

# E2E Tests (Playwright)
npx playwright test
```

## 📁 Project Structure

```
src/
├── components/     # Feature components (ControlPanel, Dropzone, ImageEditor, etc.)
│   ├── ui/             # Reusable controls (Button, SliderRow, Switch, etc.)
│   └── illustrations/  # Reusable isometric SVG artwork
├── hooks/          # Custom React hooks (useCompressionWorker, useBatchProcessor)
├── lib/            # Utilities (editPipeline, formats, image, zip, metadataParser, security, backgroundRemover)
├── pages/          # Route pages (HomePage, BatchPage, PrivacyPolicy, TermsOfService)
├── store/          # Zustand state management (imageStore, batchStore)
├── workers/        # Web Workers for compression
└── types/          # TypeScript type definitions
```

The layers and the rules between them are described in [AGENTS.md](AGENTS.md).

## 🗺️ Roadmap

### ✅ Completed

- [x] Single image compression
- [x] Format conversion (WebP, AVIF, PNG, JPEG)
- [x] Image editing (crop, rotate, flip, filters)
- [x] Non-destructive editing
- [x] AI-powered background removal (client-side)
- [x] Batch processing (up to 20 images)
- [x] Metadata viewer & stripping
- [x] Security hardening (CSP, headers, file validation, filename sanitization)
- [x] PWA with offline support
- [x] Docker deployment

### 🔮 Future Enhancements

- [ ] Browser extension

## 🤝 Contributing

Contributions are welcome! Please fork the repository and submit a Pull Request.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

## 🔒 Privacy Policy

ZipPix does not collect, store, or transmit any image data. All processing — including AI background removal — is performed locally on your device within your browser's sandbox.

---

**Built with ❤️ using React & Bun**
