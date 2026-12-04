/*
 * لبنات (Labbanat) — مشاريع أمثلة جاهزة للتعلم
 * كود خاص: فاتح رزيق — رزيق للإعلام الآلي (Rezzig Informatique) — الترخيص: MIT
 * كل مثال مشروع كامل (لبنات + حالة المسرح) يُفتح من قائمة «أمثلة».
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LabbanatExamples = factory();
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  function num(n) { return { shadow: { type: 'math_number', fields: { NUM: n } } }; }
  function txt(t) { return { shadow: { type: 'text', fields: { TEXT: t } } }; }
  function blk(type, fields, inputs) {
    const b = { type: type };
    if (fields) b.fields = fields;
    if (inputs) b.inputs = inputs;
    return b;
  }
  function seq() {
    // يربط اللبنات بالتسلسل ويرجع الأولى
    const blocks = Array.prototype.slice.call(arguments);
    for (let i = blocks.length - 2; i >= 0; i--) blocks[i].next = { block: blocks[i + 1] };
    return blocks[0];
  }
  function wrapDO(b, inner) { b.inputs = b.inputs || {}; b.inputs.DO = { block: inner }; return b; }
  function ws() { return { blocks: { languageVersion: 0, blocks: Array.prototype.slice.call(arguments) } }; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  // ===== مثال 1: أول مربع (قلم + تكرار) =====
  const square = {
    title: '🟦 أول مربع',
    desc: 'القلم والتكرار: ارسم مربعاً بأربع لبنات فقط',
    rt: { backdrop: 'grid', sprites: [{ name: 'روبوت 1', costumes: ['robot'] }] },
    ws: ws(
      wrapDO(blk('lb_flag', null, null),
        seq(
          blk('lb_pen_down'),
          wrapDO(blk('lb_repeat', null, { TIMES: num(4) }),
            seq(
              blk('lb_move', null, { STEPS: num(70) }),
              blk('lb_turn_r', null, { DEG: num(90) })
            )),
          blk('lb_pen_up'),
          blk('lb_say_secs', null, { TEXT: txt('رسمتُ مربعاً! 🟦'), SECS: num(2) })
        ))
    )
  };
  square.ws.blocks.blocks[0].x = 40; square.ws.blocks.blocks[0].y = 40;

  // ===== مثال 2: فراشات ملونة (نسخ + مؤثرات) =====
  const butterflies = {
    title: '🦋 فراشات ملونة',
    desc: 'النسخ والمؤثرات: ست نسخ، كل واحدة بلون وموضع عشوائي',
    rt: { backdrop: 'grass', sprites: [{ name: 'فراشة 1', costumes: ['butterfly'] }] },
    ws: ws(
      wrapDO(blk('lb_flag'),
        seq(
          wrapDO(blk('lb_repeat', null, { TIMES: num(6) }),
            blk('lb_clone', { TARGET: 'myself' })),
          blk('lb_hide')
        )),
      wrapDO(blk('lb_clone_start'),
        seq(
          blk('lb_goto_target', { TARGET: 'random' }),
          blk('lb_effect_set', { FX: 'color' }, { V: { block: blk('math_random_int', null, { FROM: num(30), TO: num(360) }) } }),
          blk('lb_say', null, { TEXT: txt('أنا نسخة!') })
        ))
    )
  };
  butterflies.ws.blocks.blocks[0].x = 40; butterflies.ws.blocks.blocks[0].y = 40;
  butterflies.ws.blocks.blocks[1].x = 430; butterflies.ws.blocks.blocks[1].y = 40;

  // ===== مثال 3: أمسك الكرة (لعبة بالفأرة) =====
  const resetBall = seq(
    blk('lb_goto_target', { TARGET: 'random' }),
    blk('lb_set_y', null, { Y: num(170) })
  );
  const paddle = wrapDO(blk('lb_flag'),
    wrapDO(blk('lb_forever'),
      blk('lb_set_x', null, { X: { block: blk('lb_mouse_x') } })));
  const ball = wrapDO(blk('lb_flag'),
    wrapDO(blk('lb_forever'),
      seq(
        blk('lb_change_y', null, { DY: num(-6) }),
        wrapDO(blk('lb_if', null, { COND: { block: blk('lb_touching', { TARGET: 'المضرب' }) } }),
          seq(
            blk('lb_sound_play', { SND: 'coin' }),
            blk('lb_say_secs', null, { TEXT: txt('أحسنت! 🎉'), SECS: num(0.6) }),
            clone(resetBall)
          )),
        wrapDO(blk('lb_if', null, { COND: { block: blk('logic_compare', { OP: 'LT' }, { A: { block: blk('lb_y') }, B: num(-165) }) } }),
          clone(resetBall))
      )));
  const catchGame = {
    title: '🏓 أمسك الكرة',
    desc: 'لعبة كاملة بصوت: حرك المضرب بالفأرة وأمسك الكرة قبل أن تقع',
    rt: {
      backdrop: 'sky',
      sprites: [
        { name: 'المضرب', costumes: ['car'], y: -150, size: 70 },
        { name: 'الكرة', costumes: ['ball'], y: 170, size: 60 }
      ]
    },
    ws: ws(paddle, ball)
  };
  catchGame.ws.blocks.blocks[0].x = 40; catchGame.ws.blocks.blocks[0].y = 40;
  catchGame.ws.blocks.blocks[1].x = 460; catchGame.ws.blocks.blocks[1].y = 40;

  // ===== مثال 4: ألعاب نارية (نسخ + قلم حر الألوان + صوت) =====
  function rnd(a, b) { return { shadow: { type: 'math_random_int', inputs: { FROM: num(a), TO: num(b) } } }; }
  const fireworks = {
    title: '🎆 ألعاب نارية',
    desc: 'النسخ والقلم والصوت: ألعاب نارية بألوان عشوائية (لبنة «درجة اللون» الجديدة)',
    rt: { backdrop: 'night', sprites: [{ name: 'قذيفة 1', costumes: ['ball'], visible: false }] },
    ws: ws(
      wrapDO(blk('lb_flag'),
        seq(
          blk('lb_set_backdrop', { BACKDROP: 'night' }),
          blk('lb_hide'),
          wrapDO(blk('lb_forever'),
            seq(
              blk('lb_set_x', null, { X: rnd(-200, 200) }),
              blk('lb_set_y', null, { Y: num(-170) }),
              blk('lb_clone', { TARGET: 'myself' }),
              blk('lb_wait', null, { SECS: { shadow: { type: 'math_number', fields: { NUM: 0.6 } } } })
            ))
        )),
      wrapDO(blk('lb_clone_start'),
        seq(
          blk('lb_pen_hue', null, { H: rnd(0, 360) }),
          blk('lb_glide', null, { SECS: { shadow: { type: 'math_number', fields: { NUM: 0.7 } } }, X: rnd(-180, 180), Y: rnd(60, 160) }),
          blk('lb_sound_play', { SND: 'boom' }),
          blk('lb_pen_size', null, { SIZE: num(3) }),
          blk('lb_pen_down'),
          wrapDO(blk('lb_repeat', null, { TIMES: num(12) }),
            seq(
              blk('lb_move', null, { STEPS: num(30) }),
              blk('lb_move', null, { STEPS: num(-30) }),
              blk('lb_turn_r', null, { DEG: num(30) })
            )),
          blk('lb_pen_up'),
          blk('lb_delete_clone')
        ))
    )
  };
  fireworks.ws.blocks.blocks[0].x = 40; fireworks.ws.blocks.blocks[0].y = 40;
  fireworks.ws.blocks.blocks[1].x = 520; fireworks.ws.blocks.blocks[1].y = 40;

  // ===== مثال 5: نزهة ستيك مان (أسهم + تحريك بالأزياء) =====
  function keyIf(key, inner) {
    return wrapDO(blk('lb_if', null, { COND: { shadow: { type: 'lb_key_pressed', fields: { KEY: key } } } }), inner);
  }
  const stickWalk = {
    title: '🚶 نزهة ستيك مان',
    desc: 'حرّك ستيك مان بالأسهم (أو بأزرار اللمس 🎮) وشاهده يمشي — تبديل الأزياء ينعش الحركة',
    rt: { backdrop: 'grass', sprites: [{ name: 'ستيك مان 1', costumes: ['stickman1', 'stickman2', 'stickman3'] }] },
    ws: ws(
      wrapDO(blk('lb_flag'),
        wrapDO(blk('lb_forever'),
          seq(
            keyIf('ArrowRight', seq(
              blk('lb_point', null, { DEG: num(90) }),
              blk('lb_move', null, { STEPS: num(8) }),
              blk('lb_next_costume')
            )),
            keyIf('ArrowLeft', seq(
              blk('lb_point', null, { DEG: num(-90) }),
              blk('lb_move', null, { STEPS: num(8) }),
              blk('lb_next_costume')
            )),
            blk('lb_wait', null, { SECS: { shadow: { type: 'math_number', fields: { NUM: 0.05 } } } })
          ))
      )
    )
  };
  stickWalk.ws.blocks.blocks[0].x = 40; stickWalk.ws.blocks.blocks[0].y = 40;

  // ===== مثال 6: ارسم بالأسهم (قلم + لوحة مفاتيح) =====
  function arrowMove(key, deg) {
    return keyIf(key, seq(
      blk('lb_point', null, { DEG: num(deg) }),
      blk('lb_move', null, { STEPS: num(12) })
    ));
  }
  const drawKeys = {
    title: '✏️ ارسم بالأسهم',
    desc: 'قلمك يتبع الأسهم — ارسم ما تشاء، ومسافة تمسح اللوح. جرّب تغيير «درجة اللون»',
    rt: { backdrop: 'white', sprites: [{ name: 'روبوت 1', costumes: ['robot'], size: 50 }] },
    ws: ws(
      wrapDO(blk('lb_flag'),
        seq(
          blk('lb_pen_size', null, { SIZE: num(5) }),
          blk('lb_pen_hue', null, { H: num(210) }),
          blk('lb_pen_down'),
          wrapDO(blk('lb_forever'),
            seq(
              arrowMove('ArrowUp', 0),
              arrowMove('ArrowRight', 90),
              arrowMove('ArrowDown', 180),
              arrowMove('ArrowLeft', -90),
              keyIf('Space', blk('lb_clear')),
              blk('lb_wait', null, { SECS: { shadow: { type: 'math_number', fields: { NUM: 0.03 } } } })
            ))
        ))
    )
  };
  drawKeys.ws.blocks.blocks[0].x = 40; drawKeys.ws.blocks.blocks[0].y = 40;

  // ===== مثال 7: اقفز! (جاذبية بمتغير — فيزياء مبسطة) =====
  const VID = 'vjump';
  function vget() { return { shadow: { type: 'variables_get', fields: { VAR: VID } } }; }
  function vset(val) { return blk('variables_set', { VAR: VID }, { VALUE: val }); }
  function vchange(delta) { return blk('math_change', { VAR: VID }, { DELTA: delta }); }
  function cmpY(op, n) { return { shadow: { type: 'logic_compare', fields: { OP: op }, inputs: { A: { shadow: { type: 'lb_y' } }, B: num(n) } } }; }
  const jump = {
    title: '🦘 اقفز!',
    desc: 'مسافة للقفز — متغير «السرعة» يصنع جاذبية حقيقية. افتح عداده من 📟 وشاهده يتغير',
    rt: { backdrop: 'sky', vars: { vjump: 0 }, sprites: [{ name: 'ستيك مان 1', costumes: ['stickman1', 'stickman2', 'stickman3'], y: -120 }] },
    ws: ws(
      wrapDO(blk('lb_flag'),
        seq(
          vset(num(0)),
          blk('lb_set_y', null, { Y: num(-120) }),
          wrapDO(blk('lb_forever'),
            seq(
              blk('lb_change_y', null, { DY: vget() }),
              vchange(num(-1)),
              wrapDO(blk('lb_if', null, { COND: cmpY('LT', -120) }),
                seq(
                  blk('lb_set_y', null, { Y: num(-120) }),
                  vset(num(0))
                )),
              wrapDO(blk('lb_if', null, { COND: { shadow: { type: 'lb_key_pressed', fields: { KEY: 'Space' } } } }),
                wrapDO(blk('lb_if', null, { COND: cmpY('EQ', -120) }),
                  seq(
                    vset(num(14)),
                    blk('lb_sound_play', { SND: 'jump' })
                  ))),
              blk('lb_wait', null, { SECS: { shadow: { type: 'math_number', fields: { NUM: 0.02 } } } })
            ))
        ))
    )
  };
  jump.ws.variables = [{ name: 'السرعة', id: VID }];
  jump.ws.blocks.blocks[0].x = 40; jump.ws.blocks.blocks[0].y = 40;

  return [square, butterflies, catchGame, fireworks, stickWalk, drawKeys, jump];
});
