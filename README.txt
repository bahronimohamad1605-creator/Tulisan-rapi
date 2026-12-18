Folder ini berisi pustaka lokal (tanpa CDN):
  pdf.min.js, pdf.worker.min.js  <- disalin otomatis oleh `npm install` (PDF.js 3.11.174)
EPUB dibaca native (parser ZIP + DecompressionStream) tanpa pustaka tambahan.
Jika file PDF belum ada, impor PDF menampilkan pesan jelas; .txt dan .epub tetap berfungsi.
