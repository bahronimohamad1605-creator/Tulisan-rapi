(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const el = {
    app: $('app'), panel: $('panel'), bPanel: $('bPanel'),
    color: $('color'), width: $('width'),
    bPen: $('bPen'), bEr: $('bEr'), bUndo: $('bUndo'), bRedo: $('bRedo'),
    bClear: $('bClear'), bGhost: $('bGhost'), bLines: $('bLines'),
    bFocus: $('bFocus'), exit: $('exit'),
    mode: $('mode'), fontStyle: $('fontStyle'), input: $('input'), hints: $('hints'), alpha: $('alpha'),
    file: $('file'), status: $('status'), prog: $('prog'), progBar: $('progBar'),
    books: $('books'),
    wrap: $('wrap'), cg: $('cg'), ch: $('ch'), ci: $('ci'),
    bPrev: $('bPrev'), bNext: $('bNext'), bDone: $('bDone'), info: $('info'),
  };

  const HURUF = [
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    ...'abcdefghijklmnopqrstuvwxyz',
    ...'0123456789',
  ];

  const KATA = [
    'ibu', 'ayah', 'budi', 'ani', 'rumah', 'sekolah', 'buku', 'pena',
    'meja', 'kursi', 'air', 'api', 'matahari', 'bulan', 'bintang', 'pohon',
    'bunga', 'burung', 'ikan', 'kucing', 'makan', 'minum', 'baca', 'tulis',
    'jalan', 'lari', 'pagi', 'siang', 'sore', 'malam', 'terima kasih', 'selamat pagi',
  ];

  const STROKE_HINTS = {
    A: [[[0.5, 0.12], [0.22, 0.88]], [[0.5, 0.12], [0.78, 0.88]], [[0.33, 0.6], [0.67, 0.6]]],
    B: [[[0.28, 0.12], [0.28, 0.88]], [[0.28, 0.12], [0.65, 0.25], [0.28, 0.5]], [[0.28, 0.5], [0.7, 0.68], [0.28, 0.88]]],
    C: [[[0.74, 0.24], [0.46, 0.12], [0.24, 0.5], [0.46, 0.88], [0.74, 0.76]]],
    D: [[[0.28, 0.12], [0.28, 0.88]], [[0.28, 0.12], [0.72, 0.5], [0.28, 0.88]]],
    E: [[[0.28, 0.12], [0.28, 0.88]], [[0.28, 0.12], [0.72, 0.12]], [[0.28, 0.5], [0.64, 0.5]], [[0.28, 0.88], [0.72, 0.88]]],
    F: [[[0.28, 0.12], [0.28, 0.88]], [[0.28, 0.12], [0.72, 0.12]], [[0.28, 0.5], [0.64, 0.5]]],
    H: [[[0.26, 0.12], [0.26, 0.88]], [[0.74, 0.12], [0.74, 0.88]], [[0.26, 0.5], [0.74, 0.5]]],
    I: [[[0.5, 0.12], [0.5, 0.88]], [[0.34, 0.12], [0.66, 0.12]], [[0.34, 0.88], [0.66, 0.88]]],
    L: [[[0.3, 0.12], [0.3, 0.88]], [[0.3, 0.88], [0.72, 0.88]]],
    M: [[[0.2, 0.88], [0.2, 0.12]], [[0.2, 0.12], [0.5, 0.58]], [[0.5, 0.58], [0.8, 0.12]], [[0.8, 0.12], [0.8, 0.88]]],
    N: [[[0.25, 0.88], [0.25, 0.12]], [[0.25, 0.12], [0.75, 0.88]], [[0.75, 0.88], [0.75, 0.12]]],
    O: [[[0.5, 0.12], [0.22, 0.5], [0.5, 0.88], [0.78, 0.5], [0.5, 0.12]]],
    T: [[[0.2, 0.14], [0.8, 0.14]], [[0.5, 0.14], [0.5, 0.88]]],
    V: [[[0.22, 0.12], [0.5, 0.88]], [[0.5, 0.88], [0.78, 0.12]]],
    X: [[[0.24, 0.12], [0.76, 0.88]], [[0.76, 0.12], [0.24, 0.88]]],
    Z: [[[0.24, 0.14], [0.76, 0.14]], [[0.76, 0.14], [0.24, 0.86]], [[0.24, 0.86], [0.76, 0.86]]],
    1: [[[0.36, 0.28], [0.52, 0.12], [0.52, 0.88]], [[0.32, 0.88], [0.72, 0.88]]],
    7: [[[0.26, 0.14], [0.76, 0.14]], [[0.76, 0.14], [0.42, 0.88]]],
  };

  const PREFS_KEY = 'tulisrapi_prefs_v1';
  const defaultPrefs = {
    mode: 'huruf',
    fontStyle: 'tegak',
    input: 'all',
    hints: true,
    alpha: 30,
    color: '#1a3d8f',
    width: 5,
    showGhost: true,
    showLines: true,
    idxHuruf: 0,
    idxKata: 0,
    doneHuruf: [],
    doneKata: [],
    activeBookId: null,
  };

  let prefs = { ...defaultPrefs };
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
    prefs = { ...defaultPrefs, ...saved };
  } catch { /* abaikan storage rusak */ }

  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* abaikan */ }
  }

  const DB_NAME = 'tulisrapi_db';
  const STORE = 'books';
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return dbPromise;
  }

  async function dbGetAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbPut(book) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const req = tx.objectStore(STORE).put(book);
      req.onsuccess = () => resolve(book);
      req.onerror = () => reject(req.error);
    });
  }

  async function dbDelete(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const req = tx.objectStore(STORE).delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  let books = [];
  let tool = 'pen';
  let strokes = [];
  let redoStack = [];
  let drawing = false;
  let activePointerId = null;
  let currentStroke = null;
  let lastPenTime = 0;

  let cw = 0, ch = 0, dpr = 1;
  const ctxG = el.cg.getContext('2d');
  const ctxH = el.ch.getContext('2d');
  const ctxI = el.ci.getContext('2d');

  function setStatus(msg) { el.status.textContent = msg || ''; }
  function setProgress(pct) {
    const v = Math.max(0, Math.min(100, pct || 0));
    el.progBar.style.width = `${v}%`;
  }

  function getActiveBook() {
    return books.find((b) => b.id === prefs.activeBookId) || null;
  }

  function getItemsInfo() {
    if (prefs.mode === 'huruf') {
      return { list: HURUF, idx: clampIdx(prefs.idxHuruf, HURUF.length), done: new Set(prefs.doneHuruf), kind: 'huruf' };
    }
    if (prefs.mode === 'kata') {
      return { list: KATA, idx: clampIdx(prefs.idxKata, KATA.length), done: new Set(prefs.doneKata), kind: 'kata' };
    }
    const book = getActiveBook();
    if (!book || !book.items || !book.items.length) {
      return { list: [], idx: 0, done: new Set(), kind: 'kalimat', book: null };
    }
    return {
      list: book.items,
      idx: clampIdx(book.index || 0, book.items.length),
      done: new Set(book.done || []),
      kind: 'kalimat',
      book,
    };
  }

  function clampIdx(i, len) {
    if (len <= 0) return 0;
    return Math.max(0, Math.min(len - 1, i | 0));
  }

  function setCurrentIdx(nextIdx) {
    if (prefs.mode === 'huruf') {
      prefs.idxHuruf = clampIdx(nextIdx, HURUF.length);
      savePrefs();
    } else if (prefs.mode === 'kata') {
      prefs.idxKata = clampIdx(nextIdx, KATA.length);
      savePrefs();
    } else {
      const book = getActiveBook();
      if (book) {
        book.index = clampIdx(nextIdx, book.items.length);
        dbPut(book).catch(() => {});
      }
    }
  }

  function currentText() {
    const info = getItemsInfo();
    return info.list[info.idx] || '';
  }

  function activeFont(weight, size) {
    if (prefs.fontStyle === 'formal') {
      return `${Math.round(size * 1.15)}px 'CursiveFormal', cursive`;
    }
    if (prefs.fontStyle === 'semi') {
      return `${Math.round(size * 1.05)}px 'SemiCursive', cursive`;
    }
    return `${weight} ${size}px system-ui, -apple-system, sans-serif`;
  }

  function ensureSelectedFontLoaded() {
    const map = { formal: 'CursiveFormal', semi: 'SemiCursive' };
    const fam = map[prefs.fontStyle];
    if (fam && document.fonts && document.fonts.load) {
      document.fonts.load(`48px '${fam}'`).then(renderAll).catch(renderAll);
    } else {
      renderAll();
    }
  }

  function resizeCanvases() {
    const rect = el.wrap.getBoundingClientRect();
    cw = Math.max(1, Math.round(rect.width));
    ch = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (const c of [el.cg, el.ch, el.ci]) {
      c.width = Math.round(cw * dpr);
      c.height = Math.round(ch * dpr);
    }
    ctxG.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxH.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxI.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawGuide();
    drawHints();
    redrawInk();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines.length ? lines : [''];
  }

  function getTextLayout(text) {
    const padX = Math.max(20, cw * 0.06);
    const padY = Math.max(24, ch * 0.12);
    const maxW = Math.max(80, cw - padX * 2);

    if (prefs.mode === 'huruf') {
      const fs = Math.min(cw * 0.54, ch * 0.58);
      return { fontSize: fs, lines: [text], lineHeight: fs * 1.15, startY: ch * 0.52 };
    }
    if (prefs.mode === 'kata') {
      let fs = Math.min(ch * 0.32, cw * 0.17, 140);
      ctxG.font = activeFont(500, fs);
      while (fs > 28 && ctxG.measureText(text).width > maxW) {
        fs -= 4;
        ctxG.font = activeFont(500, fs);
      }
      return { fontSize: fs, lines: [text], lineHeight: fs * 1.35, startY: ch * 0.52 };
    }
    let fs = Math.min(54, Math.max(24, Math.round(ch * 0.1)));
    ctxG.font = activeFont(400, fs);
    let lines = wrapLines(ctxG, text, maxW);
    while (fs > 20 && lines.length * fs * 1.65 > ch - padY * 2) {
      fs -= 2;
      ctxG.font = activeFont(400, fs);
      lines = wrapLines(ctxG, text, maxW);
    }
    const lineHeight = fs * 1.65;
    const totalH = (lines.length - 1) * lineHeight;
    return { fontSize: fs, lines, lineHeight, startY: ch / 2 - totalH / 2 };
  }

  function drawGuide() {
    ctxG.clearRect(0, 0, cw, ch);
    ctxG.fillStyle = '#fffdf8'; // nuansa kertas buku tulis hangat
    ctxG.fillRect(0, 0, cw, ch);

    const text = currentText();
    const layout = getTextLayout(text || 'A');

    if (prefs.showLines) {
      const marginX = Math.max(36, Math.min(64, cw * 0.08));
      const mLeft = 0;
      const mRight = cw;
      const step = Math.max(38, layout.lineHeight);
      const firstBase = layout.startY + layout.fontSize * 0.32;

      let y = firstBase;
      while (y - step > 10) y -= step;

      ctxG.save();
      for (; y < ch - 6; y += step) {
        const isActiveRow = layout.lines.some((_, i) =>
          Math.abs(y - (layout.startY + i * layout.lineHeight + layout.fontSize * 0.32)) < 2
        );

        if (isActiveRow) {
          const xHeight = y - layout.fontSize * 0.52;
          const ascender = y - layout.fontSize * 0.78;
          const descender = y + layout.fontSize * 0.24;

          ctxG.lineWidth = 1;
          ctxG.strokeStyle = '#efe6d8';
          ctxG.beginPath();
          ctxG.moveTo(mLeft, ascender); ctxG.lineTo(mRight, ascender);
          ctxG.moveTo(mLeft, descender); ctxG.lineTo(mRight, descender);
          ctxG.stroke();

          ctxG.strokeStyle = '#9ec5fe';
          ctxG.setLineDash([6, 6]);
          ctxG.beginPath();
          ctxG.moveTo(mLeft, xHeight); ctxG.lineTo(mRight, xHeight);
          ctxG.stroke();
          ctxG.setLineDash([]);
        }

        ctxG.strokeStyle = isActiveRow ? '#d98a8e' : '#d5e3f5';
        ctxG.lineWidth = isActiveRow ? 1.5 : 1;
        ctxG.beginPath();
        ctxG.moveTo(mLeft, y);
        ctxG.lineTo(mRight, y);
        ctxG.stroke();
      }

      // Garis margin vertikal kiri seperti buku tulis asli
      ctxG.strokeStyle = 'rgba(229, 130, 135, 0.55)';
      ctxG.lineWidth = 1.4;
      ctxG.beginPath();
      ctxG.moveTo(marginX, 0);
      ctxG.lineTo(marginX, ch);
      ctxG.stroke();
      ctxG.restore();
    }

    if (prefs.showGhost && text) {
      ctxG.save();
      ctxG.globalAlpha = Math.max(0.05, Math.min(0.8, prefs.alpha / 100));
      ctxG.fillStyle = '#334155';
      ctxG.textAlign = 'center';
      ctxG.textBaseline = 'middle';
      ctxG.font = activeFont(prefs.mode === 'kalimat' ? 400 : 500, layout.fontSize);
      layout.lines.forEach((line, i) => {
        ctxG.fillText(line, cw / 2, layout.startY + i * layout.lineHeight);
      });
      ctxG.restore();
    } else if (!text && prefs.mode === 'kalimat') {
      ctxG.save();
      ctxG.fillStyle = '#7c7265';
      ctxG.textAlign = 'center';
      ctxG.textBaseline = 'middle';
      ctxG.font = '16px system-ui, sans-serif';
      ctxG.fillText('Belum ada buku. Impor file .txt, .pdf, atau .epub dari panel kiri.', cw / 2, ch / 2);
      ctxG.restore();
    }
  }

  function drawHints() {
    ctxH.clearRect(0, 0, cw, ch);
    if (!prefs.hints) return;
    const text = currentText();
    if (!text) return;

    const layout = getTextLayout(text);

    // Petunjuk urutan goresan panah khusus huruf cetak (tegak)
    if (prefs.mode === 'huruf' && prefs.fontStyle === 'tegak' && STROKE_HINTS[text]) {
      const box = layout.fontSize * 0.92;
      const x0 = cw / 2 - box / 2;
      const y0 = layout.startY - box / 2;
      const seq = STROKE_HINTS[text];

      ctxH.save();
      seq.forEach((pts, idx) => {
        ctxH.strokeStyle = 'rgba(220, 38, 38, 0.55)';
        ctxH.lineWidth = 2.5;
        ctxH.setLineDash([7, 6]);
        ctxH.beginPath();
        pts.forEach(([nx, ny], j) => {
          const x = x0 + nx * box;
          const y = y0 + ny * box;
          if (j === 0) ctxH.moveTo(x, y);
          else ctxH.lineTo(x, y);
        });
        ctxH.stroke();
        ctxH.setLineDash([]);

        const p1 = pts[pts.length - 2];
        const p2 = pts[pts.length - 1];
        if (p1 && p2) {
          const ax = x0 + p2[0] * box, ay = y0 + p2[1] * box;
          const ang = Math.atan2((p2[1] - p1[1]) * box, (p2[0] - p1[0]) * box);
          ctxH.fillStyle = 'rgba(220, 38, 38, 0.75)';
          ctxH.beginPath();
          ctxH.moveTo(ax, ay);
          ctxH.lineTo(ax - 10 * Math.cos(ang - 0.5), ay - 10 * Math.sin(ang - 0.5));
          ctxH.lineTo(ax - 10 * Math.cos(ang + 0.5), ay - 10 * Math.sin(ang + 0.5));
          ctxH.closePath();
          ctxH.fill();
        }

        const sx = x0 + pts[0][0] * box;
        const sy = y0 + pts[0][1] * box;
        ctxH.fillStyle = '#dc2626';
        ctxH.beginPath();
        ctxH.arc(sx, sy, 11, 0, Math.PI * 2);
        ctxH.fill();
        ctxH.fillStyle = '#fff';
        ctxH.font = 'bold 12px system-ui, sans-serif';
        ctxH.textAlign = 'center';
        ctxH.textBaseline = 'middle';
        ctxH.fillText(String(idx + 1), sx, sy + 0.5);
      });
      ctxH.restore();
      return;
    }

    ctxH.save();
    ctxH.font = activeFont(prefs.mode === 'kalimat' ? 400 : 500, layout.fontSize);
    const firstLine = layout.lines[0] || '';
    const lineW = ctxH.measureText(firstLine).width;
    const sx = Math.max(20, cw / 2 - lineW / 2 - 14);
    const sy = layout.startY;
    ctxH.fillStyle = 'rgba(220, 38, 38, 0.75)';
    ctxH.beginPath();
    ctxH.arc(sx, sy, 6, 0, Math.PI * 2);
    ctxH.fill();
    ctxH.restore();
  }

  function drawStrokeSegment(s, p0, p1) {
    ctxI.save();
    ctxI.lineCap = 'round';
    ctxI.lineJoin = 'round';
    if (s.erase) {
      ctxI.globalCompositeOperation = 'destination-out';
      ctxI.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctxI.globalCompositeOperation = 'source-over';
      ctxI.strokeStyle = s.color;
    }
    const pressure = (p1.p && p1.p > 0) ? (0.55 + p1.p * 0.9) : 1;
    ctxI.lineWidth = s.width * (s.erase ? 2.4 : pressure);
    ctxI.beginPath();
    ctxI.moveTo(p0.x * cw, p0.y * ch);
    ctxI.lineTo(p1.x * cw, p1.y * ch);
    ctxI.stroke();
    ctxI.restore();
  }

  function redrawInk() {
    ctxI.clearRect(0, 0, cw, ch);
    for (const s of strokes) {
      if (!s.points.length) continue;
      if (s.points.length === 1) {
        drawStrokeSegment(s, s.points[0], s.points[0]);
      } else {
        for (let i = 1; i < s.points.length; i++) {
          drawStrokeSegment(s, s.points[i - 1], s.points[i]);
        }
      }
    }
  }

  function getNormPoint(e) {
    const r = el.ci.getBoundingClientRect();
    const x = (e.clientX - r.left) / Math.max(1, r.width);
    const y = (e.clientY - r.top) / Math.max(1, r.height);
    const p = e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5;
    return { x, y, p };
  }

  el.ci.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    if (e.pointerType === 'pen') {
      lastPenTime = Date.now();
    } else if (e.pointerType === 'touch') {
      if (prefs.input === 'pen') return;
      if (Date.now() - lastPenTime < 600) return;
    }

    e.preventDefault();
    el.ci.setPointerCapture(e.pointerId);
    drawing = true;
    activePointerId = e.pointerId;

    const pt = getNormPoint(e);
    currentStroke = {
      color: el.color.value,
      width: Number(el.width.value) || 5,
      erase: tool === 'eraser',
      points: [pt],
    };
    strokes.push(currentStroke);
    redoStack = [];
    drawStrokeSegment(currentStroke, pt, pt);
  });

  el.ci.addEventListener('pointermove', (e) => {
    if (!drawing || e.pointerId !== activePointerId || !currentStroke) return;
    e.preventDefault();
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events) {
      const pt = getNormPoint(ev);
      const prev = currentStroke.points[currentStroke.points.length - 1];
      currentStroke.points.push(pt);
      drawStrokeSegment(currentStroke, prev, pt);
    }
  });

  function endStroke(e) {
    if (!drawing || e.pointerId !== activePointerId) return;
    drawing = false;
    activePointerId = null;
    currentStroke = null;
    try { el.ci.releasePointerCapture(e.pointerId); } catch { /* abaikan */ }
  }

  el.ci.addEventListener('pointerup', endStroke);
  el.ci.addEventListener('pointercancel', endStroke);

  function updateInfo() {
    const info = getItemsInfo();
    const total = info.list.length;
    if (!total) {
      el.info.textContent = 'Impor buku untuk mulai';
      el.bPrev.disabled = true;
      el.bNext.disabled = true;
      el.bDone.disabled = true;
      setProgress(0);
      return;
    }
    const label = info.kind === 'huruf'
      ? `Huruf ${info.list[info.idx]}`
      : info.kind === 'kata'
        ? `Kata "${info.list[info.idx]}"`
        : (info.book ? info.book.title : 'Kalimat');
    const isDone = info.done.has(info.idx);
    el.info.textContent = `${label} · ${info.idx + 1}/${total}${isDone ? ' ✓' : ''}`;
    el.bPrev.disabled = info.idx <= 0;
    el.bNext.disabled = info.idx >= total - 1;
    el.bDone.disabled = false;
    setProgress((info.done.size / total) * 100);
  }

  function renderAll() {
    drawGuide();
    drawHints();
    redrawInk();
    updateInfo();
  }

  function clearInk(resetRedo = true) {
    strokes = [];
    if (resetRedo) redoStack = [];
    redrawInk();
  }

  function navigate(delta) {
    const info = getItemsInfo();
    if (!info.list.length) return;
    const next = clampIdx(info.idx + delta, info.list.length);
    if (next === info.idx) return;
    setCurrentIdx(next);
    clearInk();
    renderAll();
  }

  async function markDoneAndNext() {
    const info = getItemsInfo();
    if (!info.list.length) return;

    if (info.kind === 'huruf') {
      const s = new Set(prefs.doneHuruf);
      s.add(info.idx);
      prefs.doneHuruf = [...s];
      prefs.idxHuruf = clampIdx(info.idx + 1, info.list.length);
      savePrefs();
    } else if (info.kind === 'kata') {
      const s = new Set(prefs.doneKata);
      s.add(info.idx);
      prefs.doneKata = [...s];
      prefs.idxKata = clampIdx(info.idx + 1, info.list.length);
      savePrefs();
    } else if (info.book) {
      const s = new Set(info.book.done || []);
      s.add(info.idx);
      info.book.done = [...s];
      info.book.index = clampIdx(info.idx + 1, info.list.length);
      await dbPut(info.book);
      renderBooks();
    }
    clearInk();
    renderAll();
  }

  function splitIntoSentences(rawText) {
    const cleaned = String(rawText || '')
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{2,}/g, '\n')
      .trim();

    if (!cleaned) return [];
    const parts = cleaned
      .split(/(?<=[.!?…])\s+|\n+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 2);

    const out = [];
    const MAX_LEN = 110;
    for (const p of parts) {
      if (p.length <= MAX_LEN) {
        out.push(p);
        continue;
      }
      const words = p.split(/\s+/);
      let chunk = '';
      for (const w of words) {
        const next = chunk ? `${chunk} ${w}` : w;
        if (next.length > MAX_LEN && chunk) {
          out.push(chunk);
          chunk = w;
        } else {
          chunk = next;
        }
      }
      if (chunk) out.push(chunk);
    }
    return out;
  }

  let pdfjsReady = false;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfjsReady === 'failed') return Promise.reject(new Error('PDF.js belum tersedia di www/vendor/.'));
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/pdf.min.js';
      s.onload = () => {
        if (window.pdfjsLib) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
          pdfjsReady = true;
          resolve(window.pdfjsLib);
        } else {
          pdfjsReady = 'failed';
          reject(new Error('PDF.js gagal dimuat.'));
        }
      };
      s.onerror = () => {
        pdfjsReady = 'failed';
        reject(new Error('File vendor/pdf.min.js belum ada. Jalankan npm install lalu build ulang, atau gunakan file .txt / .epub.'));
      };
      document.head.appendChild(s);
    });
  }

  async function parsePDF(file) {
    const pdfjs = await loadPdfJs();
    const buf = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjs.getDocument({ data: buf }).promise;
    const texts = [];
    for (let i = 1; i <= doc.numPages; i++) {
      setStatus(`Membaca PDF halaman ${i}/${doc.numPages}...`);
      setProgress((i / doc.numPages) * 90);
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const line = content.items.map((it) => it.str).join(' ');
      if (line.trim()) texts.push(line);
    }
    return splitIntoSentences(texts.join('\n\n'));
  }

  async function unzipEntries(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('File EPUB/ZIP tidak valid.');

    const total = view.getUint16(eocd + 10, true);
    let offset = view.getUint32(eocd + 16, true);
    const decoder = new TextDecoder('utf-8');
    const entries = new Map();

    for (let i = 0; i < total; i++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const method = view.getUint16(offset + 10, true);
      const compSize = view.getUint32(offset + 20, true);
      const nameLen = view.getUint16(offset + 28, true);
      const extraLen = view.getUint16(offset + 30, true);
      const commLen = view.getUint16(offset + 32, true);
      const localOff = view.getUint32(offset + 42, true);
      const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
      offset += 46 + nameLen + extraLen + commLen;
      entries.set(name, { method, compSize, localOff });
    }

    async function readBytes(name) {
      const e = entries.get(name);
      if (!e) return null;
      const lNameLen = view.getUint16(e.localOff + 26, true);
      const lExtraLen = view.getUint16(e.localOff + 28, true);
      const start = e.localOff + 30 + lNameLen + lExtraLen;
      const slice = bytes.subarray(start, start + e.compSize);
      if (e.method === 0) return slice;
      if (e.method === 8) {
        if (typeof DecompressionStream === 'undefined') {
          throw new Error('Browser perangkat tidak mendukung DecompressionStream untuk EPUB.');
        }
        const ds = new DecompressionStream('deflate-raw');
        const stream = new Blob([slice]).stream().pipeThrough(ds);
        return new Uint8Array(await new Response(stream).arrayBuffer());
      }
      throw new Error(`Metode kompresi ZIP tidak didukung (${e.method}).`);
    }

    return { entries, readText: async (n) => { const b = await readBytes(n); return b ? decoder.decode(b) : null; } };
  }

  function resolvePath(base, rel) {
    const cleanRel = rel.split('#')[0];
    const parts = (base ? base.split('/').slice(0, -1) : []).concat(cleanRel.split('/'));
    const out = [];
    for (const p of parts) {
      if (!p || p === '.') continue;
      if (p === '..') out.pop();
      else out.push(p);
    }
    return out.join('/');
  }

  async function parseEPUB(file) {
    const buf = await file.arrayBuffer();
    const zip = await unzipEntries(buf);
    const parser = new DOMParser();

    const containerXml = await zip.readText('META-INF/container.xml');
    if (!containerXml) throw new Error('container.xml tidak ditemukan di EPUB.');
    const cDoc = parser.parseFromString(containerXml, 'application/xml');
    const rootfile = cDoc.querySelector('rootfile');
    const opfPath = rootfile ? rootfile.getAttribute('full-path') : '';
    if (!opfPath) throw new Error('File OPF tidak ditemukan di EPUB.');

    const opfXml = await zip.readText(opfPath);
    if (!opfXml) throw new Error('Isi OPF tidak dapat dibaca.');
    const oDoc = parser.parseFromString(opfXml, 'application/xml');

    const manifest = new Map();
    oDoc.querySelectorAll('manifest > item').forEach((it) => {
      manifest.set(it.getAttribute('id'), it.getAttribute('href'));
    });

    const spineRefs = Array.from(oDoc.querySelectorAll('spine > itemref'))
      .map((ir) => ir.getAttribute('idref'))
      .filter((id) => manifest.has(id));

    const chunks = [];
    for (let i = 0; i < spineRefs.length; i++) {
      setStatus(`Membaca bab EPUB ${i + 1}/${spineRefs.length}...`);
      setProgress(((i + 1) / spineRefs.length) * 90);
      const href = manifest.get(spineRefs[i]);
      const fullPath = resolvePath(opfPath, href);
      const html = await zip.readText(fullPath) || await zip.readText(decodeURIComponent(fullPath));
      if (!html) continue;
      const hDoc = parser.parseFromString(html, 'text/html');
      hDoc.querySelectorAll('script,style').forEach((n) => n.remove());
      const txt = (hDoc.body && hDoc.body.textContent) || '';
      if (txt.trim()) chunks.push(txt);
    }
    return splitIntoSentences(chunks.join('\n\n'));
  }

  async function importFile(file) {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    setStatus(`Memproses ${file.name}...`);
    setProgress(10);

    try {
      let items = [];
      if (ext === 'txt' || file.type === 'text/plain') {
        const text = await file.text();
        setProgress(60);
        items = splitIntoSentences(text);
      } else if (ext === 'pdf' || file.type === 'application/pdf') {
        items = await parsePDF(file);
      } else if (ext === 'epub' || file.type === 'application/epub+zip') {
        items = await parseEPUB(file);
      } else {
        throw new Error('Format tidak didukung. Pilih file .txt, .pdf, atau .epub.');
      }

      if (!items.length) throw new Error('Tidak ditemukan teks yang bisa dipakai dari file ini.');

      const book = {
        id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: file.name.replace(/\.[^.]+$/, ''),
        ext: ext || 'txt',
        items,
        index: 0,
        done: [],
        createdAt: Date.now(),
      };
      await dbPut(book);
      books.unshift(book);
      prefs.activeBookId = book.id;
      prefs.mode = 'kalimat';
      el.mode.value = 'kalimat';
      savePrefs();

      setProgress(100);
      setStatus(`Berhasil mengimpor "${book.title}" (${items.length} kalimat).`);
      renderBooks();
      clearInk();
      renderAll();
    } catch (err) {
      setProgress(0);
      setStatus(err && err.message ? err.message : 'Gagal mengimpor file.');
    } finally {
      el.file.value = '';
    }
  }

  function renderBooks() {
    el.books.innerHTML = '';
    if (!books.length) {
      const li = document.createElement('li');
      li.textContent = 'Belum ada buku tersimpan.';
      el.books.appendChild(li);
      return;
    }

    for (const b of books) {
      const li = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = `${b.title} (.${b.ext})`;
      const meta = document.createElement('small');
      const doneCount = (b.done || []).length;
      meta.textContent = `${doneCount}/${b.items.length} selesai · Posisi ${Math.min((b.index || 0) + 1, b.items.length)}`;

      const actions = document.createElement('div');
      const bOpen = document.createElement('button');
      bOpen.textContent = b.id === prefs.activeBookId && prefs.mode === 'kalimat' ? 'Aktif' : 'Buka';
      if (b.id === prefs.activeBookId && prefs.mode === 'kalimat') bOpen.classList.add('on');
      bOpen.addEventListener('click', () => {
        prefs.activeBookId = b.id;
        prefs.mode = 'kalimat';
        el.mode.value = 'kalimat';
        savePrefs();
        clearInk();
        renderBooks();
        renderAll();
      });

      const bDel = document.createElement('button');
      bDel.textContent = 'Hapus';
      bDel.addEventListener('click', async () => {
        if (!confirm(`Hapus buku "${b.title}"?`)) return;
        await dbDelete(b.id);
        books = books.filter((x) => x.id !== b.id);
        if (prefs.activeBookId === b.id) {
          prefs.activeBookId = books[0] ? books[0].id : null;
          savePrefs();
        }
        renderBooks();
        renderAll();
      });

      actions.append(bOpen, bDel);
      li.append(title, meta, actions);
      el.books.appendChild(li);
    }
  }

  function bindEvents() {
    el.bPanel.addEventListener('click', () => el.panel.classList.toggle('collapsed'));

    el.color.addEventListener('input', () => {
      prefs.color = el.color.value;
      savePrefs();
    });
    el.width.addEventListener('input', () => {
      prefs.width = Number(el.width.value) || 5;
      savePrefs();
    });

    el.bPen.addEventListener('click', () => {
      tool = 'pen';
      el.bPen.classList.add('on');
      el.bEr.classList.remove('on');
    });
    el.bEr.addEventListener('click', () => {
      tool = 'eraser';
      el.bEr.classList.add('on');
      el.bPen.classList.remove('on');
    });

    el.bUndo.addEventListener('click', () => {
      if (!strokes.length) return;
      redoStack.push(strokes.pop());
      redrawInk();
    });
    el.bRedo.addEventListener('click', () => {
      if (!redoStack.length) return;
      strokes.push(redoStack.pop());
      redrawInk();
    });
    el.bClear.addEventListener('click', () => clearInk());

    el.bGhost.addEventListener('click', () => {
      prefs.showGhost = !prefs.showGhost;
      el.bGhost.classList.toggle('on', prefs.showGhost);
      savePrefs();
      drawGuide();
    });
    el.bLines.addEventListener('click', () => {
      prefs.showLines = !prefs.showLines;
      el.bLines.classList.toggle('on', prefs.showLines);
      savePrefs();
      drawGuide();
    });

    el.bFocus.addEventListener('click', () => {
      el.app.classList.add('focus');
      setTimeout(resizeCanvases, 30);
    });
    el.exit.addEventListener('click', () => {
      el.app.classList.remove('focus');
      setTimeout(resizeCanvases, 30);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.app.classList.contains('focus')) {
        el.app.classList.remove('focus');
        setTimeout(resizeCanvases, 30);
      }
    });

    el.mode.addEventListener('change', () => {
      prefs.mode = el.mode.value;
      savePrefs();
      clearInk();
      renderBooks();
      renderAll();
    });
    if (el.fontStyle) {
      el.fontStyle.addEventListener('change', () => {
        prefs.fontStyle = el.fontStyle.value;
        savePrefs();
        ensureSelectedFontLoaded();
      });
    }
    el.input.addEventListener('change', () => {
      prefs.input = el.input.value;
      savePrefs();
    });
    el.hints.addEventListener('change', () => {
      prefs.hints = el.hints.checked;
      savePrefs();
      drawHints();
    });
    el.alpha.addEventListener('input', () => {
      prefs.alpha = Number(el.alpha.value) || 30;
      savePrefs();
      drawGuide();
    });

    el.file.addEventListener('change', (e) => importFile(e.target.files && e.target.files[0]));

    el.bPrev.addEventListener('click', () => navigate(-1));
    el.bNext.addEventListener('click', () => navigate(1));
    el.bDone.addEventListener('click', () => markDoneAndNext());

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => resizeCanvases()).observe(el.wrap);
    } else {
      window.addEventListener('resize', resizeCanvases);
    }
  }

  async function init() {
    el.mode.value = prefs.mode;
    if (el.fontStyle) el.fontStyle.value = prefs.fontStyle;
    el.input.value = prefs.input;
    el.hints.checked = Boolean(prefs.hints);
    el.alpha.value = String(prefs.alpha);
    el.color.value = prefs.color;
    el.width.value = String(prefs.width);
    el.bGhost.classList.toggle('on', Boolean(prefs.showGhost));
    el.bLines.classList.toggle('on', Boolean(prefs.showLines));

    if (window.matchMedia('(max-width: 760px), (orientation: portrait)').matches) {
      el.panel.classList.add('collapsed');
    }

    bindEvents();

    try {
      books = (await dbGetAll()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      if (prefs.activeBookId && !books.some((b) => b.id === prefs.activeBookId)) {
        prefs.activeBookId = books[0] ? books[0].id : null;
        savePrefs();
      }
    } catch {
      books = [];
    }

    renderBooks();
    resizeCanvases();
    updateInfo();
    ensureSelectedFontLoaded();
  }

  init();
})();
