// Menyalin pustaka PDF.js ke www/vendor (dijalankan saat build, butuh internet SEKALI saat npm install).
const fs = require('fs'), p = require('path');
const src = p.join('node_modules', 'pdfjs-dist', 'build'), dst = p.join('www', 'vendor');
fs.mkdirSync(dst, { recursive: true });
for (const f of ['pdf.min.js', 'pdf.worker.min.js']) {
  if (!fs.existsSync(p.join(src, f))) { console.warn('Lewati (belum terpasang):', f); continue; }
  fs.copyFileSync(p.join(src, f), p.join(dst, f));
}
console.log('vendor OK -> www/vendor');
