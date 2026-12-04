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

  return [square, butterflies, catchGame];
});
