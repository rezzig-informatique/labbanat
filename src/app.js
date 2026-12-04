/*
 * لبنات (Labbanat) — واجهة التطبيق (المسرح، الرسم، الأزرار)
 * كود خاص: فاتح رزيق — رزيق للإعلام الآلي (Rezzig Informatique) — الترخيص: MIT
 */
(function () {
  'use strict';
  const RT = LabbanatRuntime;
  const W = RT.STAGE_W, H = RT.STAGE_H;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const penCanvas = document.createElement('canvas');
  penCanvas.width = W; penCanvas.height = H;
  const pctx = penCanvas.getContext('2d');
  let lastPenKey = '', penDirty = true;

  const audio = (function () {
    let ac = null, master = null, vol = 1;
    const active = [];     // مصادر نشطة لإيقافها عند «أوقف كل الأصوات»
    const recBufs = {};    // اسم التسجيل -> AudioBuffer
    const recDurs = {};    // اسم التسجيل -> المدة بالثواني
    function ensure() {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain();
        master.gain.value = vol;
        master.connect(ac.destination);
      }
      if (ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
      return ac;
    }
    function track(src) {
      active.push(src);
      src.onended = function () { const i = active.indexOf(src); if (i >= 0) active.splice(i, 1); };
    }
    function tone(freq0, freq1, dur, type, peak, delay) {
      const a = ensure();
      const t0 = a.currentTime + (delay || 0);
      const o = a.createOscillator();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(Math.max(30, freq0), t0);
      if (freq1 && freq1 !== freq0) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq1), t0 + dur);
      const g = a.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak == null ? 0.2 : peak, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.03);
      track(o);
    }
    function noise(dur, peak, filterFreq) {
      const a = ensure();
      const len = Math.floor(a.sampleRate * dur);
      const buf = a.createBuffer(1, len, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = a.createBufferSource(); src.buffer = buf;
      const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 3000;
      const g = a.createGain(); g.gain.value = peak == null ? 0.25 : peak;
      src.connect(f); f.connect(g); g.connect(master);
      src.start(); track(src);
    }
    // وصفات الأصوات الجاهزة — مولّدة برمجياً بالكامل (بلا ملفات صوتية خارجية)
    const RECIPES = {
      pop:    { dur: 0.10, fn: function () { tone(700, 250, 0.09, 'square', 0.18); } },
      coin:   { dur: 0.30, fn: function () { tone(988, 988, 0.08, 'sine', 0.2); tone(1319, 1319, 0.2, 'sine', 0.2, 0.08); } },
      jump:   { dur: 0.28, fn: function () { tone(280, 720, 0.26, 'sine', 0.22); } },
      laser:  { dur: 0.32, fn: function () { tone(1300, 90, 0.3, 'sawtooth', 0.16); } },
      bell:   { dur: 0.90, fn: function () { tone(880, 880, 0.85, 'sine', 0.22); tone(1320, 1320, 0.5, 'sine', 0.1); } },
      meow:   { dur: 0.60, fn: function () { tone(500, 950, 0.22, 'triangle', 0.22); tone(950, 420, 0.34, 'triangle', 0.2, 0.22); } },
      splash: { dur: 0.45, fn: function () { noise(0.4, 0.22, 2200); tone(300, 120, 0.2, 'sine', 0.1); } },
      boom:   { dur: 0.70, fn: function () { noise(0.55, 0.3, 900); tone(110, 40, 0.55, 'sine', 0.3); } }
    };
    return {
      playTone: function (freq, secs, inst) {
        try { tone(freq, freq, secs, inst || 'sine', 0.18); } catch (e) {}
      },
      playDrum: function (kind, secs) {
        try {
          if (kind === 'boom') { tone(120, 40, secs, 'sine', 0.28); noise(Math.min(secs, 0.3), 0.18, 700); }
          else if (kind === 'bell') { tone(880, 440, secs, 'sine', 0.22); }
          else { tone(300, 60, secs, 'square', 0.2); }
        } catch (e) {}
      },
      playSound: function (name) {
        try {
          name = String(name || '');
          if (name.indexOf('rec:') === 0) {
            const buf = recBufs[name.slice(4)];
            if (buf) { const a = ensure(); const src = a.createBufferSource(); src.buffer = buf; src.connect(master); src.start(); track(src); }
            return;
          }
          const r = RECIPES[name]; if (r) r.fn();
        } catch (e) {}
      },
      soundDuration: function (name) {
        name = String(name || '');
        if (name.indexOf('rec:') === 0) return recDurs[name.slice(4)] || 0.5;
        const r = RECIPES[name]; return r ? r.dur : 0.3;
      },
      addRecording: function (name, dataUrl, dur, done) {
        recDurs[name] = dur || 0.5;
        try {
          const a = ensure();
          fetch(dataUrl).then(function (r) { return r.arrayBuffer(); }).then(function (ab) {
            a.decodeAudioData(ab, function (buf) { recBufs[name] = buf; if (done) done(true); }, function () { if (done) done(false); });
          }).catch(function () { if (done) done(false); });
        } catch (e) { if (done) done(false); }
      },
      removeRecording: function (name) { delete recBufs[name]; delete recDurs[name]; },
      stopAll: function () {
        active.slice().forEach(function (src) { try { src.stop(); } catch (e) {} });
        active.length = 0;
      },
      setVolume: function (v) {
        vol = Math.max(0, Math.min(100, v)) / 100;
        if (master) { try { master.gain.value = vol; } catch (e) {} }
      }
    };
  })();

  function asker(question) {
    return new Promise(function (res) {
      const box = document.getElementById('askbox');
      document.getElementById('askq').textContent = question;
      box.style.display = 'flex';
      const inp = document.getElementById('askin');
      inp.value = '';
      setTimeout(function () { inp.focus(); }, 30);
      function done() {
        box.style.display = 'none';
        document.getElementById('askok').removeEventListener('click', done);
        inp.removeEventListener('keydown', onk);
        res(inp.value);
      }
      function onk(e) { if (e.key === 'Enter') done(); }
      document.getElementById('askok').addEventListener('click', done);
      inp.addEventListener('keydown', onk);
    });
  }

  const input = { mouseX: 0, mouseY: 0, keys: new Set(), mouseDown: false };
  const rt = new RT.Runtime({ audio: audio, asker: asker, input: input, onchange: draw });
  window.__rt = rt; // for debugging
  // ===== رسم الأزياء (رسوم vector خاصة بنا، لا صور من سكراتش) =====
  const COSTUME_PAINTERS = {
    robot: function (c, s) {
      c.fillStyle = '#64748b'; rr(c, -s / 2, -s / 2, s, s * 0.75, s * 0.15); c.fill();
      c.fillStyle = '#94a3b8'; rr(c, -s * 0.38, -s * 0.72, s * 0.76, s * 0.3, s * 0.12); c.fill();
      c.strokeStyle = '#64748b'; c.lineWidth = s * 0.06;
      c.beginPath(); c.moveTo(0, -s * 0.72); c.lineTo(0, -s * 0.95); c.stroke();
      c.fillStyle = '#f43f5e'; c.beginPath(); c.arc(0, -s, s * 0.09, 0, 7); c.fill();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(-s * 0.17, -s * 0.56, s * 0.08, 0, 7); c.arc(s * 0.17, -s * 0.56, s * 0.08, 0, 7); c.fill();
      c.fillStyle = '#0f172a';
      c.beginPath(); c.arc(-s * 0.17, -s * 0.56, s * 0.035, 0, 7); c.arc(s * 0.17, -s * 0.56, s * 0.035, 0, 7); c.fill();
      c.fillStyle = '#38bdf8'; c.fillRect(-s * 0.3, -s * 0.28, s * 0.6, s * 0.14);
    },
    rocket: function (c, s) {
      c.fillStyle = '#e2e8f0'; c.beginPath();
      c.moveTo(0, -s); c.quadraticCurveTo(s * 0.55, -s * 0.2, s * 0.3, s * 0.55);
      c.lineTo(-s * 0.3, s * 0.55); c.quadraticCurveTo(-s * 0.55, -s * 0.2, 0, -s); c.fill();
      c.fillStyle = '#ef4444';
      c.beginPath(); c.moveTo(s * 0.3, s * 0.55); c.lineTo(s * 0.65, s * 0.95); c.lineTo(s * 0.15, s * 0.8); c.fill();
      c.beginPath(); c.moveTo(-s * 0.3, s * 0.55); c.lineTo(-s * 0.65, s * 0.95); c.lineTo(-s * 0.15, s * 0.8); c.fill();
      c.fillStyle = '#38bdf8'; c.beginPath(); c.arc(0, -s * 0.25, s * 0.16, 0, 7); c.fill();
      c.strokeStyle = '#94a3b8'; c.lineWidth = s * 0.04; c.stroke();
      c.fillStyle = '#f97316'; c.beginPath();
      c.moveTo(-s * 0.18, s * 0.6); c.quadraticCurveTo(0, s * 1.5, s * 0.18, s * 0.6); c.fill();
    },
    star: function (c, s) {
      c.fillStyle = '#fbbf24'; c.strokeStyle = '#d97706'; c.lineWidth = s * 0.05;
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? s : s * 0.45, a = -Math.PI / 2 + i * Math.PI / 5;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#0f172a';
      c.beginPath(); c.arc(-s * 0.18, -s * 0.1, s * 0.06, 0, 7); c.arc(s * 0.18, -s * 0.1, s * 0.06, 0, 7); c.fill();
      c.strokeStyle = '#0f172a'; c.lineWidth = s * 0.05;
      c.beginPath(); c.arc(0, s * 0.1, s * 0.25, 0.3, Math.PI - 0.3); c.stroke();
    },
    butterfly: function (c, s) {
      c.fillStyle = '#c084fc';
      c.beginPath(); c.ellipse(-s * 0.5, -s * 0.25, s * 0.45, s * 0.55, -0.5, 0, 7); c.fill();
      c.beginPath(); c.ellipse(s * 0.5, -s * 0.25, s * 0.45, s * 0.55, 0.5, 0, 7); c.fill();
      c.fillStyle = '#a855f7';
      c.beginPath(); c.ellipse(-s * 0.45, s * 0.45, s * 0.35, s * 0.4, 0.5, 0, 7); c.fill();
      c.beginPath(); c.ellipse(s * 0.45, s * 0.45, s * 0.35, s * 0.4, -0.5, 0, 7); c.fill();
      c.fillStyle = '#3b0764'; rr(c, -s * 0.07, -s * 0.6, s * 0.14, s * 1.1, s * 0.07); c.fill();
      c.strokeStyle = '#3b0764'; c.lineWidth = s * 0.04;
      c.beginPath(); c.moveTo(-s * 0.03, -s * 0.6); c.quadraticCurveTo(-s * 0.3, -s * 1, -s * 0.45, -s * 0.95); c.stroke();
      c.beginPath(); c.moveTo(s * 0.03, -s * 0.6); c.quadraticCurveTo(s * 0.3, -s * 1, s * 0.45, -s * 0.95); c.stroke();
      c.fillStyle = '#fff';
      c.beginPath(); c.arc(-s * 0.55, -s * 0.3, s * 0.12, 0, 7); c.arc(s * 0.55, -s * 0.3, s * 0.12, 0, 7); c.fill();
    },
    ball: function (c, s) {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill();
      c.fillStyle = '#0f172a';
      pentagon(c, 0, 0, s * 0.35, -Math.PI / 2); c.fill();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
        pentagon(c, Math.cos(a) * s * 0.82, Math.sin(a) * s * 0.82, s * 0.22, a); c.fill();
      }
      c.strokeStyle = '#0f172a'; c.lineWidth = s * 0.03;
      c.beginPath(); c.arc(0, 0, s, 0, 7); c.stroke();
    },
    car: function (c, s) {
      c.fillStyle = '#ef4444'; rr(c, -s, -s * 0.1, s * 2, s * 0.55, s * 0.15); c.fill();
      rr(c, -s * 0.55, -s * 0.55, s * 1.1, s * 0.55, s * 0.18); c.fill();
      c.fillStyle = '#bae6fd'; rr(c, -s * 0.42, -s * 0.48, s * 0.38, s * 0.36, s * 0.06); c.fill();
      rr(c, s * 0.04, -s * 0.48, s * 0.38, s * 0.36, s * 0.06); c.fill();
      c.fillStyle = '#0f172a';
      c.beginPath(); c.arc(-s * 0.5, s * 0.5, s * 0.22, 0, 7); c.arc(s * 0.5, s * 0.5, s * 0.22, 0, 7); c.fill();
      c.fillStyle = '#94a3b8';
      c.beginPath(); c.arc(-s * 0.5, s * 0.5, s * 0.1, 0, 7); c.arc(s * 0.5, s * 0.5, s * 0.1, 0, 7); c.fill();
      c.fillStyle = '#fde047'; c.fillRect(s * 0.86, s * 0.02, s * 0.14, s * 0.14);
    },
    fish: function (c, s) {
      c.fillStyle = '#fb923c'; c.beginPath(); c.ellipse(0, 0, s, s * 0.55, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(s * 0.85, 0); c.lineTo(s * 1.35, -s * 0.45); c.lineTo(s * 1.35, s * 0.45); c.closePath(); c.fill();
      c.fillStyle = '#f97316';
      c.beginPath(); c.ellipse(-s * 0.1, -s * 0.45, s * 0.3, s * 0.18, -0.3, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-s * 0.5, -s * 0.1, s * 0.13, 0, 7); c.fill();
      c.fillStyle = '#0f172a'; c.beginPath(); c.arc(-s * 0.5, -s * 0.1, s * 0.06, 0, 7); c.fill();
      c.strokeStyle = '#c2410c'; c.lineWidth = s * 0.04;
      c.beginPath(); c.arc(-s * 0.95, s * 0.08, s * 0.18, -0.8, 0.8); c.stroke();
    },
    arrow: function (c, s) {
      c.fillStyle = '#22c55e'; c.strokeStyle = '#15803d'; c.lineWidth = s * 0.06;
      c.beginPath();
      c.moveTo(s, 0); c.lineTo(s * 0.15, -s * 0.55); c.lineTo(s * 0.15, -s * 0.22);
      c.lineTo(-s, -s * 0.22); c.lineTo(-s, s * 0.22); c.lineTo(s * 0.15, s * 0.22);
      c.lineTo(s * 0.15, s * 0.55); c.closePath(); c.fill(); c.stroke();
    },
    // ستيك مان: 3 أوضاع (وقوف، مشي ١، مشي ٢) — «الزي التالي» تحرّكه
    stickman1: function (c, s) { stickmanDraw(c, s, 0); },
    stickman2: function (c, s) { stickmanDraw(c, s, 1); },
    stickman3: function (c, s) { stickmanDraw(c, s, 2); }
  };
  function stickmanDraw(c, s, pose) {
    c.strokeStyle = '#0f172a'; c.lineWidth = s * 0.07; c.lineCap = 'round'; c.lineJoin = 'round';
    // الرأس (وجه باتجاه اليمين)
    c.fillStyle = '#fde68a';
    c.beginPath(); c.arc(0, -s * 0.34, s * 0.16, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#0f172a';
    c.beginPath(); c.arc(s * 0.06, -s * 0.37, s * 0.022, 0, 7); c.fill();
    c.beginPath(); c.arc(s * 0.1, -s * 0.29, s * 0.03, 0.3, 2.5); c.stroke();
    // الجذع
    c.beginPath(); c.moveTo(0, -s * 0.18); c.lineTo(0, s * 0.14); c.stroke();
    // الذراعان
    const arms = [[-0.24, 0.06, 0.24, 0.06], [-0.28, 0.16, 0.24, -0.08], [-0.24, -0.08, 0.28, 0.16]][pose];
    c.beginPath();
    c.moveTo(0, -s * 0.1); c.lineTo(arms[0] * s, arms[1] * s);
    c.moveTo(0, -s * 0.1); c.lineTo(arms[2] * s, arms[3] * s);
    c.stroke();
    // الساقان
    const legs = [[-0.14, 0.45, 0.14, 0.45], [-0.28, 0.42, 0.2, 0.28], [-0.2, 0.28, 0.28, 0.42]][pose];
    c.beginPath();
    c.moveTo(0, s * 0.14); c.lineTo(legs[0] * s, legs[1] * s);
    c.moveTo(0, s * 0.14); c.lineTo(legs[2] * s, legs[3] * s);
    c.stroke();
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function pentagon(c, cx, cy, r, rot) {
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = rot + i * 2 * Math.PI / 5;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }
  const images = {}; // 'img:الاسم' -> HTMLImageElement
  // تخزين مؤقت لرسم الأزياء البرمجية (أداء): نرسم كل زي بحجم معيّن مرة واحدة
  const costumeCache = {};
  function costumeBitmap(costume, s) {
    const key = costume + '|' + (Math.round(s * 4) / 4);
    let entry = costumeCache[key];
    if (!entry) {
      if (Object.keys(costumeCache).length > 400) { for (const k in costumeCache) delete costumeCache[k]; }
      const pad = s * 0.6 + 8; // بعض الأزياء تتجاوز نصف قطرها (لهب الصاروخ، هوائي الروبوت)
      const size = Math.max(8, Math.ceil(2 * pad));
      const cv = document.createElement('canvas');
      cv.width = size; cv.height = size;
      const c = cv.getContext('2d');
      c.translate(size / 2, size / 2);
      (COSTUME_PAINTERS[costume] || COSTUME_PAINTERS.robot)(c, s);
      entry = { cv: cv, half: size / 2 };
      costumeCache[key] = entry;
    }
    return entry;
  }
  function drawCostume(c, costume, x, y, dirDeg, sizePct, rotStyle, effects) {
    const s = 30 * sizePct / 100;
    c.save();
    c.translate(x, y);
    if (effects && (effects.color || effects.ghost)) {
      const f = [];
      if (effects.color) f.push('hue-rotate(' + effects.color + 'deg)');
      if (effects.ghost) f.push('opacity(' + (100 - effects.ghost) + '%)');
      try { c.filter = f.join(' '); } catch (e) {}
    }
    let ang = 0;
    if (rotStyle === 'all') ang = (dirDeg - 90) * Math.PI / 180;
    else if (rotStyle === 'leftright' && (dirDeg > 90 || dirDeg < -90)) c.scale(-1, 1);
    c.rotate(ang);
    if (costume.indexOf('img:') === 0) {
      if (images[costume] && images[costume].complete && images[costume].naturalWidth) {
        const im = images[costume], k = (s * 2) / Math.max(im.width, im.height);
        c.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
      } else {
        // صورة تالفة أو لم تُحمّل بعد: عنصر نائب مرئي حتى لا يختفي الكائن من المسرح
        c.fillStyle = '#cbd5e1';
        c.fillRect(-s, -s, s * 2, s * 2);
        c.strokeStyle = '#94a3b8';
        c.strokeRect(-s, -s, s * 2, s * 2);
        c.fillStyle = '#64748b';
        c.font = 'bold ' + Math.round(s * 1.2) + 'px sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('؟', 0, 0);
      }
    } else {
      const bmp = costumeBitmap(costume, s);
      c.drawImage(bmp.cv, -bmp.half, -bmp.half);
    }
    c.restore();
  }

  const BACKDROP_PAINTERS = {
    sky: function (c) { grad(c, '#7dd3fc', '#e0f2fe'); c.fillStyle = '#fde047'; c.beginPath(); c.arc(W * 0.15, H * 0.18, 26, 0, 7); c.fill(); },
    night: function (c) { grad(c, '#0f172a', '#312e81'); c.fillStyle = '#f8fafc'; c.beginPath(); c.arc(W * 0.8, H * 0.2, 22, 0, 7); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % W, (i * 53) % (H * 0.8), 2, 2); },
    grid: function (c) { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.strokeStyle = '#e2e8f0'; c.lineWidth = 1; for (let x = 0; x <= W; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y <= H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.strokeStyle = '#94a3b8'; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); },
    sand: function (c) { grad(c, '#fde68a', '#f59e0b'); },
    grass: function (c) { grad(c, '#86efac', '#22c55e'); },
    white: function (c) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); }
  };
  function grad(c, a, b) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, a); g.addColorStop(1, b);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  function sx(x) { return W / 2 + x; }
  function sy(y) { return H / 2 - y; }

  function paintBackdrop(c2d) {
    if (rt.backdrop.indexOf('img:') === 0 && images[rt.backdrop] && images[rt.backdrop].complete) {
      const im = images[rt.backdrop];
      const k = Math.max(W / im.width, H / im.height);
      c2d.fillStyle = '#fff'; c2d.fillRect(0, 0, W, H);
      c2d.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
    } else {
      (BACKDROP_PAINTERS[rt.backdrop] || BACKDROP_PAINTERS.white)(c2d);
    }
  }
  function draw() {
    paintBackdrop(ctx);
    const penKey = rt.penStrokes.reduce(function (n2, s2) { return n2 + s2.points.length; }, 0) + '/' + rt.penStrokes.length + '/' + rt.stamps.length;
    if (penKey !== lastPenKey || penDirty) {
      pctx.clearRect(0, 0, W, H);
      rt.penStrokes.forEach(function (st) {
        if (st.points.length < 1) return;
        pctx.strokeStyle = st.color; pctx.lineWidth = st.size;
        pctx.lineCap = 'round'; pctx.lineJoin = 'round';
        pctx.beginPath();
        st.points.forEach(function (p, i) { if (i === 0) pctx.moveTo(sx(p[0]), sy(p[1])); else pctx.lineTo(sx(p[0]), sy(p[1])); });
        if (st.points.length === 1) pctx.lineTo(sx(st.points[0][0]) + 0.01, sy(st.points[0][1]));
        pctx.stroke();
      });
      rt.stamps.forEach(function (st2) { drawCostume(pctx, st2.costume, sx(st2.x), sy(st2.y), st2.dir, st2.size, 'all', st2.effects); });
      lastPenKey = penKey; penDirty = false;
    }
    ctx.drawImage(penCanvas, 0, 0);
    renderMonitors();
    rt.sprites.forEach(function (s) {
      if (!s.visible) return;
      drawCostume(ctx, s.costume, sx(s.x), sy(s.y), s.dir, s.size, s.rotationStyle, s.effects);
      if (s.bubble) {
        const bx = sx(s.x) + 20, by = sy(s.y) - s.radius() - 46;
        const text = s.bubble.text;
        ctx.font = '14px Tahoma, Arial';
        const tw = Math.min(220, ctx.measureText(text).width + 20);
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5;
        rr(ctx, Math.min(bx, W - tw - 4), Math.max(4, by), tw, 34, 9); ctx.fill(); ctx.stroke();
        if (s.bubble.kind === 'think') { ctx.beginPath(); ctx.arc(sx(s.x) + 8, sy(s.y) - s.radius() - 8, 4, 0, 7); ctx.fill(); ctx.stroke(); }
        ctx.fillStyle = '#0f172a'; ctx.textAlign = 'right'; ctx.direction = 'rtl';
        ctx.fillText(text, Math.min(bx, W - tw - 4) + tw - 10, Math.max(4, by) + 22);
      }
    });
    if (showGrid) {
      ctx.save();
      ctx.textAlign = 'left'; ctx.direction = 'ltr';
      ctx.font = '10px Tahoma, Arial'; ctx.fillStyle = 'rgba(15,23,42,.55)';
      ctx.strokeStyle = 'rgba(100,116,139,.35)'; ctx.lineWidth = 1;
      for (let gx = -200; gx <= 200; gx += 50) {
        ctx.beginPath(); ctx.moveTo(sx(gx), 0); ctx.lineTo(sx(gx), H); ctx.stroke();
        if (gx !== 0) ctx.fillText(String(gx), sx(gx) + 2, H / 2 - 5);
      }
      for (let gy = -150; gy <= 150; gy += 50) {
        ctx.beginPath(); ctx.moveTo(0, sy(gy)); ctx.lineTo(W, sy(gy)); ctx.stroke();
        if (gy !== 0) ctx.fillText(String(gy), W / 2 + 5, sy(gy) - 3);
      }
      ctx.strokeStyle = 'rgba(30,41,59,.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(sx(0), 0); ctx.lineTo(sx(0), H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, sy(0)); ctx.lineTo(W, sy(0)); ctx.stroke();
      ctx.fillStyle = 'rgba(30,41,59,.8)';
      ctx.fillText('0', W / 2 + 3, H / 2 - 4);
      ctx.restore();
    }
  }
  let showGrid = false;

  // ===== استشعار الألوان: هل يلامس الكائن لوناً / هل لون منه يلامس لوناً =====
  const worldCv = document.createElement('canvas'); worldCv.width = W; worldCv.height = H;
  const worldCtx = worldCv.getContext('2d', { willReadFrequently: true });
  const sprCv = document.createElement('canvas'); sprCv.width = W; sprCv.height = H;
  const sprCtx = sprCv.getContext('2d', { willReadFrequently: true });
  function hexRgb(h) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(h).trim());
    return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : null;
  }
  function nearC(d, i, rgb, tol) {
    return Math.abs(d[i] - rgb[0]) <= tol && Math.abs(d[i + 1] - rgb[1]) <= tol && Math.abs(d[i + 2] - rgb[2]) <= tol;
  }
  rt.colorProbe = function (s, hex1, hex2) {
    if (!s || !s.visible) return false;
    const c1 = hexRgb(hex1); if (!c1) return false;
    const c2 = hex2 ? hexRgb(hex2) : null; if (hex2 && !c2) return false;
    paintBackdrop(worldCtx);
    worldCtx.drawImage(penCanvas, 0, 0);
    sprCtx.clearRect(0, 0, W, H);
    drawCostume(sprCtx, s.costume, sx(s.x), sy(s.y), s.dir, s.size, s.rotationStyle, s.effects);
    const r = Math.ceil(s.radius()) + 4;
    const bx = Math.max(0, Math.round(sx(s.x) - r)), by = Math.max(0, Math.round(sy(s.y) - r));
    const bw = Math.min(W - bx, r * 2), bh = Math.min(H - by, r * 2);
    if (bw <= 0 || bh <= 0) return false;
    const wd = worldCtx.getImageData(bx, by, bw, bh).data;
    const sd = sprCtx.getImageData(bx, by, bw, bh).data;
    const TOL = 45;
    for (let i = 0; i < sd.length; i += 4) {
      if (sd[i + 3] < 128) continue;
      if (!c2) {
        if (nearC(wd, i, c1, TOL)) return true;
      } else if (nearC(sd, i, c1, TOL) && nearC(wd, i, c2, TOL)) {
        return true;
      }
    }
    return false;
  };

  // ===== مدخلات المسرح (فأرة ولمس) =====
  canvas.addEventListener('pointermove', function (e) {
    const r = canvas.getBoundingClientRect();
    input.mouseX = Math.round((e.clientX - r.left) * (W / r.width) - W / 2);
    input.mouseY = Math.round(H / 2 - (e.clientY - r.top) * (H / r.height));
    if (dragSprite) {
      dragMoved = true;
      dragSprite.x = input.mouseX;
      dragSprite.y = input.mouseY;
      draw();
    }
  });
  let dragSprite = null, dragMoved = false;
  canvas.addEventListener('pointerdown', function (e) {
    input.mouseDown = true;
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (W / r.width) - W / 2;
    const my = H / 2 - (e.clientY - r.top) * (H / r.height);
    for (let i = rt.sprites.length - 1; i >= 0; i--) {
      const s = rt.sprites[i];
      if (s.visible && s.draggable !== false && Math.hypot(mx - s.x, my - s.y) <= s.radius() + 6) { dragSprite = s; dragMoved = false; break; }
    }
  });
  window.addEventListener('pointerup', function () {
    input.mouseDown = false;
    if (dragSprite && dragMoved) autosave(); // احفظ موضع الكائن بعد السحب
    setTimeout(function () { dragSprite = null; }, 0);
  });
  canvas.addEventListener('click', function (e) {
    if (dragMoved) { dragMoved = false; return; }
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (W / r.width) - W / 2;
    const my = H / 2 - (e.clientY - r.top) * (H / r.height);
    for (let i = rt.sprites.length - 1; i >= 0; i--) {
      const s = rt.sprites[i];
      if (s.visible && Math.hypot(mx - s.x, my - s.y) <= s.radius() + 6) { rt.clickSprite(s.id); return; }
    }
    rt.sprites.forEach(function (s) { rt.emit('stageclick', s); });
  });
  // تجاهل المفاتيح داخل حقول الإدخال (مربع الإجابة، تعديل العدادات، البحث...) — لا تُرسل للبرنامج
  function typingTarget(t) {
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  }
  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey) {
      if (e.key === 's') { e.preventDefault(); document.getElementById('save').click(); }
      else if (e.key === 'o') { e.preventDefault(); document.getElementById('open').click(); }
      return;
    }
    if (typingTarget(e.target)) return;
    input.keys.add(e.key === ' ' ? 'Space' : e.key);
    rt.emitKey(e.key === ' ' ? 'Space' : e.key);
  });
  window.addEventListener('keyup', function (e) { input.keys.delete(e.key === ' ' ? 'Space' : e.key); });

  // ===== أزرار اللمس (للهواتف والأجهزة اللوحية) =====
  const pad = document.getElementById('gamepad');
  const padPointers = {}; // pointerId -> key
  function padPress(btn, pid) {
    const k = btn.getAttribute('data-k');
    padPointers[pid] = k;
    btn.classList.add('on');
    input.keys.add(k); rt.emitKey(k);
  }
  function padRelease(pid) {
    const k = padPointers[pid];
    if (!k) return;
    delete padPointers[pid];
    let still = false;
    Object.keys(padPointers).forEach(function (p) { if (padPointers[p] === k) still = true; });
    if (!still) {
      input.keys.delete(k);
      document.querySelectorAll('.gbtn').forEach(function (b) { if (b.getAttribute('data-k') === k) b.classList.remove('on'); });
    }
  }
  document.querySelectorAll('.gbtn').forEach(function (btn) {
    btn.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { btn.setPointerCapture(e.pointerId); } catch (er) {}
      padPress(btn, e.pointerId);
    });
    btn.addEventListener('pointerup', function (e) { padRelease(e.pointerId); });
    btn.addEventListener('pointercancel', function (e) { padRelease(e.pointerId); });
  });
  function setPadVisible(show) { pad.style.display = show ? 'flex' : 'none'; }
  rt.onpad = setPadVisible;
  document.getElementById('padbtn').addEventListener('click', function () {
    setPadVisible(pad.style.display === 'none' || pad.style.display === '');
  });

  // ===== Blockly =====
  LabbanatBlocks.defineBlocks(Blockly, rt);
  const SPRITES_PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAAB8CAQAAAA8hX1TAAAABGdBTUEAALGPC/xhBQAAACBjSFJNAAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAAAmJLR0QA/4ePzL8AAAAJcEhZcwAADdcAAA3XAUIom3gAAAkESURBVHja7ZxrbBTXFcePwdiY0LRQ8AMopQ0NzxZCgEB5KeShRBFSPkRtVbX0G1+qKBVVRcSrG8W79393kYuNGzBN0tYJIRgloV+SqA0lwkSxHTcPaKvKBmogSYMNmLW9gIN3//2wr5nZmfXu2uB1NHe+eHfmP3t+955z7rnjmRH5yrblUpDF0ffll/EVUidhGZuFYkAa5Nv5Yfw4eUqCQmECYImEhTZbRFYnVGGhhMQjJSNt/gY5nTAwOQIv2gK8ZNDFES/Ixqxcb1jbXHnLZGASoCw2JsYtJDNtACiUd2Xx7Td+slTLTYuJxhh4OgVgu0lvdrKw1EvZ7TO+UDZJl42LGAGKpM2077xMSANAoXTLFim+fQCdgwCIPG7a94TlHCMKkIkLiYi8ndhzIiVQR9SFkkH8ZlqA+THEsNybojUH8aJ8S6PxVisUSp2NLi/SqNNElmyT5JIEpdwBICQeGZ/vpcSTsjnfS4n0xVyhFI2GYs5tedC4nGOyOHpFfhlfwTqGmcV6gANsYH4EMYv4FIMkGQfgPQzTrkWYWA8wTDJEcGJGOa5efnmrzN/AMwkDEyPAF20B6g26OOIFbmT6iWy8fChHpPBWGD+Xb5kMTAKU8WqK+SHOtAEgySamS6p7pU2+NvzGT2Y1b1pMNMQAt6QAbDPpzU4WZj3ti7l18qUsHW7jC7mJXTYuMtYUGW2mfec5IQ0ASfbSQ2s5XST/lurh7/1CbmJnegARPm7aZ1kP2AB0cwuTs/YMmSIim6RTvnFrgndSehcSEeHbiT0nrIFq40KlpgNOyWWZI2ctC9FhhpjDN9MCzOeXMfNS1gMmgGNMXQ88LANyRXpl8q2eBTbwtBOACGtJkvtsdOFEbGx0OPU2oVTdjolsnHUiMznaJQZZ7gAQoofO64ECKcvqWt+QS4kBu1KCT3KzYykxM7/qoWV2MyoLWWRf+rnlr9vc5ja3ffUaZuIM6Lzp8/67RrH5eY6Qifl5g4CbmZia3eYZ4wK4AC6AC+C20dZYMBzbyE1n4VHu/aMfIDLKAdRoT6DDNgMUugAugAvgArgALoAL4AK4AC6AC5Dj1jB2pAAGRvuCxgVwAVwAF8AFcAFcABfABXABXAAXYNQCXBkWgB4ZqYbDwwGgG0YMQM3G5SEDXNYzREYS4dAQHOmKblCzJb8aGtGcvcozHo9hP1rRhQgiuIRW7MdjnvFZ6y8hggi60KrrstFbMlN213kqp+s69NqOUC/2V04fXI/9Q9EPCaCqRPkQAhFBi97mWxkoZQELAqW+ldiKFkRAhJSvqsRZDxXXY6u9Ht4MR6JuHFbrnyMM6l/419SNG1yhp6EFRAQH7SNBzcZBREC06Gnp9PoV+xs5E/pme73x0HvUy+g2DV83Dqh7047VInwKol2nfU5PL0U7iM/8i617/IvxGYi29L+ilqEdxKep+kTzTcWB6H0r6hNVr/3Qqh4fgdG+CZTaq/zluACq476pg7rZZPwNxOfmdOutyEL/Tqo+2Y/fx1kQ1zQC3zGRz4p6p+rAIlvfbQbx90wcTaRuHN4B0ZKMhaoStIA4mrH+KIhmm1jwLkQQxHuV33LID40gelIRVCWI9qqMH3Krmox2UFUmus2btf40iGdTnecsqBtqHN+I4inSr4Cqw+xI3gr0IaJtn2Py3edbaRsLyxFBKBqMehpCiKhl2WRHvRwR9HkrzO7zEogPqkrSD596F8QB08n2gjjkENpB9NnfRadfBbFPRAT7QP1q1jPUIVDvNWeRMK7vGvS5eD0D1xD2L0mOCoKI+O52+JmwU3ntuxsRBGuKa4oRRMT/vWwBonpP8qk29ScQAYvL3KkfUA/i6xYEgOrlhO4REK2O/RR2Xh+gFcSjeBTEBzmVOf8A1SOxDw1j0QUa+5EF2IprIIhr2G50AzULxNU4u/o9iJ25AOgdoN6L50C9IyeAnSCei59sBYh/mXY/baryTQ+g4ySI2BsN0AT61+Q0AqtBNKM5ea7smn8NiKb4yX4C4qDBeSaizzQTX/PcaQn3n8X+vghaskGGAN4yEJ3oBP3lOQGUg7go6njCSMPTvlhrrQXVesNenfi+CTdAY+JVyxByXDGE9ApjUgbRj37QEIqil6fT+wzvS6gpBnFDcBQEEQbxO8vwmJeK9xsAArFvB3AM10HjnOhfgh5HAy4ZZ4uaYhD91g7QS9Pou4yzhWc8iBtxk35kzuWBOyyn6dOGd0HgAIifJl3IuTpM50L+8rgLObtguuatAHExOXDEf0w/vdnkQL8x7fsniB/G/n4f9K/LKYjXgmhCE4i1OcXAOhDvx4djDL4A9RxTmvsVgtELJerXxjTqvwvE5fgNBWoPiGdyAVAeELWoBZUnpzT6DKj2JD++AGK3tcr0rfKt8kyw5O9dIP6c+PQQiI9zGoGPQf2QehjERzldgvgEVA8mT7cAA+gf/KE2NQvXEQ78wFDcdoO++VmXEvOj06GnCFdBPS/rUmI+iG5TAY4XQHxo7e+U6wVNIP5oQtoD4nUHgKvotS/m8DqIWhER1IJ4LWsHesPkQCIiahLaQPUXZ4SqErwG4rS5cg+Uogf0rbINtMXJss/Uf6tA9HjLYhNaLyLxpJCh+atB9KSsD31zcQVEq8Oi/LtoAdGd6i7YmbpKSDv8U1WHsYLSvwXx38GXk8kuUx0OFZSegzYQ/ara7JV6HnajH0S7nbd7itAIorEmo5dDeorUcRCNyfnXU6RPgOp4ZvqaYqve4kj6D7EL7W04rKqxG4fRFpt3n3da9vm+iTMg3vMO+orIXVNwDMQ585G7pmSrTzveeh724wvTTNyJ57EgrVcuUB2g6nCuTKMliuoAcc670EmfvjL1r8E5UHWktyU2teml+gmEQfVjtSyTq3OBUjSCII6kmhdL1EdAEI32vRco1SdAEG/Ym+ddGNWr45lHW5aXFj1F2B6dvfUpVanWV073TAzcUTldrVeVOAmCCGK7g+9GY2FHrAY7iWf1/Ua9PhXV623O+mG5uOubqqod/s9wWVUPnmmGqrcC/BXHcri8XqjWYzca8T/0oQ+foxG79QOZ344Z1esTRr1ab6//P5G7ylGflo+2AAAAJXRFWHRkYXRlOmNyZWF0ZQAyMDE4LTA5LTIzVDE5OjI2OjQ4KzAwOjAwGMCiogAAACV0RVh0ZGF0ZTptb2RpZnkAMjAxOC0wOS0yM1QxOToyNjo0OCswMDowMGmdGh4AAAAZdEVYdFNvZnR3YXJlAHd3dy5pbmtzY2FwZS5vcmeb7jwaAAAAAElFTkSuQmCC';
  const ws = Blockly.inject('blocklyDiv', {
    toolbox: LabbanatBlocks.TOOLBOX,
    rtl: true,
    zoom: { controls: true, wheel: true, startScale: 0.85 },
    trashcan: true,
    grid: { spacing: 20, length: 3, colour: '#e2e8f0', snap: false },
    renderer: 'zelos',
    media: SPRITES_PNG + '#', // حيلة: الرمز # يجعل اللاحق fragment فيُقرأ base64 ويتجاهل اسم الملف
  });

  // فئة المتغيرات: أضف لبنتَي إظهار/إخفاء العداد بعد لبنات Blockly الجاهزة
  (function () {
    const orig = Blockly.Variables && Blockly.Variables.flyoutCategory;
    if (!orig) return;
    ws.registerToolboxCategoryCallback('VARIABLE', function (w) {
      const list = orig(w).slice();
      if (w.getAllVariables().length) {
        ['lb_show_monitor', 'lb_hide_monitor'].forEach(function (type) {
          if (typeof document !== 'undefined') {
            const el = document.createElement('block');
            el.setAttribute('type', type);
            list.push(el);
          } else {
            list.push({ kind: 'block', type: type });
          }
        });
      }
      return list;
    });
  })();

  // فئة «القوائم»: زر إنشاء قائمة + لبنات القوائم عند وجود قائمة واحدة على الأقل
  ws.registerToolboxCategoryCallback('LIST', function (w) {
    const items = [];
    if (typeof document !== 'undefined') {
      const btn = document.createElement('button');
      btn.setAttribute('text', '➕ أنشئ قائمة');
      btn.setAttribute('callbackkey', 'LB_CREATE_LIST');
      items.push(btn);
      const hasList = w.getAllVariables().some(function (v) { return v.type === 'list'; });
      if (hasList) {
        ['lb_list_add', 'lb_list_delete', 'lb_list_delete_all', 'lb_list_insert', 'lb_list_replace',
          'lb_list_item', 'lb_list_index', 'lb_list_length', 'lb_list_contains'].forEach(function (type) {
          const el = document.createElement('block');
          el.setAttribute('type', type);
          items.push(el);
        });
      }
    } else {
      items.push({ kind: 'button', text: '➕ أنشئ قائمة', callbackkey: 'LB_CREATE_LIST' });
    }
    return items;
  });
  ws.registerButtonCallback('LB_CREATE_LIST', function () {
    const name = window.prompt('اسم القائمة الجديدة:', 'قائمتي');
    if (!name || !name.trim()) return;
    const nm = name.trim();
    if (ws.getVariable(nm, 'list')) { setStatus('القائمة «' + nm + '» موجودة أصلاً', false); return; }
    const v = ws.createVariable(nm, 'list');
    if (!v) return;
    rt.listGet(v.getId());
    rt.monitors[v.getId()] = true; // تظهر على المسرح مثل سكراتش
    renderMonitors(); renderMonPanel(); autosave();
    setStatus('أُنشئت القائمة «' + nm + '»');
  });

  window.__ws = ws; // for debugging

  // ===== بحث اللبنات =====
  const searchbox = document.getElementById('searchbox');
  const searchres = document.getElementById('searchres');
  function closeSearch() { searchres.style.display = 'none'; }
  searchbox.addEventListener('input', function () {
    const q = searchbox.value.trim();
    if (!q) { closeSearch(); return; }
    const hits = LabbanatBlocks.SEARCH.filter(function (b) { return b.text.indexOf(q) >= 0; }).slice(0, 8);
    searchres.innerHTML = '';
    if (!hits.length) {
      const d = document.createElement('div');
      d.className = 'sr'; d.textContent = 'لا نتائج';
      searchres.appendChild(d);
    }
    hits.forEach(function (h) {
      const d = document.createElement('div');
      d.className = 'sr';
      const dot = document.createElement('span');
      dot.className = 'dot'; dot.style.background = h.colour || '#94a3b8';
      const tx = document.createElement('span');
      tx.textContent = h.text;
      d.appendChild(dot); d.appendChild(tx);
      d.addEventListener('click', function () {
        try {
          const b = ws.newBlock(h.type);
          b.initSvg(); b.render();
          const m = ws.getMetricsManager().getViewMetrics();
          b.moveBy(m.left + m.width / 2 - 60, m.top + 60);
          b.bumpNeighbours();
          setStatus('أُضيفت لبنة: ' + h.text);
        } catch (e) { setStatus('تعذرت إضافة اللبنة', false); }
        searchbox.value = ''; closeSearch();
      });
      searchres.appendChild(d);
    });
    searchres.style.display = 'block';
  });
  // ===== مدير المشاريع المحفوظة (تخزين محلي على الجهاز) =====
  const PROJ_KEY = 'labbanat.projects';
  function readProjects() {
    try { return JSON.parse(localStorage.getItem(PROJ_KEY) || '{}'); } catch (e) { return {}; }
  }
  function writeProjects(p) {
    try { localStorage.setItem(PROJ_KEY, JSON.stringify(p)); return true; }
    catch (e) { setStatus('تنبيه: مساحة التخزين المحلية ممتلئة', false); return false; }
  }
  function refreshProjList() {
    const box = document.getElementById('projlist');
    box.innerHTML = '';
    const p = readProjects();
    const names = Object.keys(p).sort(function (a, b) { return (p[b].savedAt || 0) - (p[a].savedAt || 0); });
    if (!names.length) {
      box.innerHTML = '<div class="mrow"><span>لا مشاريع محفوظة بعد — اكتب اسماً واضغط «احفظ».</span></div>';
      return;
    }
    names.forEach(function (n) {
      const row = document.createElement('div');
      row.className = 'mrow';
      const lbl = document.createElement('span');
      const d = p[n].savedAt ? new Date(p[n].savedAt) : null;
      lbl.textContent = '📁 ' + n + (d ? ' — ' + d.toLocaleDateString('ar') + ' ' + d.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' }) : '');
      const openB = document.createElement('button');
      openB.textContent = 'فتح';
      openB.addEventListener('click', function () {
        try {
          loadProject(JSON.parse(JSON.stringify(p[n].data)));
          document.getElementById('projname').value = n;
          setStatus('فُتح «' + n + '»');
        } catch (e) { setStatus('تعذر فتح المشروع المحفوظ', false); }
      });
      const del = document.createElement('button');
      del.textContent = '🗑 حذف';
      del.addEventListener('click', function () {
        if (!confirm('احذف مشروع «' + n + '»؟')) return;
        const pp = readProjects();
        delete pp[n];
        writeProjects(pp);
        refreshProjList();
      });
      row.appendChild(lbl); row.appendChild(openB); row.appendChild(del);
      box.appendChild(row);
    });
  }
  document.getElementById('projsave').addEventListener('click', function () {
    const name = document.getElementById('projname').value.trim();
    if (!name) { setStatus('اكتب اسم المشروع أولاً', false); return; }
    const p = readProjects();
    if (p[name] && !confirm('مشروع بهذا الاسم موجود — استبداله؟')) return;
    p[name] = {
      savedAt: Date.now(),
      data: { app: 'labbanat', version: 1, ws: Blockly.serialization.workspaces.save(ws), rt: rt.serialize() }
    };
    if (writeProjects(p)) { setStatus('حُفظ «' + name + '»'); refreshProjList(); }
  });
  // 🌐 انشر كلعبة ويب: صفحة HTML مستقلة تلعب المشروع دون المحرر (فكرة عصرية تتجاوز سكراتش)
  document.getElementById('projweb').addEventListener('click', function () {
    const proj = { app: 'labbanat', version: 1, ws: Blockly.serialization.workspaces.save(ws), rt: rt.serialize() };
    const json = JSON.stringify(proj).replace(/<\//g, '<\\/');
    let html = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
    // أزل محتوى حاوية Blockly الحيّ (تُعاد حقنه عند التحميل) حتى لا تتضاعف اللبنات
    html = html.replace(/<div id="blocklyDiv"[^>]*>[\s\S]*?<\/main>/, '<div id="blocklyDiv"></div></main>');
    html = html.replace('window.__EMBEDDED_PROJECT__ = null;', 'window.__EMBEDDED_PROJECT__ = ' + json + ';');
    const blob = new Blob([html], { type: 'text/html' });
    const an = document.createElement('a');
    an.href = URL.createObjectURL(blob);
    an.download = 'لعبتي-لبنات.html';
    an.click();
    setStatus('صُدّرت لعبتك كصفحة ويب 🌐 — افتحها في أي متصفح');
  });
  document.getElementById('projbtn').addEventListener('click', function () {
    refreshProjList();
    const panel = document.getElementById('projpanel');
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
  });

  // ===== مبدّل الخلفيات اليدوي =====
  const bdswitch = document.getElementById('bdswitch');
  document.getElementById('bdsbtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (bdswitch.style.display === 'grid') { bdswitch.style.display = 'none'; return; }
    bdswitch.innerHTML = '';
    const names = { sky: 'سماء', night: 'ليل', grid: 'شبكة', sand: 'رمال', grass: 'عشب', white: 'أبيض' };
    rt.backdrops.forEach(function (b) {
      const d = document.createElement('div');
      d.className = 'bd' + (b === rt.backdrop ? ' sel' : '');
      d.textContent = names[b] || String(b).replace(/^img:/, '🖼️ ');
      d.addEventListener('click', function () {
        rt.backdrop = b;
        rt.changed(); draw(); autosave();
        bdswitch.style.display = 'none';
      });
      bdswitch.appendChild(d);
    });
    bdswitch.style.display = 'grid';
  });
  document.addEventListener('click', function (e) {
    if (!bdswitch.contains(e.target) && e.target.id !== 'bdsbtn') bdswitch.style.display = 'none';
  });

  document.addEventListener('click', function (e) {
    if (e.target !== searchbox && !searchres.contains(e.target)) closeSearch();
  });


  // ===== تشغيل =====
  const jg = Blockly.JavaScript || (window.javascript && window.javascript.javascriptGenerator);
  const AsyncFn = Object.getPrototypeOf(async function () {}).constructor;
  let statusEl = document.getElementById('status');
  function setStatus(t, ok) {
    statusEl.textContent = t;
    statusEl.style.color = ok === false ? '#dc2626' : '#475569';
  }
  const HATS = ['lb_flag', 'lb_key', 'lb_click', 'lb_stage_click', 'lb_recv', 'lb_backdrop_event', 'lb_clone_start', 'lb_when_timer', 'lb_when_loudness'];
  function currentCode() {
    jg.init(ws);
    let code = '';
    let orphans = 0;
    ws.getTopBlocks(true).forEach(function (b) {
      if (b.type.indexOf('lb_') === 0 && HATS.indexOf(b.type) < 0) { orphans++; return; }
      code += jg.blockToCode(b);
    });
    code = jg.finish(code);
    if (orphans > 0) setStatus('تنبيه: ' + orphans + ' لبنة غير متصلة بقبعة حدث لن تعمل');
    return code;
  }
  async function run() {
    rt.clearHandlers();
    rt.stopAll();
    rt.stopped = false;
    penDirty = true;
    const code = currentCode();
    document.getElementById('codetxt').textContent = code;
    document.getElementById('loudmeter').style.display = code.indexOf('loudness') >= 0 ? 'flex' : 'none';
    try {
      const fn = new AsyncFn('__rt', code + '\nreturn __rt;');
      const r = await fn(rt);
      setStatus('يعمل... اضغط 🚩 على المسرح أو المفاتيح');
      await r.greenFlag();
    } catch (e) {
      setStatus('خطأ: ' + e.message, false);
      console.error(e);
    }
  }
  document.getElementById('run').addEventListener('click', run);
  document.getElementById('stop').addEventListener('click', function () { rt.stopAll(); setStatus('متوقف'); });
  document.getElementById('speed').addEventListener('input', function (e) { rt.speed = e.target.value / 100; });

  // لوحة الكود: تحديث حي
  let codeTimer = null;
  ws.addChangeListener(function (e) {
    if (e.type === Blockly.Events.UI) return;
    if (codeTimer) clearTimeout(codeTimer);
    codeTimer = setTimeout(function () {
      try { document.getElementById('codetxt').textContent = currentCode(); } catch (err) {}
      autosave();
    }, 400);
  });
  document.getElementById('codetoggle').addEventListener('click', function () {
    const p = document.getElementById('codepanel');
    p.style.display = p.style.display === 'none' ? 'flex' : 'none';
  });

  // ===== الكائنات =====
  const COSTUME_NAMES = { robot: 'روبوت', rocket: 'صاروخ', star: 'نجمة', butterfly: 'فراشة', ball: 'كرة', car: 'سيارة', fish: 'سمكة', arrow: 'سهم', stickman: 'ستيك مان', stickman1: 'ستيك مان', stickman2: 'ستيك مان (مشي ١)', stickman3: 'ستيك مان (مشي ٢)' };
  function refreshSprites() {
    if (!selectedSprite() && rt.sprites[0]) selectedId = rt.sprites[0].id;
    const bar = document.getElementById('sprites');
    bar.querySelectorAll('.spr').forEach(function (n) { n.remove(); });
    rt.sprites.forEach(function (s) {
      const d = document.createElement('div');
      d.className = 'spr';
      const cv = document.createElement('canvas');
      cv.width = 44; cv.height = 44;
      const c2 = cv.getContext('2d');
      c2.save(); c2.translate(22, 22); c2.scale(0.5, 0.5); c2.translate(-0, -0);
      drawCostume(c2, s.costume, 0, 0, 90, 100, 'none');
      c2.restore();
      const lbl = document.createElement('span');
      lbl.textContent = s.name;
      const del = document.createElement('button');
      del.className = 'del'; del.textContent = '×'; del.title = 'حذف الكائن';
      del.addEventListener('click', function () {
        if (rt.sprites.length <= 1) { setStatus('لا يمكن حذف آخر كائن', false); return; }
        rt.removeSprite(s.id); refreshSprites(); draw(); autosave();
      });
      d.appendChild(cv); d.appendChild(lbl); d.appendChild(del);
      d.addEventListener('click', function () {
        bar.querySelectorAll('.spr').forEach(function (n) { n.classList.remove('sel'); });
        d.classList.add('sel');
        selectedId = s.id;
        showProps();
      });
      if (s.id === selectedId) d.classList.add('sel');
      bar.insertBefore(d, document.getElementById('addspr'));
    });
  }
  document.getElementById('addspr').addEventListener('click', function () {
    const menu = document.getElementById('costumes');
    menu.innerHTML = '';
    ['robot', 'rocket', 'star', 'butterfly', 'ball', 'car', 'fish', 'arrow', 'stickman'].forEach(function (id) {
      const b = document.createElement('button');
      const cv = document.createElement('canvas'); cv.width = 52; cv.height = 52;
      drawCostume(cv.getContext('2d'), id === 'stickman' ? 'stickman2' : id, 26, 26, 90, 100, 'none');
      const sp = document.createElement('span'); sp.textContent = COSTUME_NAMES[id];
      b.appendChild(cv); b.appendChild(sp);
      b.addEventListener('click', function () {
        rt.addSprite({ costumes: id === 'stickman' ? ['stickman1', 'stickman2', 'stickman3'] : [id], name: COSTUME_NAMES[id] + ' ' + (rt.sprites.length + 1) });
        menu.style.display = 'none'; refreshSprites(); draw(); autosave();
      });
      menu.appendChild(b);
    });
    const up = document.createElement('button');
    up.innerHTML = '<span style="font-size:26px">🖼️</span><span>صورة من جهازك</span>';
    up.addEventListener('click', function () { document.getElementById('imgfile').click(); });
    menu.appendChild(up);
    menu.style.display = menu.style.display === 'grid' ? 'none' : 'grid';
  });
  document.getElementById('imgfile').addEventListener('change', function (e) {
    const f = e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = function () {
      const im = new Image();
      im.onload = function () {
        const key = 'img:' + f.name;
        images[key] = im;
        rt.imageData[key] = rd.result; // تُحفظ الصورة مع المشروع
        rt.addSprite({ costumes: [key], name: f.name.replace(/\.\w+$/, '') });
        document.getElementById('costumes').style.display = 'none';
        refreshSprites(); draw(); autosave();
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
    e.target.value = '';
  });

  // رسم خلفية جديدة، أو تحرير الخلفية الحالية إذا كانت صورة
  document.getElementById('bdpaintbtn').addEventListener('click', function () {
    const cur = rt.backdrop;
    if (cur && cur.indexOf('img:') === 0 && images[cur]) openPaint(cur, 'backdrop');
    else openPaint(null, 'backdrop');
  });
  document.addEventListener('click', function (e) {
    const menu = document.getElementById('costumes');
    if (menu.style.display === 'grid' && !menu.contains(e.target) && e.target.id !== 'addspr' && !document.getElementById('addspr').contains(e.target)) menu.style.display = 'none';
  });

  // ===== حفظ / فتح =====
  function rebuildImages() {
    // يعيد بناء عناصر الصور من rt.imageData بعد فتح مشروع
    Object.keys(rt.imageData || {}).forEach(function (key) {
      if (images[key]) return;
      const im = new Image();
      im.onload = function () { refreshSprites(); draw(); };
      im.src = rt.imageData[key];
      images[key] = im;
    });
  }
  function autosave() {
    try {
      const data = JSON.stringify({
        ws: Blockly.serialization.workspaces.save(ws), rt: rt.serialize()
      });
      try {
        const prev = localStorage.getItem('labbanat');
        if (prev) localStorage.setItem('labbanat.bak', prev);
      } catch (e) {}
      localStorage.setItem('labbanat', data);
    } catch (e) {
      setStatus('تنبيه: تعذر الحفظ التلقائي (امتلأت مساحة التخزين المحلية)', false);
    }
  }
  document.getElementById('save').addEventListener('click', function () {
    const data = JSON.stringify({ app: 'labbanat', version: 1, ws: Blockly.serialization.workspaces.save(ws), rt: rt.serialize() }, null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = 'مشروع-لبنات.json';
    a.click();
  });
  document.getElementById('open').addEventListener('click', function () { document.getElementById('openfile').click(); });
  document.getElementById('openfile').addEventListener('change', function (e) {
    const f = e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = function () {
      try {
        loadProject(JSON.parse(rd.result));
        setStatus('تم فتح المشروع');
      } catch (err) { setStatus('ملف غير صالح', false); }
    };
    rd.readAsText(f);
    e.target.value = '';
  });
  function loadProject(data) {
    rt.stopAll();
    rt.clearHandlers();
    const prevWs = Blockly.serialization.workspaces.save(ws);
    const prevRt = rt.serialize();
    try {
      if (data.rt) rt.loadState(data.rt);
      if (data.ws) Blockly.serialization.workspaces.load(data.ws, ws);
    } catch (err) {
      // استرجع الحالة السابقة عند فشل التحميل
      try {
        rt.loadState(prevRt);
        Blockly.serialization.workspaces.load(prevWs, ws);
      } catch (e2) {}
      throw new Error('ملف المشروع غير صالح أو تالف');
    }
    rebuildImages();
    Object.keys(rt.soundsData).forEach(function (name) {
      audio.addRecording(name, rt.soundsData[name].data, rt.soundsData[name].dur, function () {});
    });
    audio.setVolume(rt.volume);
    refreshSprites(); renderMonitors(); draw();
  }
  document.getElementById('new').addEventListener('click', function () {
    if (!confirm('مشروع جديد؟ سيُحذف العمل الحالي غير المحفوظ.')) return;
    rt.stopAll(); rt.clearHandlers();
    ws.clear();
    rt.loadState({ backdrop: 'sky', sprites: [{ name: 'روبوت 1', costumes: ['robot'] }] });
    localStorage.removeItem('labbanat');
    refreshSprites(); draw();
  });

  // ===== لوحة خصائص الكائن =====
  let selectedId = null;
  function selectedSprite() {
    return rt.sprites.find(function (s) { return s.id === selectedId; }) || null;
  }
  function showProps() {
    const s = selectedSprite();
    const p = document.getElementById('props');
    if (!s) { p.style.display = 'none'; return; }
    p.style.display = 'flex';
    document.getElementById('pname').value = s.name;
    document.getElementById('px').value = Math.round(s.x);
    document.getElementById('py').value = Math.round(s.y);
    document.getElementById('pdir').value = Math.round(s.dir);
    document.getElementById('psize').value = Math.round(s.size);
    document.getElementById('pvis').checked = s.visible;
    // قائمة أزياء الكائن
    const pcost = document.getElementById('pcost');
    pcost.innerHTML = '';
    s.costumes.forEach(function (ck, i) {
      const o = document.createElement('option');
      o.value = i;
      o.textContent = ck.indexOf('img:') === 0 ? ck.slice(4) : (COSTUME_NAMES[ck] || ck);
      pcost.appendChild(o);
    });
    pcost.value = s.costumeIndex;
    document.getElementById('pedit').style.display = s.costume.indexOf('img:') === 0 ? '' : 'none';
  }
  function bindProp(id, fn) {
    document.getElementById(id).addEventListener('change', function (e) {
      const s = selectedSprite();
      if (!s) return;
      fn(s, e.target);
      rt.changed(); draw(); refreshSprites(); autosave();
    });
  }
  bindProp('pname', function (s, el) { s.name = el.value || s.name; });
  bindProp('px', function (s, el) { s.x = parseFloat(el.value) || 0; });
  bindProp('py', function (s, el) { s.y = parseFloat(el.value) || 0; });
  bindProp('pdir', function (s, el) { s.dir = RT.normDir(parseFloat(el.value) || 0); });
  bindProp('psize', function (s, el) { s.size = Math.max(5, parseFloat(el.value) || 100); });
  bindProp('pvis', function (s, el) { s.visible = el.checked; });
  // أزرار نمط الدوران (مثل سكراتش)
  [['prot-all', 'all'], ['prot-lr', 'leftright'], ['prot-none', 'none']].forEach(function (pair) {
    document.getElementById(pair[0]).addEventListener('click', function () {
      const s = selectedSprite();
      if (!s) return;
      s.rotationStyle = pair[1];
      rt.changed(); draw(); autosave();
      setStatus('نمط الدوران: ' + { all: 'حر', leftright: 'يمين/يسار', none: 'بلا دوران' }[pair[1]]);
    });
  });
  document.getElementById('pcost').addEventListener('change', function (e) {
    const s = selectedSprite();
    if (!s) return;
    s.costumeIndex = parseInt(e.target.value, 10) || 0;
    rt.changed(); draw(); refreshSprites(); showProps(); autosave();
  });
  document.getElementById('pedit').addEventListener('click', function () {
    const s = selectedSprite();
    if (!s || s.costume.indexOf('img:') !== 0) { setStatus('التحرير متاح للأزياء المرسومة أو المرفوعة فقط', false); return; }
    openPaint(s.costume);
  });
  document.getElementById('pdup').addEventListener('click', function () {
    const s = selectedSprite();
    if (!s) return;
    const c = rt.addSprite({ name: s.name + ' نسخة', x: s.x + 30, y: s.y - 30, dir: s.dir, size: s.size, costumes: s.costumes.slice() });
    c.costumeIndex = s.costumeIndex;
    selectedId = c.id;
    refreshSprites(); showProps(); draw(); autosave();
  });

  // ===== تصدير واستيراد الكائنات =====
  // التصدير يشمل: الخصائص والأزياء (بالصور المرسومة/المرفوعة). اللبنات لا تُصدَّر لأنها تخص مساحة العمل المشتركة.
  document.getElementById('pexp').addEventListener('click', function () {
    const s = selectedSprite();
    if (!s) { setStatus('اختر كائناً أولاً', false); return; }
    const imgs = {};
    s.costumes.forEach(function (c) { if (rt.imageData[c]) imgs[c] = rt.imageData[c]; });
    const data = {
      labbanatSprite: 1,
      name: s.name, x: s.x, y: s.y, dir: s.dir, size: s.size,
      visible: s.visible, costumes: s.costumes.slice(), costumeIndex: s.costumeIndex,
      rotationStyle: s.rotationStyle, imageData: imgs
    };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = s.name + '.sprite.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    setStatus('صُدّر ' + s.name);
  });
  const impfile = document.createElement('input');
  impfile.type = 'file'; impfile.accept = '.json,application/json'; impfile.style.display = 'none';
  document.body.appendChild(impfile);
  document.getElementById('pimp').addEventListener('click', function () { impfile.click(); });
  function importSpriteData(data) {
    if (!data || data.labbanatSprite !== 1 || !Array.isArray(data.costumes) || !data.costumes.length) {
      throw new Error('bad');
    }
    // أعد بناء الصور المضمّنة
    Object.keys(data.imageData || {}).forEach(function (key) {
      rt.imageData[key] = data.imageData[key];
      const im = new Image();
      im.onload = function () { images[key] = im; draw(); };
      im.src = data.imageData[key];
    });
    const sp = rt.addSprite({
      name: data.name || 'كائن مستورد', x: data.x || 0, y: data.y || 0,
      dir: data.dir === undefined ? 90 : data.dir, size: data.size || 100,
      visible: data.visible !== false, costumes: data.costumes.slice()
    });
    sp.costumeIndex = Math.min(data.costumeIndex || 0, data.costumes.length - 1);
    if (data.rotationStyle) sp.rotationStyle = data.rotationStyle;
    selectedId = sp.id;
    refreshSprites(); showProps(); draw(); autosave();
    setStatus('استُورد ' + sp.name);
  }
  impfile.addEventListener('change', function (e) {
    const f = e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = function () {
      try {
        importSpriteData(JSON.parse(rd.result));
      } catch (err) {
        setStatus('ملف الكائن غير صالح', false);
      }
    };
    rd.readAsText(f);
    e.target.value = '';
  });

  // ===== فتح بالسحب والإفلات: أسقط ملف مشروع أو كائن في أي مكان بالنافذة =====
  let dragDepth = 0;
  window.addEventListener('dragenter', function (e) {
    if (!e.dataTransfer || !e.dataTransfer.types || e.dataTransfer.types.indexOf('Files') < 0) return;
    dragDepth++;
    document.body.classList.add('dropzone');
    e.preventDefault();
  });
  window.addEventListener('dragover', function (e) {
    if (document.body.classList.contains('dropzone')) e.preventDefault();
  });
  window.addEventListener('dragleave', function () {
    if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove('dropzone'); }
  });
  window.addEventListener('drop', function (e) {
    if (!document.body.classList.contains('dropzone')) return;
    e.preventDefault();
    dragDepth = 0;
    document.body.classList.remove('dropzone');
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (!f) return;
    f.text().then(function (txt) {
      let data;
      try { data = JSON.parse(txt); } catch (err) { setStatus('الملف المُسقط ليس JSON صالحاً', false); return; }
      try {
        if (data && data.app === 'labbanat' && data.ws) { loadProject(data); setStatus('تم فتح المشروع بالإفلات 📂'); }
        else if (data && data.labbanatSprite === 1) { importSpriteData(data); }
        else setStatus('الملف ليس مشروع لبنات ولا كائناً', false);
      } catch (err2) { setStatus('تعذر فتح الملف المُسقط', false); }
    }).catch(function () { setStatus('تعذر قراءة الملف المُسقط', false); });
  });

  // ===== محرر الرسم (ارسم زياً) =====
  const paintcv = document.getElementById('paintcv');
  const pctx2 = paintcv.getContext('2d', { willReadFrequently: true });
  let PW = 280, PH = 280;
  let editKind = 'sprite'; // sprite | backdrop
  let paintTool = 'brush', brushColor = '#0f172a', painting = false;
  let paintStart = null, paintSnap = null, editKey = null;
  const undoStack = [];
  function pushUndo() {
    try {
      undoStack.push(paintcv.toDataURL('image/png'));
      if (undoStack.length > 12) undoStack.shift();
    } catch (e) {}
  }
  function paintUndo() {
    const last = undoStack.pop();
    if (!last) return;
    const im = new Image();
    im.onload = function () { pctx2.clearRect(0, 0, PW, PH); pctx2.drawImage(im, 0, 0); };
    im.src = last;
  }
  const PALETTE = ['#0f172a', '#ffffff', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#92400e'];
  const pal = document.getElementById('pal');
  PALETTE.forEach(function (col, i) {
    const d = document.createElement('div');
    d.className = 'sw' + (i === 0 ? ' sel' : '');
    d.style.background = col;
    d.addEventListener('click', function () {
      brushColor = col;
      document.getElementById('pcolor').value = col;
      pal.querySelectorAll('.sw').forEach(function (n) { n.classList.remove('sel'); });
      d.classList.add('sel');
    });
    pal.appendChild(d);
  });
  document.getElementById('pcolor').addEventListener('input', function (e) {
    brushColor = e.target.value;
    pal.querySelectorAll('.sw').forEach(function (n) { n.classList.remove('sel'); });
  });
  document.querySelectorAll('.ptool').forEach(function (b) {
    b.addEventListener('click', function () {
      paintTool = b.getAttribute('data-t');
      document.querySelectorAll('.ptool').forEach(function (n) { n.classList.remove('sel'); });
      b.classList.add('sel');
    });
  });
  function paintPos(e) {
    const r = paintcv.getBoundingClientRect();
    return [(e.clientX - r.left) * (PW / r.width), (e.clientY - r.top) * (PH / r.height)];
  }
  function brushDot(x, y) {
    pctx2.globalCompositeOperation = paintTool === 'eraser' ? 'destination-out' : 'source-over';
    pctx2.fillStyle = brushColor;
    pctx2.beginPath();
    pctx2.arc(x, y, document.getElementById('brush').value / 2, 0, 7);
    pctx2.fill();
    pctx2.globalCompositeOperation = 'source-over';
  }
  function drawShape(x0, y0, x1, y1) {
    pctx2.strokeStyle = brushColor;
    pctx2.lineWidth = document.getElementById('brush').value;
    pctx2.lineCap = 'round';
    pctx2.beginPath();
    if (paintTool === 'line') { pctx2.moveTo(x0, y0); pctx2.lineTo(x1, y1); }
    else if (paintTool === 'rect') { pctx2.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }
    else if (paintTool === 'ellipse') {
      pctx2.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.abs(x1 - x0) / 2, Math.abs(y1 - y0) / 2, 0, 0, 7);
    }
    pctx2.stroke();
  }
  function floodFill(sx0, sy0, color) {
    const img = pctx2.getImageData(0, 0, PW, PH);
    const d = img.data;
    const x0 = Math.round(sx0), y0 = Math.round(sy0);
    if (x0 < 0 || y0 < 0 || x0 >= PW || y0 >= PH) return;
    const i0 = (y0 * PW + x0) * 4;
    const tr = d[i0], tg = d[i0 + 1], tb = d[i0 + 2], ta = d[i0 + 3];
    const m = /^#?(\w{2})(\w{2})(\w{2})$/.exec(color);
    if (!m) return;
    const fr = parseInt(m[1], 16), fg = parseInt(m[2], 16), fb = parseInt(m[3], 16);
    if (tr === fr && tg === fg && tb === fb && ta === 255) return;
    const stack = [[x0, y0]];
    while (stack.length) {
      const p = stack.pop(), x = p[0], y = p[1];
      if (x < 0 || y < 0 || x >= PW || y >= PH) continue;
      const i = (y * PW + x) * 4;
      if (d[i] !== tr || d[i + 1] !== tg || d[i + 2] !== tb || d[i + 3] !== ta) continue;
      d[i] = fr; d[i + 1] = fg; d[i + 2] = fb; d[i + 3] = 255;
      stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    pctx2.putImageData(img, 0, 0);
  }
  paintcv.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    const p = paintPos(e);
    if (paintTool === 'fill') { pushUndo(); floodFill(p[0], p[1], brushColor); return; }
    pushUndo();
    painting = true;
    paintStart = p;
    if (paintTool === 'brush' || paintTool === 'eraser') brushDot(p[0], p[1]);
    else paintSnap = pctx2.getImageData(0, 0, PW, PH);
  });
  paintcv.addEventListener('pointermove', function (e) {
    if (!painting) return;
    const p = paintPos(e);
    if (paintTool === 'brush' || paintTool === 'eraser') {
      // خط متصل بين النقطتين حتى لا تتقطع الفرشاة
      const last = paintStart;
      const dist = Math.hypot(p[0] - last[0], p[1] - last[1]);
      const steps = Math.max(1, Math.floor(dist / 2));
      for (let i = 1; i <= steps; i++) {
        brushDot(last[0] + (p[0] - last[0]) * i / steps, last[1] + (p[1] - last[1]) * i / steps);
      }
      paintStart = p;
    } else if (paintSnap) {
      pctx2.putImageData(paintSnap, 0, 0); // معاينة الشكل
      drawShape(paintStart[0], paintStart[1], p[0], p[1]);
    }
  });
  window.addEventListener('pointerup', function () { painting = false; paintSnap = null; });
  document.getElementById('paintundo').addEventListener('click', paintUndo);
  document.getElementById('paintclear').addEventListener('click', function () {
    pushUndo(); pctx2.clearRect(0, 0, PW, PH);
  });
  function openPaint(key, kind) {
    // key: مفتاح صورة موجودة للتحرير، أو null لجديدة — kind: sprite (زي) أو backdrop (خلفية)
    editKey = key || null;
    editKind = kind === 'backdrop' ? 'backdrop' : 'sprite';
    PW = editKind === 'backdrop' ? 384 : 280;
    PH = editKind === 'backdrop' ? 288 : 280;
    paintcv.width = PW; paintcv.height = PH;
    undoStack.length = 0;
    pctx2.clearRect(0, 0, PW, PH);
    document.getElementById('painttitle').textContent =
      editKind === 'backdrop' ? (key ? '🎨 تحرير الخلفية' : '🎨 ارسم خلفية جديدة')
                              : (key ? '🖌️ تحرير الزي' : '🖌️ ارسم زياً جديداً');
    document.getElementById('paintsave').textContent =
      key ? '💾 حفظ التعديل' : (editKind === 'backdrop' ? '💾 حفظ كخلفية' : '💾 حفظ ككائن جديد');
    if (key && images[key]) {
      const im = images[key];
      const k = Math.min(PW / im.width, PH / im.height);
      pctx2.drawImage(im, (PW - im.width * k) / 2, (PH - im.height * k) / 2, im.width * k, im.height * k);
    }
    document.getElementById('paint').style.display = 'flex';
  }
  document.getElementById('paintbtn').addEventListener('click', function () { openPaint(null); });
  document.getElementById('paintclose').addEventListener('click', function () {
    document.getElementById('paint').style.display = 'none';
  });
  let drawCount = 0;
  document.getElementById('paintsave').addEventListener('click', function () {
    const dataUrl = paintcv.toDataURL('image/png');
    const im = new Image();
    im.onload = function () {
      if (editKind === 'backdrop') {
        if (editKey) {
          images[editKey] = im;
          rt.imageData[editKey] = dataUrl;
          setStatus('تم حفظ تعديل الخلفية');
        } else {
          drawCount++;
          const key = 'img:خلفية مرسومة ' + drawCount;
          images[key] = im;
          rt.imageData[key] = dataUrl;
          if (rt.backdrops.indexOf(key) < 0) rt.backdrops.push(key);
          rt.backdrop = key;
          setStatus('تمت إضافة الخلفية الجديدة');
        }
      } else if (editKey) {
        images[editKey] = im;
        rt.imageData[editKey] = dataUrl;
        setStatus('تم حفظ تعديل الزي');
      } else {
        drawCount++;
        const key = 'img:رسمة ' + drawCount;
        images[key] = im;
        rt.imageData[key] = dataUrl;
        const s = rt.addSprite({ costumes: [key], name: 'رسمة ' + drawCount });
        selectedId = s.id;
      }
      document.getElementById('paint').style.display = 'none';
      pctx2.clearRect(0, 0, PW, PH);
      refreshSprites(); showProps(); draw(); autosave();
    };
    im.src = dataUrl;
  });

  // ===== خلفية من صورة =====
  const bgfile = document.createElement('input');
  bgfile.type = 'file'; bgfile.accept = 'image/*'; bgfile.style.display = 'none';
  document.body.appendChild(bgfile);
  document.getElementById('bgbtn').addEventListener('click', function () { bgfile.click(); });
  bgfile.addEventListener('change', function (e) {
    const f = e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = function () {
      const im = new Image();
      im.onload = function () {
        const key = 'img:' + f.name;
        images[key] = im;
        rt.imageData[key] = rd.result;
        if (rt.backdrops.indexOf(key) < 0) rt.backdrops.push(key);
        rt.backdrop = key;
        draw(); autosave();
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
    e.target.value = '';
  });

  // ===== عدادات المتغيرات والقوائم على المسرح =====
  function allVarModels() {
    try { return ws.getAllVariables(); } catch (e) { return []; }
  }
  const SPR_MON = { 'spr:x': 'س', 'spr:y': 'ص', 'spr:dir': 'الاتجاه', 'spr:size': 'الحجم' };
  function varDisplayName(id) {
    if (SPR_MON[id]) {
      const s = selectedSprite();
      return SPR_MON[id] + (s ? ' (' + s.name + ')' : '');
    }
    const m = allVarModels().find(function (v) { return v.getId() === id; });
    return m ? m.name : id;
  }
  function monRead(id) {
    if (SPR_MON[id]) {
      const s = selectedSprite();
      if (!s) return 0;
      const v = id === 'spr:x' ? s.x : id === 'spr:y' ? s.y : id === 'spr:dir' ? s.dir : s.size;
      return Math.round(v);
    }
    return rt.vars[id];
  }
  function monWrite(id, v) {
    if (SPR_MON[id]) {
      const s = selectedSprite();
      if (!s) return;
      const n = Number(v) || 0;
      if (id === 'spr:x') s.x = n; else if (id === 'spr:y') s.y = n;
      else if (id === 'spr:dir') s.dir = n; else s.size = Math.max(5, n);
      rt.changed(); draw();
      return;
    }
    rt.vars[id] = v;
  }
  function varIsList(id) {
    const m = allVarModels().find(function (v) { return v.getId() === id; });
    return m ? (m.type === 'list') : false;
  }
  const monEls = {}; // varId -> {el, last}
  function renderMonitors() {
    const box = document.getElementById('monitors');
    const r = document.getElementById('stage').getBoundingClientRect();
    const wrapR = document.getElementById('stagewrap').getBoundingClientRect();
    const ox = r.left - wrapR.left, oy = r.top - wrapR.top;
    // أزل العدادات التي لم تعد مفعّلة
    Object.keys(monEls).forEach(function (id) {
      if (!rt.monitors[id]) { monEls[id].el.remove(); delete monEls[id]; }
    });
    Object.keys(rt.monitors).forEach(function (id) {
      if (!rt.monitors[id]) return;
      // عداد يتيم: متغيره حُذف من مساحة العمل — أزل العداد تلقائياً (وإلا علق على المسرح بلا طريقة لإزالته)
      if (!SPR_MON[id] && !allVarModels().some(function (v) { return v.getId() === id; })) {
        delete rt.monitors[id];
        if (monEls[id]) { monEls[id].el.remove(); delete monEls[id]; }
        return;
      }
      let rec = monEls[id];
      if (!rec) {
        const el = document.createElement('div');
        el.className = 'mon';
        makeMonitorDraggable(el, id);
        box.appendChild(el);
        rec = monEls[id] = { el: el, last: null };
      }
      const pos = rt.monitorPos[id] || { x: 0.03, y: 0.06 + 0.12 * Object.keys(monEls).indexOf(id) };
      rec.el.style.right = 'auto'; rec.el.style.bottom = 'auto';
      rec.el.style.left = (ox + pos.x * r.width) + 'px';
      rec.el.style.top = (oy + pos.y * r.height) + 'px';
      const val = monRead(id);
      const isList = varIsList(id) || Array.isArray(val);
      const name = varDisplayName(id);
      let html;
      if (isList) {
        const arr = Array.isArray(val) ? val : [];
        html = '<div class="monlist"><div class="mt">' + esc(name) + '</div><div class="mitems">' +
          (arr.length ? arr.slice(0, 100).map(function (it, i) {
            return '<div class="mi"><span>' + (i + 1) + '</span><span class="miv" data-var="' + esc(id) + '" data-idx="' + i + '">' + esc(String(it)) + '</span></div>';
          }).join('') : '<div class="mi"><span></span><span>(فارغة)</span></div>') +
          '</div><div class="mi madd" data-var="' + esc(id) + '"><span>+</span><span>أضف عنصراً</span></div>' +
          '<div class="mfoot">الطول: ' + arr.length + '</div></div>';
      } else {
        const shown = (val === undefined || val === null) ? '0' : String(val);
        const mode = rt.monitorMode[id];
        if (mode && mode.mode === 'slider') {
          html = '<div class="monvar monslider"><b>' + esc(name) + ':</b>' +
            '<span class="mslider"><span class="mmin medit" data-var="' + esc(id) + '" data-k="min">' + esc(String(mode.min)) + '</span>' +
            '<input type="range" class="mrange" data-var="' + esc(id) + '" min="' + esc(String(mode.min)) + '" max="' + esc(String(mode.max)) + '" step="any" value="' + esc(String(Number(val) || 0)) + '">' +
            '<span class="mmax medit" data-var="' + esc(id) + '" data-k="max">' + esc(String(mode.max)) + '</span></span>' +
            '<span class="mv" data-var="' + esc(id) + '">' + esc(shown) + '</span>' +
            '<button class="mmode" data-var="' + esc(id) + '" title="عرض عادي">⇄</button></div>';
        } else {
          html = '<div class="monvar"><b>' + esc(name) + ':</b> <span class="mv" data-var="' + esc(id) + '">' + esc(shown) + '</span>' +
            '<button class="mmode" data-var="' + esc(id) + '" title="عرض كمنزلق">⇄</button></div>';
        }
      }
      if (html !== rec.last) {
        const modeNow = rt.monitorMode[id];
        const range = rec.el.querySelector('.mrange');
        if (range && modeNow && modeNow.mode === 'slider' &&
            String(range.min) === String(modeNow.min) && String(range.max) === String(modeNow.max)) {
          // حدّث القيمة دون إعادة بناء المنزلق أثناء السحب
          range.value = String(Number(val) || 0);
          const mvEl = rec.el.querySelector('.mv');
          if (mvEl) mvEl.textContent = (val === undefined || val === null) ? '0' : String(val);
        } else {
          rec.el.innerHTML = html;
        }
        rec.last = html;
      }
    });
    // تعديل قيمة المتغير بالنقر على العداد
    box.querySelectorAll('.mv').forEach(function (mv) {
      if (mv.dataset.bound) return;
      mv.dataset.bound = '1';
      mv.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const id = mv.getAttribute('data-var');
        const cur = rt.vars[id];
        const inp = document.createElement('input');
        inp.value = (cur === undefined || cur === null) ? '' : String(cur);
        inp.style.cssText = 'width:70px;border:0;border-radius:4px;padding:1px 6px;font-family:inherit;text-align:center;';
        mv.replaceWith(inp);
        inp.focus(); inp.select();
        function commit() {
          const t = inp.value;
          const n = parseFloat(t);
          monWrite(id, (t.trim() !== '' && !isNaN(n)) ? n : t);
          renderMonitors(); draw();
        }
        inp.addEventListener('blur', commit);
        inp.addEventListener('keydown', function (e2) { if (e2.key === 'Enter') commit(); });
      });
    });
    // تعديل عناصر القوائم بالنقر، وإضافة عنصر جديد بزر +
    box.querySelectorAll('.miv').forEach(function (sp) {
      if (sp.dataset.bound) return;
      sp.dataset.bound = '1';
      sp.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const id = sp.getAttribute('data-var');
        const idx = Number(sp.getAttribute('data-idx'));
        const arr = rt.listGet(id);
        const inp = document.createElement('input');
        inp.value = (arr[idx] === undefined || arr[idx] === null) ? '' : String(arr[idx]);
        inp.style.cssText = 'flex:1;border:0;border-radius:4px;padding:1px 4px;font-family:inherit;font-size:12px;';
        sp.replaceWith(inp);
        inp.focus(); inp.select();
        function commit() {
          const t = inp.value;
          const n = parseFloat(t);
          arr[idx] = (t.trim() !== '' && !isNaN(n)) ? n : t;
          rt.changed(); renderMonitors(); autosave();
        }
        inp.addEventListener('blur', commit);
        inp.addEventListener('keydown', function (e2) { if (e2.key === 'Enter') commit(); });
      });
    });
    box.querySelectorAll('.madd').forEach(function (ad) {
      if (ad.dataset.bound) return;
      ad.dataset.bound = '1';
      ad.addEventListener('click', function (ev) {
        ev.stopPropagation();
        rt.listGet(ad.getAttribute('data-var')).push('');
        rt.changed(); renderMonitors(); autosave();
      });
    });
    // تبديل وضع العداد (عادي/منزلق)
    box.querySelectorAll('.mmode').forEach(function (btn) {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const id = btn.getAttribute('data-var');
        if (rt.monitorMode[id] && rt.monitorMode[id].mode === 'slider') delete rt.monitorMode[id];
        else rt.monitorMode[id] = { mode: 'slider', min: 0, max: 100 };
        rt.changed(); renderMonitors(); autosave();
      });
    });
    // سحب المنزلق يغيّر المتغير مباشرة
    box.querySelectorAll('.mrange').forEach(function (rg) {
      if (rg.dataset.bound) return;
      rg.dataset.bound = '1';
      rg.addEventListener('input', function () {
        const id = rg.getAttribute('data-var');
        monWrite(id, Number(rg.value));
        const mvEl = rg.closest('.monvar') ? rg.closest('.monvar').querySelector('.mv') : null;
        if (mvEl) mvEl.textContent = rg.value;
        rt.changed(); draw();
      });
    });
    // تعديل طرفي المنزلق بالنقر عليهما
    box.querySelectorAll('.medit').forEach(function (sp) {
      if (sp.dataset.bound) return;
      sp.dataset.bound = '1';
      sp.addEventListener('click', function (ev) {
        ev.stopPropagation();
        const id = sp.getAttribute('data-var');
        const k = sp.getAttribute('data-k');
        const mode = rt.monitorMode[id]; if (!mode) return;
        const inp = document.createElement('input');
        inp.value = String(mode[k]);
        inp.style.cssText = 'width:44px;border:0;border-radius:4px;padding:1px 4px;font-family:inherit;text-align:center;';
        sp.replaceWith(inp);
        inp.focus(); inp.select();
        function commit() {
          const n = parseFloat(inp.value);
          if (!isNaN(n)) mode[k] = n;
          if (mode.max < mode.min) { const t = mode.min; mode.min = mode.max; mode.max = t; }
          rt.changed(); renderMonitors(); autosave();
        }
        inp.addEventListener('blur', commit);
        inp.addEventListener('keydown', function (e2) { if (e2.key === 'Enter') commit(); });
      });
    });
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function makeMonitorDraggable(el, id) {
    el.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('.mv,.mslider,.mmode,.medit')) return; // النقر على عناصر التحكم
      e.preventDefault();
      const r = document.getElementById('stage').getBoundingClientRect();
      const wrapR = document.getElementById('stagewrap').getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const p0 = rt.monitorPos[id] || { x: 0.03, y: 0.05 };
      function move(ev) {
        const nx = p0.x + (ev.clientX - startX) / r.width;
        const ny = p0.y + (ev.clientY - startY) / r.height;
        rt.monitorPos[id] = { x: Math.max(0, Math.min(0.9, nx)), y: Math.max(0, Math.min(0.92, ny)) };
        renderMonitors();
      }
      function up() {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        autosave();
      }
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  }
  // لوحة اختيار العدادات
  function renderMonPanel() {
    const panel = document.getElementById('monpanel');
    panel.querySelectorAll('.mrow,.empty').forEach(function (n) { n.remove(); });
    const vars = allVarModels();
    if (!vars.length) {
      const d = document.createElement('div');
      d.className = 'empty';
      d.textContent = 'لا متغيرات بعد — أنشئ واحداً من فئة «المتغيرات» أو «القوائم».';
      panel.appendChild(d);
    }
    vars.forEach(function (v) {
      const id = v.getId();
      const row = document.createElement('label');
      row.className = 'mrow';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!rt.monitors[id];
      cb.addEventListener('change', function () {
        rt.monitors[id] = cb.checked;
        if (cb.checked && !rt.monitorPos[id]) {
          const n = Object.keys(rt.monitorPos).length;
          rt.monitorPos[id] = { x: 0.03, y: 0.06 + 0.12 * (n % 6) };
        }
        renderMonitors(); autosave();
      });
      const sp = document.createElement('span');
      sp.textContent = v.name + (v.type === 'list' ? ' (قائمة)' : '');
      row.appendChild(cb); row.appendChild(sp);
      if (v.type === 'list') {
        const del = document.createElement('button');
        del.className = 'mdel';
        del.textContent = '🗑️';
        del.title = 'احذف القائمة نهائياً';
        del.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          if (!window.confirm('احذف القائمة «' + v.name + '» نهائياً؟')) return;
          delete rt.vars[id]; delete rt.monitors[id]; delete rt.monitorMode[id]; delete rt.monitorPos[id];
          ws.deleteVariableById(id);
          renderMonitors(); renderMonPanel(); autosave();
          setStatus('حُذفت القائمة');
        });
        row.appendChild(del);
      }
      panel.appendChild(row);
    });
    // عدادات الكائن المحدد (س/ص/الاتجاه/الحجم) — مثل مراقبات سكراتش
    const sel = selectedSprite();
    if (sel) {
      const h = document.createElement('div');
      h.className = 'mrow';
      const hb = document.createElement('b');
      hb.textContent = 'الكائن: ' + sel.name;
      h.appendChild(hb);
      panel.appendChild(h);
      [['spr:x', 'س (أفقي)'], ['spr:y', 'ص (عمودي)'], ['spr:dir', 'الاتجاه'], ['spr:size', 'الحجم ٪']].forEach(function (pair) {
        const row2 = document.createElement('label');
        row2.className = 'mrow';
        const cb2 = document.createElement('input');
        cb2.type = 'checkbox';
        cb2.checked = !!rt.monitors[pair[0]];
        cb2.addEventListener('change', function () {
          rt.monitors[pair[0]] = cb2.checked;
          if (cb2.checked && !rt.monitorPos[pair[0]]) {
            const n = Object.keys(rt.monitorPos).length;
            rt.monitorPos[pair[0]] = { x: 0.03, y: 0.06 + 0.12 * (n % 6) };
          }
          renderMonitors(); autosave();
        });
        const sp2 = document.createElement('span');
        sp2.textContent = pair[1];
        row2.appendChild(cb2); row2.appendChild(sp2);
        panel.appendChild(row2);
      });
    }
  }
  document.getElementById('monbtn').addEventListener('click', function () {
    const panel = document.getElementById('monpanel');
    renderMonPanel();
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
  });

  // ===== قائمة الأمثلة =====
  (function examplesMenu() {
    const menu = document.getElementById('examples');
    (window.LabbanatExamples || []).forEach(function (ex) {
      const b = document.createElement('button');
      b.className = 'ex';
      b.innerHTML = esc(ex.title) + '<small>' + esc(ex.desc) + '</small>';
      b.addEventListener('click', function () {
        if (!confirm('فتح مثال «' + ex.title + '»؟ سيحل محل المشروع الحالي.')) return;
        try {
          loadProject({ ws: JSON.parse(JSON.stringify(ex.ws)), rt: JSON.parse(JSON.stringify(ex.rt)) });
          menu.style.display = 'none';
          setStatus('فُتح المثال: ' + ex.title);
        } catch (err) { setStatus('تعذر فتح المثال', false); }
      });
      menu.appendChild(b);
    });
    document.getElementById('examplesbtn').addEventListener('click', function () {
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    });
  })();

  // ===== أزرار المسرح والأدوات =====
  document.getElementById('stageflag').addEventListener('click', run);
  document.getElementById('stagestop').addEventListener('click', function () { rt.stopAll(); setStatus('متوقف'); });
  document.getElementById('gridbtn').addEventListener('click', function () {
    showGrid = !showGrid;
    this.style.background = showGrid ? '#fbbf24' : '';
    draw();
  });
  document.getElementById('shotbtn').addEventListener('click', function () {
    canvas.toBlob(function (blob) {
      if (!blob) { setStatus('تعذر حفظ الصورة', false); return; }
      const aEl = document.createElement('a');
      aEl.href = URL.createObjectURL(blob);
      aEl.download = 'مسرح-لبنات.png';
      aEl.click();
      setTimeout(function () { URL.revokeObjectURL(aEl.href); }, 4000);
      setStatus('📷 حُفظت صورة المسرح');
    }, 'image/png');
  });
  document.getElementById('fsbtn').addEventListener('click', function () {
    const wrap = document.getElementById('stagewrap');
    if (document.fullscreenElement) document.exitFullscreen();
    else if (wrap.requestFullscreen) wrap.requestFullscreen();
  });
  document.addEventListener('fullscreenchange', function () { draw(); renderMonitors(); });
  document.getElementById('cleanupbtn').addEventListener('click', function () {
    ws.cleanUp();
    document.getElementById('about').style.display = 'none';
    setStatus('🧹 رُتّبت اللبنات');
  });
  document.getElementById('aboutbtn').addEventListener('click', function () {
    document.getElementById('about').style.display = 'flex';
  });

  // ===== تسجيل الأصوات بالميكروفون =====
  let mediaRec = null, recChunks = [], recStart = 0;
  const recbtn = document.getElementById('recbtn');
  function refreshRecList() {
    const box = document.getElementById('reclist');
    box.innerHTML = '';
    const names = Object.keys(rt.soundsData);
    if (!names.length) {
      box.innerHTML = '<div class="mrow"><span>لا تسجيلات بعد. الأصوات الجاهزة تجدها في فئة الصوت.</span></div>';
      return;
    }
    names.forEach(function (name) {
      const row = document.createElement('div');
      row.className = 'mrow';
      const lbl = document.createElement('span');
      lbl.textContent = '🎧 ' + name + ' (' + (rt.soundsData[name].dur || 0).toFixed(1) + ' ث)';
      const play = document.createElement('button');
      play.textContent = '▶ تشغيل';
      play.addEventListener('click', function () { audio.playSound('rec:' + name); });
      const del = document.createElement('button');
      del.textContent = '🗑 حذف';
      del.addEventListener('click', function () {
        if (!confirm('احذف ' + name + '؟')) return;
        delete rt.soundsData[name];
        audio.removeRecording(name);
        refreshRecList(); autosave();
      });
      row.appendChild(lbl); row.appendChild(play); row.appendChild(del);
      box.appendChild(row);
    });
  }
  function nextRecName() {
    let i = 1;
    while (rt.soundsData['تسجيل ' + i]) i++;
    return 'تسجيل ' + i;
  }
  recbtn.addEventListener('click', function () {
    if (mediaRec && mediaRec.state === 'recording') { try { mediaRec.stop(); } catch (e) {} return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setStatus('الميكروفون غير متاح في هذا المتصفح', false);
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      recChunks = [];
      try { mediaRec = new MediaRecorder(stream); }
      catch (e) { stream.getTracks().forEach(function (t) { t.stop(); }); setStatus('تعذر بدء التسجيل', false); return; }
      mediaRec.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data); };
      mediaRec.onstop = function () {
        stream.getTracks().forEach(function (t) { t.stop(); });
        recbtn.textContent = '🎙️ سجّل صوتاً جديداً';
        recbtn.classList.remove('on');
        const dur = Math.max(0.1, (Date.now() - recStart) / 1000);
        const blob = new Blob(recChunks, { type: mediaRec.mimeType || 'audio/webm' });
        const rd = new FileReader();
        rd.onload = function () {
          const name = nextRecName();
          rt.soundsData[name] = { data: rd.result, dur: dur };
          audio.addRecording(name, rd.result, dur, function (ok) {
            if (!ok) setStatus('حُفظ التسجيل لكن تعذر فكّه للمعاينة الآن', false);
          });
          refreshRecList(); autosave();
          setStatus('تم حفظ ' + name + ' — تجده في لبنات الصوت');
        };
        rd.readAsDataURL(blob);
      };
      recStart = Date.now();
      try { mediaRec.start(); }
      catch (e) { stream.getTracks().forEach(function (t) { t.stop(); }); setStatus('تعذر بدء التسجيل', false); return; }
      recbtn.textContent = '⏹ أوقف التسجيل';
      recbtn.classList.add('on');
      setStatus('جارٍ التسجيل... انقر الزر نفسه للإيقاف');
    }).catch(function () {
      setStatus('رُفض إذن الميكروفون — لا يمكن التسجيل دونه', false);
    });
  });
  document.getElementById('sndbtn').addEventListener('click', function () {
    refreshRecList();
    const panel = document.getElementById('sndpanel');
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
  });

  // ===== الجولة التعليمية =====
  const TOUR = [
    { sel: '.blocklyToolbox', t: 'هنا تجد كل اللبنات مرتبة في فئات ملونة. انقر أي فئة لتفتحها وترى لبناتها.' },
    { sel: '#blocklyDiv', t: 'ساحة العمل: اسحب اللبنات إلى هنا وركّبها فوق بعضها مثل قطع الليغو لتبني برنامجك.' },
    { sel: '#stagewrap', t: 'المسرح: هنا تتحرك الكائنات وتظهر نتيجة برنامجك. يمكنك سحب الكائن بإصبعك أو بالفأرة.' },
    { sel: '#sprites', t: 'قائمة الكائنات: أضف كائنات جديدة بالزر +، أو ارسم زياً خاصاً بك بزر «ارسم زياً».' },
    { sel: '#run', t: 'زر التشغيل يبدأ برنامجك (مثل العلم الأخضر)، وزر الإيقاف يوقف كل شيء.' },
    { sel: '#examplesbtn', t: 'أمثلة جاهزة للتعلم: رسم بالقلم، فراشات بالنسخ، ولعبة كاملة بكرة ومضرب.' },
    { sel: '#monbtn', t: 'العدادات: أظهر قيم المتغيرات والقوائم على المسرح وحرّكها حيث تريد.' },
    { sel: '#sndbtn', t: 'الأصوات: سجّل صوتك بالميكروفون واستعمله في لبنات الصوت، أو استعمل الأصوات الجاهزة.' },
    { sel: '#padbtn', t: 'على الهاتف أو اللوحي: زر 🎮 يُظهر أزرار لمس على المسرح تعمل مثل أسهم لوحة المفاتيح.' }
  ];
  let tourStep = -1;
  function tourShow(i) {
    const t = document.getElementById('tour');
    const box = document.getElementById('tourbox');
    if (i < 0 || i >= TOUR.length) { t.style.display = 'none'; tourStep = -1; return; }
    tourStep = i;
    t.style.display = 'block';
    document.getElementById('tourtext').textContent = (i + 1) + ' / ' + TOUR.length + ' — ' + TOUR[i].t;
    const el = document.querySelector(TOUR[i].sel);
    const r = el ? el.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    let x = Math.max(8, Math.min(innerWidth - 316, r.left + r.width / 2 - 150));
    let y = r.top + r.height + 10;
    if (y + 120 > innerHeight) y = Math.max(8, r.top - 130);
    box.style.left = x + 'px';
    box.style.top = y + 'px';
    document.getElementById('tournext').textContent = i === TOUR.length - 1 ? 'إنهاء ✔' : 'التالي ←';
  }
  document.getElementById('tourbtn').addEventListener('click', function () {
    document.getElementById('about').style.display = 'none';
    tourShow(0);
  });
  document.getElementById('tournext').addEventListener('click', function () { tourShow(tourStep + 1); });
  document.getElementById('tourskip').addEventListener('click', function () { tourShow(-1); });
  document.getElementById('tour').addEventListener('click', function (e) {
    if (e.target === document.getElementById('tour')) tourShow(-1);
  });
  document.getElementById('aboutclose').addEventListener('click', function () {
    document.getElementById('about').style.display = 'none';
  });
  document.getElementById('undobtn').addEventListener('click', function () { ws.undo(false); });
  document.getElementById('redobtn').addEventListener('click', function () { ws.undo(true); });
  // إغلاق القوائم المنسدلة عند النقر خارجها
  document.addEventListener('click', function (e) {
    [['examples', 'examplesbtn'], ['monpanel', 'monbtn'], ['sndpanel', 'sndbtn'], ['projpanel', 'projbtn']].forEach(function (pair) {
      const m = document.getElementById(pair[0]);
      if (m.style.display === 'block' && !m.contains(e.target) && e.target.id !== pair[1]) m.style.display = 'none';
    });
  });

  // 🎙️ مستشعر شدة الصوت: يبدأ الميكروفون عند أول استعمال فقط (خصوصية وبطارية)
  let micAnalyser = null, micData = null, micLevel = 0, micStarting = false;
  function ensureMicLoudness() {
    if (micAnalyser || micStarting) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
    micStarting = true;
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        const mctx = new Ctx();
        const src = mctx.createMediaStreamSource(stream);
        micAnalyser = mctx.createAnalyser();
        micAnalyser.fftSize = 512;
        micData = new Uint8Array(micAnalyser.fftSize);
        src.connect(micAnalyser);
        (function poll() {
          if (!micAnalyser) return;
          micAnalyser.getByteTimeDomainData(micData);
          let sum = 0;
          for (let i = 0; i < micData.length; i++) { const d = (micData[i] - 128) / 128; sum += d * d; }
          micLevel = Math.min(100, Math.round(Math.sqrt(sum / micData.length) * 200));
          requestAnimationFrame(poll);
        })();
      } catch (e) { micStarting = false; }
    }).catch(function () { micStarting = false; });
  }
  rt.loudnessFn = function () { ensureMicLoudness(); return micLevel; };
  // عداد شدة الصوت المرئي على المسرح — يُظهر القيمة الحية كل 150ms
  setInterval(function () {
    const meter = document.getElementById('loudmeter');
    if (!meter || meter.style.display === 'none') return;
    const lv = rt.loudness();
    document.getElementById('lfill').style.width = lv + '%';
    document.getElementById('lfill').style.background = 'hsl(' + Math.max(0, 120 - lv * 1.2) + ' 80% 45%)';
    document.getElementById('lnum').textContent = lv;
  }, 150);

  // استعادة آخر عمل (أو المشروع المضمّن في وضع اللاعب)
  (function restore() {
    if (window.__EMBEDDED_PROJECT__ && window.__EMBEDDED_PROJECT__.ws) {
      document.body.classList.add('player');
      try { loadProject(window.__EMBEDDED_PROJECT__); } catch (e) { console.error(e); }
      refreshSprites(); draw();
      setStatus('صُنعت بلبنات 🧱');
      setTimeout(function () { run(); }, 500);
      return;
    }
    let data = null;
    try { data = JSON.parse(localStorage.getItem('labbanat') || 'null'); } catch (e) {}
    if (!data || !data.ws) {
      // جرّب النسخة الاحتياطية عند تلف الرئيسية
      try { data = JSON.parse(localStorage.getItem('labbanat.bak') || 'null'); } catch (e) {}
    }
    if (data && data.ws) {
      try { loadProject(data); draw(); return; } catch (e) { /* أكمل بالمشروع الترحيبي */ }
    }
    {
      rt.addSprite({ name: 'روبوت 1', costumes: ['robot'] });
      // مشروع ترحيبي بسيط: قل مرحباً، ارسم مربعاً، ثم قل انتهيت
      const num = function (n) { return { shadow: { type: 'math_number', fields: { NUM: n } } }; };
      const txt = function (t) { return { shadow: { type: 'text', fields: { TEXT: t } } }; };
      const welcome = { blocks: { languageVersion: 0, blocks: [{
        type: 'lb_flag', x: 40, y: 40,
        inputs: { DO: { block:
          { type: 'lb_say', inputs: { TEXT: txt('مرحباً! أنا لبنات 👋') }, next: { block:
            { type: 'lb_repeat', inputs: { TIMES: num(4), DO: { block:
              { type: 'lb_move', inputs: { STEPS: num(60) }, next: { block:
                { type: 'lb_turn_r', inputs: { DEG: num(90) } }
              } }
            } }, next: { block:
              { type: 'lb_say_secs', inputs: { TEXT: txt('رسمتُ مربعاً!'), SECS: num(2) } }
            }
          } }
        } }
      } }] } };
      Blockly.serialization.workspaces.load(welcome, ws);
      refreshSprites();
    }
    draw();
  })();
})();
