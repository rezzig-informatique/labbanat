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
    let ac = null;
    function ensure() { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); return ac; }
    return {
      playTone: function (freq, secs, inst) {
        try {
          const a = ensure(), o = a.createOscillator(), g = a.createGain();
          o.type = inst || 'sine'; o.frequency.value = freq;
          g.gain.setValueAtTime(0.18, a.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + secs);
          o.connect(g); g.connect(a.destination);
          o.start(); o.stop(a.currentTime + secs);
        } catch (e) {}
      },
      playDrum: function (kind, secs) {
        try {
          const a = ensure(), o = a.createOscillator(), g = a.createGain();
          o.type = kind === 'boom' ? 'sine' : 'square';
          o.frequency.setValueAtTime(kind === 'boom' ? 120 : (kind === 'bell' ? 880 : 300), a.currentTime);
          o.frequency.exponentialRampToValueAtTime(kind === 'bell' ? 440 : 50, a.currentTime + secs);
          g.gain.setValueAtTime(0.25, a.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + secs);
          o.connect(g); g.connect(a.destination);
          o.start(); o.stop(a.currentTime + secs);
        } catch (e) {}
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

  const input = { mouseX: 0, mouseY: 0, keys: new Set() };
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
    }
  };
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
    if (costume.indexOf('img:') === 0 && images[costume] && images[costume].complete) {
      const im = images[costume], k = (s * 2) / Math.max(im.width, im.height);
      c.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
    } else {
      (COSTUME_PAINTERS[costume] || COSTUME_PAINTERS.robot)(c, s);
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

  function draw() {
    if (rt.backdrop.indexOf('img:') === 0 && images[rt.backdrop] && images[rt.backdrop].complete) {
      const im = images[rt.backdrop];
      const k = Math.max(W / im.width, H / im.height);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
    } else {
      (BACKDROP_PAINTERS[rt.backdrop] || BACKDROP_PAINTERS.white)(ctx);
    }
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
  }

  // ===== مدخلات المسرح =====
  canvas.addEventListener('mousemove', function (e) {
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
  canvas.addEventListener('mousedown', function (e) {
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (W / r.width) - W / 2;
    const my = H / 2 - (e.clientY - r.top) * (H / r.height);
    for (let i = rt.sprites.length - 1; i >= 0; i--) {
      const s = rt.sprites[i];
      if (s.visible && Math.hypot(mx - s.x, my - s.y) <= s.radius() + 6) { dragSprite = s; dragMoved = false; break; }
    }
  });
  window.addEventListener('mouseup', function () { setTimeout(function () { dragSprite = null; }, 0); });
  canvas.addEventListener('click', function (e) {
    if (dragMoved) { dragMoved = false; return; }
    const r = canvas.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (W / r.width) - W / 2;
    const my = H / 2 - (e.clientY - r.top) * (H / r.height);
    for (let i = rt.sprites.length - 1; i >= 0; i--) {
      const s = rt.sprites[i];
      if (s.visible && Math.hypot(mx - s.x, my - s.y) <= s.radius() + 6) { rt.clickSprite(s.id); return; }
    }
  });
  window.addEventListener('keydown', function (e) {
    input.keys.add(e.key === ' ' ? 'Space' : e.key);
    rt.emitKey(e.key === ' ' ? 'Space' : e.key);
  });
  window.addEventListener('keyup', function (e) { input.keys.delete(e.key === ' ' ? 'Space' : e.key); });

  // ===== Blockly =====
  LabbanatBlocks.defineBlocks(Blockly, rt);
  const SPRITES_PNG = 'data:image/png;base64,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';
  const ws = Blockly.inject('blocklyDiv', {
    toolbox: LabbanatBlocks.TOOLBOX,
    rtl: true,
    zoom: { controls: true, wheel: true, startScale: 0.85 },
    trashcan: true,
    grid: { spacing: 20, length: 3, colour: '#e2e8f0', snap: false },
    renderer: 'zelos',
    media: SPRITES_PNG + '#', // حيلة: الرمز # يجعل اللاحق fragment فيُقرأ base64 ويتجاهل اسم الملف
  });



  // ===== تشغيل =====
  const jg = Blockly.JavaScript || (window.javascript && window.javascript.javascriptGenerator);
  const AsyncFn = Object.getPrototypeOf(async function () {}).constructor;
  let statusEl = document.getElementById('status');
  function setStatus(t, ok) {
    statusEl.textContent = t;
    statusEl.style.color = ok === false ? '#dc2626' : '#475569';
  }
  const HATS = ['lb_flag', 'lb_key', 'lb_click', 'lb_recv', 'lb_backdrop_event', 'lb_clone_start'];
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
  const COSTUME_NAMES = { robot: 'روبوت', rocket: 'صاروخ', star: 'نجمة', butterfly: 'فراشة', ball: 'كرة', car: 'سيارة', fish: 'سمكة', arrow: 'سهم' };
  function refreshSprites() {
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
        rt.removeSprite(s.id); refreshSprites(); draw();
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
    Object.keys(COSTUME_NAMES).forEach(function (id) {
      const b = document.createElement('button');
      const cv = document.createElement('canvas'); cv.width = 52; cv.height = 52;
      drawCostume(cv.getContext('2d'), id, 26, 26, 90, 100, 'none');
      const sp = document.createElement('span'); sp.textContent = COSTUME_NAMES[id];
      b.appendChild(cv); b.appendChild(sp);
      b.addEventListener('click', function () {
        rt.addSprite({ costumes: [id], name: COSTUME_NAMES[id] + ' ' + (rt.sprites.length + 1) });
        menu.style.display = 'none'; refreshSprites(); draw();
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
        rt.addSprite({ costumes: [key], name: f.name.replace(/\.\w+$/, '') });
        document.getElementById('costumes').style.display = 'none';
        refreshSprites(); draw();
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
    e.target.value = '';
  });
  document.addEventListener('click', function (e) {
    const menu = document.getElementById('costumes');
    if (menu.style.display === 'grid' && !menu.contains(e.target) && e.target.id !== 'addspr' && !document.getElementById('addspr').contains(e.target)) menu.style.display = 'none';
  });

  // ===== حفظ / فتح =====
  function autosave() {
    try {
      localStorage.setItem('labbanat', JSON.stringify({
        ws: Blockly.serialization.workspaces.save(ws), rt: rt.serialize()
      }));
    } catch (e) {}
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
    if (data.rt) rt.loadState(data.rt);
    if (data.ws) Blockly.serialization.workspaces.load(data.ws, ws);
    refreshSprites(); draw();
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
  }
  function bindProp(id, fn) {
    document.getElementById(id).addEventListener('change', function (e) {
      const s = selectedSprite();
      if (!s) return;
      fn(s, e.target);
      draw(); refreshSprites();
    });
  }
  bindProp('pname', function (s, el) { s.name = el.value || s.name; });
  bindProp('px', function (s, el) { s.x = parseFloat(el.value) || 0; });
  bindProp('py', function (s, el) { s.y = parseFloat(el.value) || 0; });
  bindProp('pdir', function (s, el) { s.dir = RT.normDir(parseFloat(el.value) || 0); });
  bindProp('psize', function (s, el) { s.size = Math.max(5, parseFloat(el.value) || 100); });
  bindProp('pvis', function (s, el) { s.visible = el.checked; });
  document.getElementById('pdup').addEventListener('click', function () {
    const s = selectedSprite();
    if (!s) return;
    const c = rt.addSprite({ name: s.name + ' نسخة', x: s.x + 30, y: s.y - 30, dir: s.dir, size: s.size, costumes: s.costumes.slice() });
    c.costumeIndex = s.costumeIndex;
    selectedId = c.id;
    refreshSprites(); showProps(); draw();
  });

  // ===== محرر الرسم (ارسم زياً) =====
  const paintcv = document.getElementById('paintcv');
  const pctx2 = paintcv.getContext('2d');
  let brushColor = '#0f172a', erasing = false, painting = false;
  const PALETTE = ['#0f172a', '#ffffff', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#92400e'];
  const pal = document.getElementById('pal');
  PALETTE.forEach(function (col, i) {
    const d = document.createElement('div');
    d.className = 'sw' + (i === 0 ? ' sel' : '');
    d.style.background = col;
    d.addEventListener('click', function () {
      brushColor = col; erasing = false;
      pal.querySelectorAll('.sw').forEach(function (n) { n.classList.remove('sel'); });
      d.classList.add('sel');
    });
    pal.appendChild(d);
  });
  function paintDot(e) {
    const r = paintcv.getBoundingClientRect();
    const x = (e.clientX - r.left) * (280 / r.width);
    const y = (e.clientY - r.top) * (280 / r.height);
    pctx2.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
    pctx2.fillStyle = brushColor;
    pctx2.beginPath();
    pctx2.arc(x, y, document.getElementById('brush').value / 2, 0, 7);
    pctx2.fill();
  }
  paintcv.addEventListener('pointerdown', function (e) { painting = true; paintDot(e); });
  paintcv.addEventListener('pointermove', function (e) { if (painting) paintDot(e); });
  window.addEventListener('pointerup', function () { painting = false; });
  document.getElementById('eraser').addEventListener('click', function () {
    erasing = !erasing;
    document.getElementById('eraser').style.background = erasing ? '#fca5a5' : '';
  });
  document.getElementById('paintclear').addEventListener('click', function () { pctx2.clearRect(0, 0, 280, 280); });
  document.getElementById('paintbtn').addEventListener('click', function () {
    document.getElementById('paint').style.display = 'flex';
  });
  document.getElementById('paintclose').addEventListener('click', function () {
    document.getElementById('paint').style.display = 'none';
  });
  let drawCount = 0;
  document.getElementById('paintsave').addEventListener('click', function () {
    drawCount++;
    const key = 'img:رسمة ' + drawCount;
    const im = new Image();
    im.onload = function () {
      images[key] = im;
      const s = rt.addSprite({ costumes: [key], name: 'رسمة ' + drawCount });
      selectedId = s.id;
      document.getElementById('paint').style.display = 'none';
      pctx2.clearRect(0, 0, 280, 280);
      refreshSprites(); showProps(); draw();
    };
    im.src = paintcv.toDataURL('image/png');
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
        if (rt.backdrops.indexOf(key) < 0) rt.backdrops.push(key);
        rt.backdrop = key;
        draw();
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
    e.target.value = '';
  });

  // استعادة آخر عمل
  (function restore() {
    let data = null;
    try { data = JSON.parse(localStorage.getItem('labbanat') || 'null'); } catch (e) {}
    if (data && data.ws) loadProject(data);
    else {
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
