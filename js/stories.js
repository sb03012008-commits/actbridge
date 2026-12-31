// Animated Stories Section — Modern 2D SVG + CSS + JS storytelling engine.
// Integrated inside the Activities view (#storiesSection) with dedicated player (#story).
// Features: play/pause/replay, scrubbable timeline, subtitles toggle, scene transitions,
// consistent original characters with blinking/expressions/movement, interactive decisions,
// animated consequence endings, and reflection saved to Progress (actbridge.log.v1).
(function () {
  var A = window.ActBridge;
  if (!A) return;
  var make = A.make, btn = A.btn;
  function $(id) { return document.getElementById(id); }

  var activeStory = null;
  var sceneIdx = 0;
  var elapsed = 0;
  var playing = false;
  var subsOn = true;
  var rafId = null;
  var lastTs = 0;
  var endingScene = null;
  var pickedChoice = '';

  // ---------- Reusable 2D SVG illustration helpers ----------
  function bgDefs(idSuffix) {
    return '<defs>' +
      '<linearGradient id="sky-' + idSuffix + '" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0%" stop-color="#0b1224"/><stop offset="100%" stop-color="#172540"/>' +
      '</linearGradient>' +
      '<linearGradient id="teal-' + idSuffix + '" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#2dd4bf"/><stop offset="100%" stop-color="#5eead4"/>' +
      '</linearGradient>' +
      '<radialGradient id="lamp-' + idSuffix + '" cx="50%" cy="20%" r="65%">' +
        '<stop offset="0%" stop-color="#5eead4" stop-opacity="0.30"/>' +
        '<stop offset="100%" stop-color="#5eead4" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<radialGradient id="warn-' + idSuffix + '" cx="50%" cy="50%" r="60%">' +
        '<stop offset="0%" stop-color="#fbbf24" stop-opacity="0.28"/>' +
        '<stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<radialGradient id="red-' + idSuffix + '" cx="50%" cy="50%" r="60%">' +
        '<stop offset="0%" stop-color="#f87171" stop-opacity="0.30"/>' +
        '<stop offset="100%" stop-color="#f87171" stop-opacity="0"/>' +
      '</radialGradient>' +
    '</defs>';
  }

  function roomBackdrop(idSuffix, tint) {
    var glow = tint === 'warn' ? 'warn-' + idSuffix : tint === 'red' ? 'red-' + idSuffix : 'lamp-' + idSuffix;
    return bgDefs(idSuffix) +
      '<rect width="640" height="360" fill="url(#sky-' + idSuffix + ')"/>' +
      '<circle cx="320" cy="175" r="240" fill="url(#' + glow + ')" class="anim-glow"/>' +
      // Window with night stars & moon
      '<rect x="440" y="34" width="150" height="128" rx="10" fill="#0d1b36" stroke="#334155" stroke-width="5"/>' +
      '<line x1="515" y1="34" x2="515" y2="162" stroke="#334155" stroke-width="4"/>' +
      '<line x1="440" y1="98" x2="590" y2="98" stroke="#334155" stroke-width="4"/>' +
      '<circle cx="478" cy="64" r="13" fill="#fde68a" opacity="0.9"/>' +
      '<circle cx="484" cy="60" r="11" fill="#0d1b36"/>' +
      '<circle cx="552" cy="56" r="2" fill="#e8ecf8" class="anim-ping"/>' +
      '<circle cx="566" cy="80" r="1.5" fill="#99f6e4" class="anim-glow"/>' +
      '<circle cx="465" cy="130" r="1.6" fill="#e8ecf8" class="anim-glow"/>' +
      // Floor & Desk
      '<rect y="286" width="640" height="74" fill="#111a2e"/>' +
      '<rect x="76" y="246" width="488" height="16" rx="5" fill="#273654"/>' +
      '<rect x="104" y="262" width="16" height="66" fill="#1e293b"/>' +
      '<rect x="520" y="262" width="16" height="66" fill="#1e293b"/>' +
      // Desk lamp
      '<rect x="106" y="236" width="44" height="10" rx="4" fill="#334155"/>' +
      '<line x1="128" y1="236" x2="146" y2="168" stroke="#475569" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M126 168 L174 168 L164 148 L136 148 Z" fill="#5eead4"/>' +
      '<polygon points="132,168 172,168 242,246 96,246" fill="#5eead4" opacity="0.09" class="anim-glow"/>';
  }

  function laptopProp(x, y, open, screenColor) {
    if (!open) {
      return '<g transform="translate(' + x + ',' + y + ')">' +
        '<rect x="0" y="18" width="102" height="10" rx="4" fill="#475569"/>' +
        '<rect x="4" y="12" width="94" height="8" rx="3" fill="#64748b"/>' +
      '</g>';
    }
    return '<g transform="translate(' + x + ',' + y + ')">' +
      '<rect x="8" y="-36" width="86" height="58" rx="6" fill="#1e293b" stroke="#64748b" stroke-width="3"/>' +
      '<rect x="14" y="-30" width="74" height="46" rx="3" fill="' + (screenColor || '#0f766e') + '"/>' +
      '<rect x="22" y="-20" width="38" height="5" rx="2" fill="#99f6e4" opacity="0.9" class="anim-pop"/>' +
      '<rect x="22" y="-10" width="52" height="4" rx="2" fill="#e8ecf8" opacity="0.65" class="anim-pop-d1"/>' +
      '<rect x="22" y="-1" width="30" height="4" rx="2" fill="#5eead4" opacity="0.8" class="anim-pop-d2"/>' +
      '<rect x="0" y="22" width="102" height="8" rx="4" fill="#475569"/>' +
    '</g>';
  }

  function wallClock(cx, cy, fast) {
    return '<g transform="translate(' + cx + ',' + cy + ')">' +
      '<circle r="32" fill="#1e293b" stroke="#475569" stroke-width="4"/>' +
      '<circle r="3" fill="#5eead4"/>' +
      '<line x1="0" y1="0" x2="0" y2="-22" stroke="#5eead4" stroke-width="3" stroke-linecap="round" class="' + (fast ? 'anim-spin-fast' : 'anim-spin-slow') + '"/>' +
      '<line x1="0" y1="0" x2="14" y2="0" stroke="#e8ecf8" stroke-width="3" stroke-linecap="round"/>' +
      '<text x="0" y="-24" text-anchor="middle" font-size="6" fill="#94a3b8">12</text>' +
    '</g>';
  }

  function phoneBubble(x, y, text, color, delayCls) {
    return '<g class="' + (delayCls || 'anim-pop') + '" transform="translate(' + x + ',' + y + ')">' +
      '<rect x="0" y="0" width="112" height="32" rx="16" fill="' + (color || '#f87171') + '"/>' +
      '<text x="56" y="21" text-anchor="middle" font-size="13" font-weight="800" fill="#0f172a">' + text + '</text>' +
    '</g>';
  }

  // Original consistent 2D student character builder
  // opts: { x, y, scale, skin, hair, hairStyle, shirt, mood, anim, holding }
  function charSVG(o) {
    var x = o.x || 320, y = o.y || 235, s = o.scale || 1;
    var skin = o.skin || '#f1c29b', hair = o.hair || '#1e293b', shirt = o.shirt || '#2dd4bf';
    var mood = o.mood || 'calm';
    var browL = '', browR = '', mouth = '';
    if (mood === 'happy' || mood === 'focused') {
      browL = '<path d="M-21 -12 Q-14 -16 -7 -12" stroke="' + hair + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
      browR = '<path d="M7 -12 Q14 -16 21 -12" stroke="' + hair + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
      mouth = mood === 'happy'
        ? '<path d="M-12 10 Q0 22 12 10" stroke="#451a03" stroke-width="3" fill="none" stroke-linecap="round"/>'
        : '<path d="M-9 12 Q0 17 9 12" stroke="#451a03" stroke-width="3" fill="none" stroke-linecap="round"/>';
    } else if (mood === 'worried' || mood === 'overwhelmed') {
      browL = '<path d="M-22 -14 L-8 -9" stroke="' + hair + '" stroke-width="3" stroke-linecap="round"/>';
      browR = '<path d="M8 -9 L22 -14" stroke="' + hair + '" stroke-width="3" stroke-linecap="round"/>';
      mouth = mood === 'overwhelmed'
        ? '<ellipse cx="0" cy="14" rx="7" ry="6" fill="#451a03"/>'
        : '<path d="M-10 16 Q0 9 10 16" stroke="#451a03" stroke-width="3" fill="none" stroke-linecap="round"/>';
    } else if (mood === 'tired') {
      browL = '<line x1="-20" y1="-11" x2="-8" y2="-11" stroke="' + hair + '" stroke-width="3" stroke-linecap="round"/>';
      browR = '<line x1="8" y1="-11" x2="20" y2="-11" stroke="' + hair + '" stroke-width="3" stroke-linecap="round"/>';
      mouth = '<line x1="-8" y1="14" x2="8" y2="14" stroke="#451a03" stroke-width="3" stroke-linecap="round"/>';
    } else {
      browL = '<line x1="-20" y1="-12" x2="-8" y2="-12" stroke="' + hair + '" stroke-width="2.5" stroke-linecap="round"/>';
      browR = '<line x1="8" y1="-12" x2="20" y2="-12" stroke="' + hair + '" stroke-width="2.5" stroke-linecap="round"/>';
      mouth = '<path d="M-8 12 Q0 16 8 12" stroke="#451a03" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    }

    var hairTop = o.hairStyle === 'bun'
      ? '<circle cx="0" cy="-42" r="14" fill="' + hair + '"/><path d="M-33 -6 C-34 -36 34 -36 33 -6 C28 -18 -28 -18 -33 -6 Z" fill="' + hair + '"/><path d="M-33 -6 C-36 16 -24 22 -24 8 Z" fill="' + hair + '"/><path d="M33 -6 C36 16 24 22 24 8 Z" fill="' + hair + '"/>'
      : o.hairStyle === 'curly'
      ? '<circle cx="-20" cy="-24" r="15" fill="' + hair + '"/><circle cx="0" cy="-30" r="17" fill="' + hair + '"/><circle cx="20" cy="-24" r="15" fill="' + hair + '"/><circle cx="-28" cy="-8" r="10" fill="' + hair + '"/><circle cx="28" cy="-8" r="10" fill="' + hair + '"/>'
      : '<path d="M-33 -4 C-35 -36 35 -36 33 -4 C24 -19 -20 -16 -33 -4 Z" fill="' + hair + '"/>';

    var eyes = '<g class="anim-blink">' +
      '<circle cx="-13" cy="-2" r="4" fill="#0f172a"/><circle cx="-12" cy="-3" r="1.2" fill="#fff"/>' +
      '<circle cx="13" cy="-2" r="4" fill="#0f172a"/><circle cx="14" cy="-3" r="1.2" fill="#fff"/>' +
    '</g>';

    var armRight = o.holding === 'phone'
      ? '<g class="anim-bob"><path d="M28 50 L56 32" stroke="' + shirt + '" stroke-width="15" stroke-linecap="round"/><rect x="52" y="8" width="22" height="36" rx="4" fill="#0f172a" stroke="#5eead4" stroke-width="2"/><rect x="55" y="12" width="16" height="24" rx="2" fill="#38bdf8" class="anim-glow"/></g>'
      : o.holding === 'wave'
      ? '<g class="anim-wave"><path d="M28 48 L56 18" stroke="' + shirt + '" stroke-width="15" stroke-linecap="round"/><circle cx="58" cy="14" r="8" fill="' + skin + '"/></g>'
      : o.holding === 'type'
      ? '<g class="anim-type"><path d="M24 52 L54 62" stroke="' + shirt + '" stroke-width="14" stroke-linecap="round"/><circle cx="56" cy="63" r="7" fill="' + skin + '"/></g>'
      : '<path d="M26 52 L44 74" stroke="' + shirt + '" stroke-width="14" stroke-linecap="round"/>';

    var glasses = o.glasses
      ? '<circle cx="-13" cy="-2" r="10" fill="none" stroke="#99f6e4" stroke-width="2.2"/><circle cx="13" cy="-2" r="10" fill="none" stroke="#99f6e4" stroke-width="2.2"/><line x1="-3" y1="-2" x2="3" y2="-2" stroke="#99f6e4" stroke-width="2"/>'
      : '';

    var bodyAnim = o.anim || 'anim-breathe';
    return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')">' +
      '<g class="' + bodyAnim + '">' +
        // Torso
        '<rect x="-32" y="34" width="64" height="62" rx="22" fill="' + shirt + '"/>' +
        '<path d="M-26 52 L-44 74" stroke="' + shirt + '" stroke-width="14" stroke-linecap="round"/>' +
        armRight +
        // Neck & Head
        '<rect x="-9" y="22" width="18" height="16" rx="6" fill="' + skin + '"/>' +
        '<circle cx="0" cy="-2" r="32" fill="' + skin + '"/>' +
        '<circle cx="-31" cy="0" r="6" fill="' + skin + '"/><circle cx="31" cy="0" r="6" fill="' + skin + '"/>' +
        hairTop + browL + browR + eyes + glasses + mouth +
      '</g></g>';
  }

  function rahul(x, y, mood, holding, anim, scale) {
    return charSVG({ x: x, y: y, skin: '#eab38b', hair: '#1e1b4b', hairStyle: 'short', shirt: '#14b8a6', mood: mood, holding: holding, anim: anim, scale: scale });
  }
  function ananya(x, y, mood, holding, anim, scale) {
    return charSVG({ x: x, y: y, skin: '#e0a57c', hair: '#0f172a', hairStyle: 'bun', shirt: '#8b5cf6', glasses: true, mood: mood, holding: holding, anim: anim, scale: scale });
  }
  function kabir(x, y, mood, holding, anim, scale) {
    return charSVG({ x: x, y: y, skin: '#c98e68', hair: '#1c1917', hairStyle: 'curly', shirt: '#38bdf8', mood: mood, holding: holding, anim: anim, scale: scale });
  }

  function badge(x, y, text, bg, fg, cls) {
    return '<g class="' + (cls || 'anim-pop') + '" transform="translate(' + x + ',' + y + ')">' +
      '<rect x="-78" y="-18" width="156" height="36" rx="18" fill="' + bg + '"/>' +
      '<text x="0" y="5" text-anchor="middle" font-size="13" font-weight="800" fill="' + fg + '">' + text + '</text>' +
    '</g>';
  }

  // ---------- 3 Complete Animated Stories ----------
  var STORIES = [
    {
      id: 'tomorrow-trap',
      title: 'The Tomorrow Trap',
      character: 'Rahul',
      area: 'procrastination',
      durationLabel: '52 sec',
      summary: 'Rahul plans to crush his assignment — tomorrow. Watch how good intentions quietly drift into deadline panic.',
      reflectionQ: 'Where do you catch yourself saying “I’ll start tomorrow”?',
      whyPractice: 'Why this practice: naming what holds you back makes taking the first step calmer.',
      thumb: function () {
        return '<svg viewBox="0 0 640 360" aria-hidden="true">' + roomBackdrop('th1', 'lamp') +
          wallClock(190, 82, false) + laptopProp(340, 218, false) +
          rahul(270, 178, 'happy', 'wave', 'anim-bob', 1) +
          badge(200, 118, 'TOMORROW!', '#fbbf24', '#0f172a', 'anim-float') +
        '</svg>';
      },
      scenes: [
        {
          label: 'Scene 1 · Good intentions',
          dur: 9,
          speaker: 'Narrator',
          text: 'Monday, 7 PM. Rahul has a big assignment due Friday. He genuinely wants to start early this time.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('r1', 'lamp') +
              wallClock(210, 82, false) + laptopProp(340, 218, false) +
              rahul(270, 182, 'happy', 'wave', 'anim-bob', 1) +
              '<g class="anim-pop" transform="translate(360,64)">' +
                '<rect width="175" height="90" rx="14" fill="#1e293b" stroke="#5eead4" stroke-width="2.5"/>' +
                '<text x="87" y="34" text-anchor="middle" font-size="13" font-weight="800" fill="#5eead4">MONDAY GOAL</text>' +
                '<text x="87" y="60" text-anchor="middle" font-size="14" fill="#e8ecf8">“I’ll start fresh</text>' +
                '<text x="87" y="78" text-anchor="middle" font-size="14" fill="#e8ecf8">tomorrow morning!”</text>' +
              '</g>' +
            '</svg>';
          }
        },
        {
          label: 'Scene 2 · The planning illusion',
          dur: 10,
          speaker: 'Rahul',
          text: '“If I colour-code my schedule first, tomorrow will be super productive.” Notice what is still closed.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('r2', 'lamp') +
              wallClock(92, 74, true) + laptopProp(380, 218, false) +
              rahul(245, 182, 'calm', '', 'anim-breathe', 1) +
              '<g class="anim-slide-right" transform="translate(330,48)">' +
                '<rect width="210" height="122" rx="12" fill="#1e293b" stroke="#c4b5fd" stroke-width="2.5"/>' +
                '<rect x="16" y="18" width="178" height="14" rx="4" fill="#5eead4"/>' +
                '<rect x="16" y="42" width="132" height="14" rx="4" fill="#c4b5fd"/>' +
                '<rect x="16" y="66" width="156" height="14" rx="4" fill="#fbbf24"/>' +
                '<rect x="16" y="90" width="98" height="14" rx="4" fill="#38bdf8"/>' +
              '</g>' +
              badge(430, 198, '0 WORDS WRITTEN', '#fbbf24', '#0f172a', 'anim-pop-d1') +
            '</svg>';
          }
        },
        {
          label: 'Scene 3 · Drift into night',
          dur: 10,
          speaker: 'Narrator',
          text: 'Tuesday turns into evening. A quick break with his phone quietly stretches across the whole desk.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('r3', 'warn') +
              wallClock(210, 78, true) + laptopProp(385, 218, false) +
              rahul(250, 186, 'tired', 'phone', 'anim-slump', 1) +
              phoneBubble(332, 86, '1 new video', '#fbbf24', 'anim-pop') +
              phoneBubble(370, 128, 'Group chat (14)', '#f87171', 'anim-pop-d1') +
              phoneBubble(318, 170, 'Start at 10 pm?', '#c4b5fd', 'anim-pop-d2') +
            '</svg>';
          }
        },
        {
          label: 'Scene 4 · Tomorrow runs out',
          dur: 11,
          speaker: 'Rahul',
          text: 'Wednesday. Thursday. Suddenly it is Friday morning — and the assignment still looks huge.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('r4', 'red') +
              wallClock(186, 76, true) + laptopProp(380, 218, true, '#7f1d1d') +
              rahul(248, 186, 'overwhelmed', '', 'anim-shake', 1) +
              '<g class="anim-float" transform="translate(362,56)">' +
                '<rect width="128" height="106" rx="10" fill="#f8fafc"/>' +
                '<rect width="128" height="28" rx="10" fill="#ef4444"/>' +
                '<text x="64" y="20" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">FRIDAY</text>' +
                '<text x="64" y="68" text-anchor="middle" font-size="22" font-weight="900" fill="#0f172a">DUE</text>' +
                '<text x="64" y="92" text-anchor="middle" font-size="12" font-weight="700" fill="#b91c1c">TODAY</text>' +
              '</g>' +
            '</svg>';
          }
        },
        {
          label: 'Scene 5 · Knowing vs doing',
          dur: 12,
          speaker: 'Narrator',
          text: 'Rahul never lacked motivation. He waited for the perfect tomorrow instead of taking one tiny step today.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + bgDefs('r5') +
              '<rect width="320" height="360" fill="#0d2930"/>' +
              '<rect x="320" width="320" height="360" fill="#2a1622"/>' +
              '<line x1="320" y1="0" x2="320" y2="360" stroke="#475569" stroke-width="3" stroke-dasharray="8 6"/>' +
              '<text x="160" y="54" text-anchor="middle" font-size="15" font-weight="800" fill="#5eead4">INTENTION</text>' +
              '<text x="480" y="54" text-anchor="middle" font-size="15" font-weight="800" fill="#fca5a5">ACTION</text>' +
              rahul(160, 178, 'happy', 'wave', 'anim-bob', 0.95) +
              rahul(480, 186, 'worried', '', 'anim-slump', 0.95) +
              badge(160, 304, '“Finish early!”', '#5eead4', '#0f172a', 'anim-pop') +
              badge(480, 304, '“Still postponed”', '#fca5a5', '#0f172a', 'anim-pop-d1') +
            '</svg>';
          }
        }
      ],
      decisionPrompt: 'What could Rahul do differently right now?',
      choices: [
        {
          label: 'Write just the title and one rough sentence (2 minutes)',
          outcome: 'Chose a 2-minute start',
          consequence: {
            label: 'Consequence · Momentum unlocked',
            speaker: 'Rahul',
            text: 'Once the laptop is open and sentence one exists, the assignment stops feeling impossible.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('re1', 'lamp') +
                wallClock(190, 76, false) + laptopProp(340, 218, true, '#0f766e') +
                rahul(255, 180, 'happy', 'type', 'anim-bob', 1) +
                badge(420, 118, 'STARTED! +1 STEP', '#5eead4', '#0f172a', 'anim-pop') +
              '</svg>';
            }
          }
        },
        {
          label: 'Silence the phone and set a 5-minute starter timer',
          outcome: 'Removed distractions & set a 5-min timer',
          consequence: {
            label: 'Consequence · Protected start',
            speaker: 'Narrator',
            text: 'Five protected minutes break the loop. Rahul can stop after five — or keep going with momentum.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('re2', 'lamp') +
                laptopProp(355, 218, true, '#115e59') +
                rahul(255, 180, 'focused', 'type', 'anim-breathe', 1) +
                '<circle cx="468" cy="108" r="44" fill="#1e293b" stroke="#5eead4" stroke-width="6" class="anim-ping"/>' +
                '<text x="468" y="114" text-anchor="middle" font-size="18" font-weight="900" fill="#5eead4">5:00</text>' +
              '</svg>';
            }
          }
        },
        {
          label: 'Make a neater timetable for tomorrow instead',
          outcome: 'Postponed again with more planning',
          consequence: {
            label: 'Consequence · Still at zero',
            speaker: 'Narrator',
            text: 'The schedule looks great, yet nothing actually moved forward. Planning feels productive without closing the gap.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('re3', 'red') +
                wallClock(190, 76, true) + laptopProp(370, 218, false) +
                rahul(250, 186, 'tired', '', 'anim-slump', 1) +
                badge(420, 128, 'STILL 0 WORDS', '#fbbf24', '#0f172a', 'anim-pop') +
              '</svg>';
            }
          }
        }
      ]
    },
    {
      id: 'just-five-minutes',
      title: 'Just Five Minutes',
      character: 'Ananya',
      area: 'distraction',
      durationLabel: '50 sec',
      summary: 'One quick notification pulls Ananya out of exam prep — watch how small interruptions quietly add up.',
      reflectionQ: 'What usually turns your “5-minute break” into 40 minutes?',
      whyPractice: 'Why this practice: a short breathing pause resets focus when notifications pull at you.',
      thumb: function () {
        return '<svg viewBox="0 0 640 360" aria-hidden="true">' + roomBackdrop('th2', 'warn') +
          ananya(260, 180, 'worried', 'phone', 'anim-bob', 1) +
          phoneBubble(352, 92, '5 min? -> 45 min', '#fbbf24', 'anim-float') +
        '</svg>';
      },
      scenes: [
        {
          label: 'Scene 1 · Exam focus',
          dur: 9,
          speaker: 'Ananya',
          text: 'Exam tomorrow. Desk tidy. Textbook open. Ananya sets a clear target: two chapters before dinner.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('a1', 'lamp') +
              laptopProp(355, 218, true, '#0f766e') +
              ananya(258, 178, 'focused', 'type', 'anim-breathe', 1) +
              badge(438, 92, 'FOCUS: 100%', '#5eead4', '#0f172a', 'anim-pop') +
            '</svg>';
          }
        },
        {
          label: 'Scene 2 · One tiny ping',
          dur: 9,
          speaker: 'Narrator',
          text: 'Six minutes in — buzz. Just one message. “I’ll glance for five minutes and jump right back.”',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('a2', 'warn') +
              laptopProp(368, 218, true, '#334155') +
              ananya(258, 178, 'calm', 'phone', 'anim-bob', 1) +
              '<g class="anim-shake" transform="translate(362,64)">' +
                '<rect width="142" height="44" rx="14" fill="#fbbf24"/>' +
                '<text x="71" y="28" text-anchor="middle" font-size="14" font-weight="900" fill="#0f172a">PING! 1 message</text>' +
              '</g>' +
            '</svg>';
          }
        },
        {
          label: 'Scene 3 · The rabbit hole',
          dur: 11,
          speaker: 'Narrator',
          text: 'One reply leads to a story. A story leads to three videos. The clock quietly eats the whole hour.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('a3', 'red') +
              wallClock(186, 76, true) +
              ananya(268, 184, 'tired', 'phone', 'anim-bob', 1) +
              phoneBubble(360, 62, 'Clip #1', '#38bdf8', 'anim-pop') +
              phoneBubble(388, 108, 'Clip #2', '#c4b5fd', 'anim-pop-d1') +
              phoneBubble(348, 154, 'Clip #3 · 42m gone', '#f87171', 'anim-pop-d2') +
            '</svg>';
          }
        },
        {
          label: 'Scene 4 · Starting over again',
          dur: 10,
          speaker: 'Ananya',
          text: 'When she finally looks back at her notes, she has to re-read the same paragraph just to remember where she was.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('a4', 'warn') +
              laptopProp(358, 218, true, '#334155') +
              ananya(258, 184, 'worried', '', 'anim-slump', 1) +
              '<text x="348" y="106" font-size="28" font-weight="900" fill="#fbbf24" class="anim-float">?</text>' +
              '<text x="394" y="88" font-size="22" font-weight="900" fill="#c4b5fd" class="anim-float-slow">?</text>' +
              badge(430, 148, 'WAIT… WHERE WAS I?', '#fbbf24', '#0f172a', 'anim-pop') +
            '</svg>';
          }
        },
        {
          label: 'Scene 5 · The hidden switching cost',
          dur: 11,
          speaker: 'Narrator',
          text: 'A “5-minute check” never costs just five minutes. It drains the focus needed to restart deep work.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('a5', 'red') +
              '<g transform="translate(90,74)">' +
                '<text x="0" y="0" font-size="18" font-weight="800" fill="#e8ecf8">Focus Left After Each Switch</text>' +
                '<rect x="0" y="28" width="460" height="28" rx="14" fill="#1e293b"/>' +
                '<rect x="0" y="28" width="430" height="28" rx="14" fill="#5eead4" class="anim-slide-right"/>' +
                '<text x="0" y="88" font-size="13" fill="#94a3b8">Start of session</text>' +
                '<rect x="0" y="106" width="460" height="28" rx="14" fill="#1e293b"/>' +
                '<rect x="0" y="106" width="230" height="28" rx="14" fill="#fbbf24" class="anim-slide-right"/>' +
                '<text x="0" y="166" font-size="13" fill="#94a3b8">After 2 quick phone checks</text>' +
                '<rect x="0" y="184" width="460" height="28" rx="14" fill="#1e293b"/>' +
                '<rect x="0" y="184" width="90" height="28" rx="14" fill="#f87171" class="anim-slide-right"/>' +
              '</g>' +
            '</svg>';
          }
        }
      ],
      decisionPrompt: 'What should Ananya do before her next study block?',
      choices: [
        {
          label: 'Put the phone in another room for 25 minutes',
          outcome: 'Created a phone-free study zone',
          consequence: {
            label: 'Consequence · Friction protects focus',
            speaker: 'Ananya',
            text: 'Out of sight means out of mind. Her focus stays steady and she finishes the chapter ahead of dinner.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('ae1', 'lamp') +
                laptopProp(355, 218, true, '#0f766e') +
                ananya(258, 178, 'happy', 'type', 'anim-bob', 1) +
                badge(438, 102, 'CHAPTER DONE ✓', '#5eead4', '#0f172a', 'anim-pop') +
              '</svg>';
            }
          }
        },
        {
          label: 'Turn on Do Not Disturb & take 3 slow breaths first',
          outcome: 'Silenced alerts & reset with breathing',
          consequence: {
            label: 'Consequence · Calm return',
            speaker: 'Narrator',
            text: 'A short breath resets the urge to check. With alerts silent, Ananya stays with one page at a time.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('ae2', 'lamp') +
                '<circle cx="258" cy="182" r="88" fill="#5eead4" opacity="0.14" class="anim-ping"/>' +
                laptopProp(355, 218, true, '#115e59') +
                ananya(258, 178, 'focused', '', 'anim-breathe', 1) +
                badge(438, 118, 'ALERTS MUTED', '#c4b5fd', '#0f172a', 'anim-pop') +
              '</svg>';
            }
          }
        },
        {
          label: 'Keep the phone face-up and promise not to look',
          outcome: 'Relied on willpower alone',
          consequence: {
            label: 'Consequence · Willpower wears out',
            speaker: 'Narrator',
            text: 'Every lit-up screen pulls attention back. Changing your environment beats fighting notifications all evening.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('ae3', 'red') +
                ananya(258, 184, 'tired', 'phone', 'anim-slump', 1) +
                phoneBubble(352, 100, 'Buzz again…', '#f87171', 'anim-shake') +
              '</svg>';
            }
          }
        }
      ]
    },
    {
      id: 'the-first-step',
      title: 'The First Step',
      character: 'Kabir',
      area: 'starting',
      durationLabel: '48 sec',
      summary: 'Kabir freezes beneath a huge final project — until one tiny step transforms the whole path forward.',
      reflectionQ: 'What is one small action you can take today?',
      whyPractice: 'Why this practice: if-then plans turn overwhelming projects into automatic first steps.',
      thumb: function () {
        return '<svg viewBox="0 0 640 360" aria-hidden="true">' + bgDefs('th3') +
          '<rect width="640" height="360" fill="url(#sky-th3)"/>' +
          '<rect x="330" y="64" width="220" height="220" rx="18" fill="#1e293b" stroke="#475569" stroke-width="4"/>' +
          '<text x="440" y="176" text-anchor="middle" font-size="18" font-weight="900" fill="#fca5a5">BIG PROJECT</text>' +
          kabir(200, 186, 'worried', '', 'anim-bob', 0.95) +
        '</svg>';
      },
      scenes: [
        {
          label: 'Scene 1 · The monolith',
          dur: 9,
          speaker: 'Kabir',
          text: 'The semester project feels like a giant wall. When Kabir pictures all of it at once, he freezes.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + bgDefs('k1') +
              '<rect width="640" height="360" fill="url(#sky-k1)"/>' +
              '<circle cx="430" cy="180" r="200" fill="url(#red-k1)" class="anim-glow"/>' +
              '<rect x="0" y="294" width="640" height="66" fill="#111a2e"/>' +
              '<rect x="330" y="48" width="230" height="246" rx="18" fill="#1e293b" stroke="#f87171" stroke-width="4" class="anim-breathe"/>' +
              '<text x="445" y="156" text-anchor="middle" font-size="22" font-weight="900" fill="#fca5a5">FINAL</text>' +
              '<text x="445" y="186" text-anchor="middle" font-size="22" font-weight="900" fill="#fca5a5">PROJECT</text>' +
              '<text x="445" y="216" text-anchor="middle" font-size="13" fill="#94a3b8">Research · Slides · Demo</text>' +
              kabir(180, 198, 'overwhelmed', '', 'anim-shake', 0.9) +
            '</svg>';
          }
        },
        {
          label: 'Scene 2 · Stuck at zero',
          dur: 9,
          speaker: 'Narrator',
          text: 'He knows it matters. He just doesn’t know where to begin — so he stares at a blinking cursor.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('k2', 'warn') +
              laptopProp(340, 218, true, '#0f172a') +
              '<rect x="366" y="196" width="4" height="24" fill="#5eead4" class="anim-ping"/>' +
              kabir(246, 184, 'tired', '', 'anim-slump', 1) +
              '<text x="420" y="96" font-size="14" font-weight="800" fill="#94a3b8">Where do I even start?</text>' +
            '</svg>';
          }
        },
        {
          label: 'Scene 3 · One tiny crack',
          dur: 10,
          speaker: 'Narrator',
          text: 'Then he asks a simpler question: “What is the smallest thing I can finish in two minutes?”',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + bgDefs('k3') +
              '<rect width="640" height="360" fill="url(#sky-k3)"/>' +
              '<rect x="0" y="294" width="640" height="66" fill="#111a2e"/>' +
              '<rect x="330" y="76" width="210" height="218" rx="16" fill="#1e293b" stroke="#475569" stroke-width="3" opacity="0.65"/>' +
              '<g class="anim-slide-up" transform="translate(248,200)">' +
                '<rect width="128" height="44" rx="10" fill="#5eead4" class="anim-step"/>' +
                '<text x="64" y="27" text-anchor="middle" font-size="13" font-weight="900" fill="#0f172a">STEP 1: TITLE</text>' +
              '</g>' +
              kabir(152, 198, 'calm', 'wave', 'anim-bob', 0.9) +
            '</svg>';
          }
        },
        {
          label: 'Scene 4 · Stepping stones',
          dur: 10,
          speaker: 'Kabir',
          text: 'Open the doc. Write three headings. Draft one rough paragraph. Suddenly the wall is a path.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + bgDefs('k4') +
              '<rect width="640" height="360" fill="url(#sky-k4)"/>' +
              '<circle cx="320" cy="210" r="240" fill="url(#lamp-k4)" class="anim-glow"/>' +
              '<rect x="0" y="296" width="640" height="64" fill="#111a2e"/>' +
              '<g class="anim-pop" transform="translate(170,256)"><rect width="108" height="32" rx="12" fill="#2dd4bf"/><text x="54" y="21" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">1. Open doc</text></g>' +
              '<g class="anim-pop-d1" transform="translate(300,224)"><rect width="118" height="32" rx="12" fill="#5eead4"/><text x="59" y="21" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">2. 3 headings</text></g>' +
              '<g class="anim-pop-d2" transform="translate(442,192)"><rect width="128" height="32" rx="12" fill="#99f6e4"/><text x="64" y="21" text-anchor="middle" font-size="12" font-weight="800" fill="#0f172a">3. 1 paragraph</text></g>' +
              kabir(112, 198, 'focused', '', 'anim-bob', 0.88) +
            '</svg>';
          }
        },
        {
          label: 'Scene 5 · Momentum starts moving',
          dur: 10,
          speaker: 'Narrator',
          text: 'The project didn’t shrink overnight — Kabir just stopped trying to climb the whole wall in one jump.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + bgDefs('k5') +
              '<rect width="640" height="360" fill="url(#sky-k5)"/>' +
              '<circle cx="460" cy="180" r="220" fill="url(#lamp-k5)" class="anim-glow"/>' +
              '<rect x="0" y="296" width="640" height="64" fill="#111a2e"/>' +
              '<rect x="130" y="264" width="380" height="16" rx="8" fill="#1e293b"/>' +
              '<rect x="130" y="264" width="290" height="16" rx="8" fill="#5eead4" class="anim-slide-right"/>' +
              '<g class="anim-walk-step">' + kabir(210, 174, 'happy', 'wave', 'anim-bob', 0.92) + '</g>' +
              badge(486, 108, 'IN MOTION ✓', '#5eead4', '#0f172a', 'anim-pop-d1') +
            '</svg>';
          }
        }
      ],
      decisionPrompt: 'Which approach helps break the freeze best for you?',
      choices: [
        {
          label: 'Break it into one 2-minute step and start immediately',
          outcome: 'Picked a 2-minute starter step',
          consequence: {
            label: 'Consequence · Clear first win',
            speaker: 'Kabir',
            text: 'Tiny wins create energy. Action almost always comes before motivation — not after.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('ke1', 'lamp') +
                laptopProp(355, 218, true, '#0f766e') +
                kabir(255, 178, 'happy', 'type', 'anim-bob', 1) +
                badge(438, 108, 'STEP 1 COMPLETE', '#5eead4', '#0f172a', 'anim-pop') +
              '</svg>';
            }
          }
        },
        {
          label: 'Write 3 tiny bullet points on paper before touching slides',
          outcome: 'Outlined 3 tiny bullets first',
          consequence: {
            label: 'Consequence · Clarity replaces fog',
            speaker: 'Narrator',
            text: 'Seeing three concrete lines turns a vague mountain into a clear checklist Kabir can follow.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('ke2', 'lamp') +
                kabir(220, 182, 'focused', 'wave', 'anim-breathe', 0.95) +
                '<g class="anim-pop" transform="translate(340,76)">' +
                  '<rect width="190" height="120" rx="14" fill="#1e293b" stroke="#5eead4" stroke-width="2.5"/>' +
                  '<text x="20" y="34" font-size="14" font-weight="800" fill="#5eead4">✓ Topic line</text>' +
                  '<text x="20" y="64" font-size="14" font-weight="800" fill="#5eead4">✓ 3 main ideas</text>' +
                  '<text x="20" y="94" font-size="14" font-weight="800" fill="#e8ecf8">○ Draft slide 1</text>' +
                '</g>' +
              '</svg>';
            }
          }
        }
      ]
    }
  ];

  function totalDur(st) {
    return st.scenes.reduce(function (sum, sc) { return sum + sc.dur; }, 0);
  }
  function sceneOffset(st, idx) {
    var s = 0;
    for (var i = 0; i < idx; i++) s += st.scenes[i].dur;
    return s;
  }
  function fmtTime(sec) {
    var t = Math.max(0, Math.round(sec));
    return Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
  }
  function stopLoop() {
    playing = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function buildCustomEpisode(c) {
    return {
      id: c.id,
      title: c.title,
      character: c.character,
      area: c.area || 'procrastination',
      durationLabel: '30 sec',
      summary: c.summary,
      reflectionQ: c.reflectionQ || 'What is one small shift you can try today?',
      whyPractice: 'Why this practice: small repeated actions turn reflection into real momentum.',
      thumb: function () {
        return '<svg viewBox="0 0 640 360" aria-hidden="true">' + roomBackdrop('cs-' + c.id, 'lamp') +
          charSVG({ x: 260, y: 184, shirt: '#22d3ee', mood: 'calm', holding: 'wave', anim: 'anim-bob' }) +
          badge(420, 118, c.character.toUpperCase(), '#5eead4', '#0f172a', 'anim-float') +
        '</svg>';
      },
      scenes: [
        {
          label: 'Scene 1 · The moment',
          dur: 10,
          speaker: c.character,
          text: c.summary,
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('c1-' + c.id, 'warn') +
              charSVG({ x: 270, y: 186, shirt: '#22d3ee', mood: 'worried', anim: 'anim-slump' }) +
              badge(435, 118, c.title.slice(0, 18), '#fbbf24', '#0f172a', 'anim-pop') + '</svg>';
          }
        },
        {
          label: 'Scene 2 · Pausing to notice',
          dur: 10,
          speaker: 'Narrator',
          text: 'Instead of rushing past the moment, ' + c.character + ' pauses to notice what actually matters next.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('c2-' + c.id, 'lamp') +
              wallClock(185, 76, false) +
              charSVG({ x: 280, y: 182, shirt: '#22d3ee', mood: 'calm', anim: 'anim-breathe' }) + '</svg>';
          }
        },
        {
          label: 'Scene 3 · Ready for one step',
          dur: 10,
          speaker: c.character,
          text: 'One small realistic action beats waiting for perfect conditions.',
          render: function () {
            return '<svg viewBox="0 0 640 360">' + roomBackdrop('c3-' + c.id, 'lamp') +
              laptopProp(355, 218, true, '#0f766e') +
              charSVG({ x: 255, y: 180, shirt: '#22d3ee', mood: 'happy', holding: 'type', anim: 'anim-bob' }) + '</svg>';
          }
        }
      ],
      decisionPrompt: 'What should ' + c.character + ' do next?',
      choices: [
        {
          label: 'Take one tiny 2-minute step right now',
          outcome: 'Chose a 2-minute action',
          consequence: {
            label: 'Consequence · Momentum begins',
            speaker: c.character,
            text: 'Starting small breaks the resistance and builds confidence immediately.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('ce1-' + c.id, 'lamp') +
                charSVG({ x: 270, y: 178, shirt: '#22d3ee', mood: 'happy', holding: 'wave', anim: 'anim-bob' }) +
                badge(420, 118, 'STARTED ✓', '#5eead4', '#0f172a', 'anim-pop') + '</svg>';
            }
          }
        },
        {
          label: 'Pause, remove one distraction, then return',
          outcome: 'Removed a distraction first',
          consequence: {
            label: 'Consequence · Clearer space',
            speaker: 'Narrator',
            text: 'A calmer environment makes the next step easier to follow through on.',
            render: function () {
              return '<svg viewBox="0 0 640 360">' + roomBackdrop('ce2-' + c.id, 'lamp') +
                charSVG({ x: 270, y: 178, shirt: '#22d3ee', mood: 'focused', anim: 'anim-breathe' }) +
                badge(420, 118, 'SPACE CLEARED', '#c4b5fd', '#0f172a', 'anim-pop') + '</svg>';
            }
          }
        }
      ]
    };
  }

  function renderList() {
    var el = $('storiesList');
    if (!el) return;
    el.textContent = '';
    var areaSel = $('activitiesArea');
    var pick = areaSel ? areaSel.value : '';
    var custom = (A.getCustomStories ? A.getCustomStories() : []).map(buildCustomEpisode);
    var all = STORIES.concat(custom).filter(function (st) { return !pick || st.area === pick; });
    if (!all.length) {
      el.appendChild(make('div', 'empty', 'No animated stories match this area filter.'));
      return;
    }
    all.forEach(function (st) {
      var d = make('div', 'item');
      var th = make('div', 'story-thumb');
      th.innerHTML = st.thumb();
      d.appendChild(th);
      var body = make('div', 'item-body');
      var badges = make('div', 'badge-row');
      badges.appendChild(make('span', 'tag scenario', 'ANIMATED · ' + st.durationLabel));
      var areaName = A.areaLabel(st.area);
      if (areaName) badges.appendChild(make('span', 'tag area', areaName));
      body.appendChild(badges);
      body.appendChild(make('h3', '', st.title));
      body.appendChild(make('p', '', st.summary));
      var n = A.count(st.title);
      if (n) body.appendChild(make('p', 'meta', '✓ Watched ' + n + (n > 1 ? ' times' : ' time')));
      body.appendChild(make('div', 'item-spacer'));
      body.appendChild(btn('Watch story', 'btn small', function () {
        activeStory = st;
        location.hash = '#story';
      }));
      d.appendChild(body);
      el.appendChild(d);
    });
  }

  function openPlayer(st) {
    stopLoop();
    sceneIdx = 0;
    elapsed = 0;
    endingScene = null;
    pickedChoice = '';

    var box = $('storyBox');
    box.textContent = '';

    var player = make('div', 'story-player');
    var topbar = make('div', 'story-topbar');
    topbar.appendChild(make('h2', '', st.title + ' · ' + st.character));
    var scenePill = make('span', 'story-scene-pill', st.scenes[0].label);
    topbar.appendChild(scenePill);
    player.appendChild(topbar);

    var stage = make('div', 'story-stage');
    stage.innerHTML = st.scenes[0].render();
    var subs = make('div', 'story-subtitles' + (subsOn ? '' : ' is-hidden'));
    player.appendChild(stage);
    player.appendChild(subs);

    var progWrap = make('div', 'story-progress-wrap');
    var track = make('div', 'story-track');
    track.setAttribute('role', 'slider');
    track.setAttribute('aria-label', 'Story timeline');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', String(totalDur(st)));
    track.setAttribute('aria-valuenow', '0');
    var fill = make('div', 'story-track-fill');
    track.appendChild(fill);
    progWrap.appendChild(track);
    player.appendChild(progWrap);

    var controls = make('div', 'story-controls');
    var leftBtns = make('div', 'story-btn-group');
    var playBtn = btn('▶ Play', 's-ctrl primary', togglePlay);
    var prevBtn = btn('‹ Prev', 's-ctrl', function () { endingScene = null; goToScene(Math.max(0, sceneIdx - 1)); });
    var nextBtn = btn('Next ›', 's-ctrl', function () {
      if (sceneIdx < st.scenes.length - 1) goToScene(sceneIdx + 1);
      else showDecision();
    });
    var replayBtn = btn('↻ Replay', 's-ctrl', function () {
      endingScene = null;
      pickedChoice = '';
      clearPanel();
      goToScene(0);
      startPlay();
    });
    leftBtns.appendChild(playBtn);
    leftBtns.appendChild(prevBtn);
    leftBtns.appendChild(nextBtn);
    leftBtns.appendChild(replayBtn);

    var rightBtns = make('div', 'story-btn-group');
    var subBtn = btn(subsOn ? 'CC On' : 'CC Off', 's-ctrl', function () {
      subsOn = !subsOn;
      subBtn.textContent = subsOn ? 'CC On' : 'CC Off';
      subBtn.setAttribute('aria-pressed', subsOn ? 'true' : 'false');
      subs.className = 'story-subtitles' + (subsOn ? '' : ' is-hidden');
    });
    subBtn.setAttribute('aria-pressed', subsOn ? 'true' : 'false');
    var timeTxt = make('span', 'story-time', '0:00 / ' + fmtTime(totalDur(st)));
    rightBtns.appendChild(subBtn);
    rightBtns.appendChild(timeTxt);

    controls.appendChild(leftBtns);
    controls.appendChild(rightBtns);
    player.appendChild(controls);

    var below = make('div', 'story-choice-panel');
    box.appendChild(player);
    box.appendChild(below);

    var tot = totalDur(st);

    function clearPanel() { below.textContent = ''; }

    function setSubtitle(speaker, text) {
      subs.textContent = '';
      var sp = make('span', 'story-speaker', speaker + ':');
      subs.appendChild(sp);
      subs.appendChild(document.createTextNode(text));
    }

    function paintScene(sc, fade) {
      scenePill.textContent = sc.label;
      setSubtitle(sc.speaker, sc.text);
      var oldSvg = stage.querySelector('svg');
      if (fade && oldSvg) {
        oldSvg.classList.add('is-fading');
        setTimeout(function () {
          var prevSubs = subs;
          stage.innerHTML = sc.render();
          stage.appendChild(prevSubs);
        }, 180);
      } else {
        var keep = subs;
        stage.innerHTML = sc.render();
        stage.appendChild(keep);
      }
    }

    function updateProgressUI() {
      var pct = Math.min(100, (elapsed / tot) * 100);
      fill.style.width = pct + '%';
      track.setAttribute('aria-valuenow', String(Math.round(elapsed)));
      timeTxt.textContent = fmtTime(elapsed) + ' / ' + fmtTime(tot);
    }

    function goToScene(idx) {
      sceneIdx = idx;
      elapsed = sceneOffset(st, idx);
      paintScene(st.scenes[idx], true);
      updateProgressUI();
      clearPanel();
    }

    function startPlay() {
      if (endingScene) {
        endingScene = null;
        elapsed = 0;
        sceneIdx = 0;
        paintScene(st.scenes[0], false);
        clearPanel();
      }
      if (elapsed >= tot) {
        elapsed = 0;
        sceneIdx = 0;
        paintScene(st.scenes[0], false);
      }
      playing = true;
      player.classList.remove('story-paused');
      playBtn.textContent = '⏸ Pause';
      lastTs = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    function pausePlay() {
      stopLoop();
      player.classList.add('story-paused');
      playBtn.textContent = '▶ Play';
    }

    function togglePlay() {
      if (playing) pausePlay();
      else startPlay();
    }

    function tick(now) {
      if (!playing) return;
      var dt = Math.min(0.25, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;
      if (elapsed >= tot) {
        elapsed = tot;
        updateProgressUI();
        pausePlay();
        showDecision();
        return;
      }
      // Advance scene when crossing boundary
      var accum = 0, target = 0;
      for (var i = 0; i < st.scenes.length; i++) {
        accum += st.scenes[i].dur;
        if (elapsed < accum) { target = i; break; }
      }
      if (target !== sceneIdx) {
        sceneIdx = target;
        paintScene(st.scenes[sceneIdx], true);
      }
      updateProgressUI();
      rafId = requestAnimationFrame(tick);
    }

    track.addEventListener('click', function (e) {
      var rect = track.getBoundingClientRect();
      var frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      endingScene = null;
      elapsed = frac * tot;
      var accum = 0, target = 0;
      for (var i = 0; i < st.scenes.length; i++) {
        accum += st.scenes[i].dur;
        if (elapsed < accum) { target = i; break; }
        target = i;
      }
      if (target !== sceneIdx) {
        sceneIdx = target;
        paintScene(st.scenes[sceneIdx], true);
      }
      updateProgressUI();
    });

    function showDecision() {
      clearPanel();
      var card = make('section', 'panel');
      card.appendChild(make('span', 'tag scenario', 'DECISION MOMENT'));
      card.appendChild(make('h3', '', st.decisionPrompt));
      card.appendChild(make('p', '', 'Pick what happens next to see the consequence.'));
      var row = make('div', 'choice stack');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', st.decisionPrompt);
      st.choices.forEach(function (ch) {
        row.appendChild(btn(ch.label, '', function () {
          pickedChoice = ch.outcome;
          endingScene = ch.consequence;
          paintScene(ch.consequence, true);
          player.classList.remove('story-paused');
          showReflection(ch);
        }));
      });
      card.appendChild(row);
      below.appendChild(card);
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function showReflection(ch) {
      clearPanel();
      var card = make('section', 'panel');
      card.appendChild(make('span', 'tag activity', 'REFLECT & SAVE'));
      card.appendChild(make('h3', '', ch.consequence.label));
      card.appendChild(make('p', '', ch.consequence.text));
      var wrap = make('label', 'field', st.reflectionQ);
      var note = make('textarea');
      note.maxLength = 200;
      note.placeholder = 'Optional reflection (no personal details)';
      wrap.appendChild(note);
      card.appendChild(wrap);
      card.appendChild(make('p', 'hint', 'Saved only in this browser to your Progress dashboard.'));
      card.appendChild(btn('Save story & reflection', 'btn', function () {
        var r = A.record('story', st.title, st.area);
        r.entry.choice = pickedChoice;
        r.entry.note = note.value.trim() ? st.reflectionQ + ' ' + note.value.trim() : '';
        var ok = A.storeLog();
        A.renderProgress();
        showComplete(ok);
      }));
      below.appendChild(card);
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function showComplete(ok) {
      clearPanel();
      var card = make('section', 'panel');
      card.appendChild(make('h3', 'act-done-head', 'Story saved to your progress!'));
      if (!ok) card.appendChild(make('p', 'notice', 'Browser storage is blocked, so this will not persist on reload.'));
      var n = A.count(st.title);
      card.appendChild(make('p', '', 'Completed “' + st.title + '” (' + n + (n > 1 ? ' times' : ' time') + ').'));
      var prac = A.practiceCard(st.area, st.whyPractice);
      if (prac) {
        var slot = make('div', 'act-practice-slot');
        slot.appendChild(make('label', '', 'Turn this story into practice'));
        slot.appendChild(prac);
        card.appendChild(slot);
      }
      var see = make('a', 'btn', 'See my progress');
      see.href = '#progress';
      card.appendChild(see);
      card.appendChild(btn('Watch another story', 'btn secondary', function () {
        location.hash = '#activities';
      }));
      below.appendChild(card);
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    paintScene(st.scenes[0], false);
    updateProgressUI();
    startPlay();
  }

  var prevOnView = window.onView;
  window.onView = function (view) {
    if (prevOnView) prevOnView(view);
    if (view !== 'story') stopLoop();
    if (view === 'activities') renderList();
    if (view === 'story') {
      if (activeStory) openPlayer(activeStory);
      else location.hash = '#activities';
    }
  };

  window.ActBridgeStories = { render: renderList };
  renderList();
  var start = location.hash.slice(1);
  if (start === 'activities' || start === 'story') window.onView(start);
})();
