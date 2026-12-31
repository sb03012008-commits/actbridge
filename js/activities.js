// Interactive Activity Section (no external dependencies).
// Covers: interactive challenges, real-life scenarios, self-awareness activities,
// decision-making exercises, and post-activity reflection linked to practices.
// Uses shared helpers from window.ActBridge (js/app.js).
(function () {
  var A = window.ActBridge;
  if (!A) return;
  var make = A.make, btn = A.btn, current = null, timer = null, typeFilter = 'all';

  var TYPE_META = {
    'Challenge': 'challenge',
    'Real-life scenario': 'scenario',
    'Self-awareness': 'awareness',
    'Decision-making': 'decision'
  };
  var FILTER_TYPES = ['all', 'Challenge', 'Real-life scenario', 'Self-awareness', 'Decision-making'];

  function $(id) { return document.getElementById(id); }

  function slider(p, label, value, min, max, unit) {
    var wrap = make('label', 'field');
    var head = make('span', 'slider-head');
    head.appendChild(make('span', '', label));
    var val = make('span', 'slider-val', value + (unit || ''));
    head.appendChild(val);
    var e = make('input');
    e.type = 'range';
    e.min = min == null ? 0 : min;
    e.max = max == null ? 10 : max;
    e.value = value;
    e.addEventListener('input', function () {
      val.textContent = e.value + (unit || '');
    });
    wrap.appendChild(head);
    wrap.appendChild(e);
    p.appendChild(wrap);
    e.setValText = function (t) { val.textContent = t; };
    return e;
  }

  function bar(p, label, pct, cls) {
    var track = make('div', 'act-bar-track');
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', label);
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.setAttribute('aria-valuenow', String(Math.round(pct)));
    var fill = make('div', 'act-bar-fill' + (cls ? ' ' + cls : ''));
    fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
    track.appendChild(fill);
    p.appendChild(track);
    return {
      set: function (nextPct, nextCls) {
        var clamped = Math.max(0, Math.min(100, nextPct));
        track.setAttribute('aria-valuenow', String(Math.round(clamped)));
        fill.style.width = clamped + '%';
        fill.className = 'act-bar-fill' + (nextCls ? ' ' + nextCls : '');
      }
    };
  }

  function live(p) {
    var e = make('p', 'notice');
    e.setAttribute('role', 'status');
    e.setAttribute('aria-live', 'polite');
    e.style.marginTop = '12px';
    p.appendChild(e);
    return e;
  }

  function clearTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  var LIST = [
    {
      id: 'launch',
      title: 'Two-minute launch',
      type: 'Challenge',
      area: 'starting',
      desc: 'Shrink a task you are avoiding down to two minutes, then hold to launch.',
      whyPractice: 'Why this practice: a concrete cue makes your next start automatic.',
      q: ['How easy did starting feel?', 'How ready are you to keep going?'],
      build: function (p, done) {
        p.appendChild(make('p', '', 'Think of one task you are putting off. Drag the slider until its first step feels easy enough to begin right now.'));
        var size = slider(p, 'Size of the first step', 60, 2, 60, ' min');
        var sizeBar = bar(p, 'Task size', 100);
        var out = live(p);
        var go = btn('Hold to launch', 'btn', function () {});
        go.style.touchAction = 'none';
        go.style.userSelect = 'none';
        var powerBar = bar(p, 'Launch power', 0);
        var hint = make('p', 'hint', 'Hold the button (or hold Space/Enter) for 1.5 seconds once the step is 2 min.');
        var held = null, n = 0;

        function show() {
          var m = +size.value;
          sizeBar.set(m / 0.6, m > 20 ? 'warn' : '');
          out.textContent = m + ' minutes. ' + (m > 20 ? 'That feels heavy. Shrink it.' : m > 2 ? 'Lighter. Can it be smaller?' : 'Small enough. Hold the button to launch.');
          go.disabled = m > 2;
        }
        function release() {
          if (held) { clearInterval(held); held = null; }
          n = 0;
          powerBar.set(0);
        }
        function launch() {
          var end = Date.now() + 120000;
          go.hidden = true;
          hint.hidden = true;
          size.disabled = true;
          powerBar.set(100);
          var finishBtn = btn('I did my step', 'btn', function () {
            clearTimer();
            done('Shrank a task to two minutes and started');
          });
          p.appendChild(finishBtn);
          timer = setInterval(function () {
            var left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
            powerBar.set((120 - left) / 1.2);
            out.textContent = left ? left + ' seconds left. Do only your first step.' : 'Time’s up. You started.';
            if (!left) clearTimer();
          }, 250);
          out.textContent = '120 seconds left. Do only your first step.';
        }
        function press() {
          if (held || go.disabled) return;
          held = setInterval(function () {
            n++;
            powerBar.set((n / 15) * 100);
            if (n >= 15) { release(); launch(); }
          }, 100);
          timer = held;
        }

        go.addEventListener('pointerdown', press);
        ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach(function (ev) {
          go.addEventListener(ev, release);
        });
        go.addEventListener('keydown', function (e) {
          if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); }
        });
        go.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        size.addEventListener('input', show);
        p.appendChild(go);
        p.appendChild(hint);
        show();
      }
    },
    {
      id: 'beat-scroll',
      title: 'Beat the scroll',
      type: 'Challenge',
      area: 'distraction',
      desc: 'Catch the urge to check your phone and ride it out with a short breathing pause.',
      whyPractice: 'Why this practice: pausing briefly helps you notice distraction before acting on it.',
      q: ['How well did pausing interrupt the urge?', 'How likely are you to try this next time you reach for your phone?'],
      build: function (p, done) {
        p.appendChild(make('p', '', 'Before opening a distracting app, rate the urge and pick what triggered it.'));
        var before = slider(p, 'Urge to scroll right now', 6, 0, 10, '/10');
        var triggers = ['Bored', 'Stressed', 'Stuck on work', 'Just habit'];
        var picked = '';
        p.appendChild(make('label', 'field', 'What triggered the urge?'));
        var trigRow = make('div', 'choice');
        trigRow.setAttribute('role', 'group');
        trigRow.setAttribute('aria-label', 'What triggered the urge?');
        A.choices(trigRow, triggers, function (n, text) {
          picked = text;
          startBtn.disabled = false;
        });
        p.appendChild(trigRow);

        var ring = make('div', 'breath-ring');
        var ringText = make('span', '', 'Ready');
        ring.appendChild(ringText);
        p.appendChild(ring);
        var status = live(p);
        status.textContent = 'Pick a trigger above to begin a 12-second pause (3 slow breaths).';

        var startBtn = btn('Start 12-second pause', 'btn', startPause);
        startBtn.disabled = true;
        p.appendChild(startBtn);

        function startPause() {
          startBtn.hidden = true;
          before.disabled = true;
          Array.prototype.forEach.call(trigRow.children, function (c) { c.disabled = true; });
          var total = 12, startAt = Date.now();
          timer = setInterval(function () {
            var elapsed = Math.min(total, (Date.now() - startAt) / 1000);
            var left = Math.max(0, Math.ceil(total - elapsed));
            var phase = Math.floor(elapsed / 2) % 2; // 2s in, 2s out × 3 cycles
            ring.style.setProperty('--p', ((elapsed / total) * 100) + '%');
            ring.className = 'breath-ring ' + (phase === 0 ? 'inhale' : 'exhale');
            ringText.textContent = left ? (phase === 0 ? 'Breathe in' : 'Breathe out') : 'Done';
            status.textContent = left ? left + 's left. Notice the urge without opening the app.' : 'Pause complete. Check your urge now.';
            if (elapsed >= total) {
              clearTimer();
              askAfter();
            }
          }, 150);
          ring.className = 'breath-ring inhale';
          ringText.textContent = 'Breathe in';
          status.textContent = '12s left. Notice the urge without opening the app.';
        }

        function askAfter() {
          var after = slider(p, 'Urge to scroll after pausing', Math.max(0, +before.value - 2), 0, 10, '/10');
          p.appendChild(btn('Compare and reflect', 'btn', function () {
            var diff = +before.value - +after.value;
            var outcome = diff > 0 ? 'dropped by ' + diff : diff === 0 ? 'stayed steady' : 'rose slightly';
            done('Trigger: ' + picked + ' · Urge ' + before.value + '/10 → ' + after.value + '/10 (' + outcome + ')');
          }));
        }
      }
    },
    {
      id: 'message',
      title: 'The group project message',
      type: 'Real-life scenario',
      area: 'procrastination',
      desc: 'You are late with your part. Tune your reply to rebuild trust.',
      whyPractice: 'Why this practice: naming what you feel makes honest, early check-ins easier.',
      q: ['How comfortable would you be sending this?', 'How likely are you to update someone early next time?'],
      build: function (p, done) {
        p.appendChild(make('p', '', 'It is 9 pm. Your teammate texts: “Is your part ready? We submit tomorrow.” You have not started. Slide each control to shape your reply.'));
        var rows = [
          ['Honesty', ['Almost done!', 'I’m a bit behind.', 'Honestly, I haven’t started yet.']],
          ['Clear timing', ['You’ll get it soon.', 'I’ll send it tonight.', 'I’ll send a draft by 11 pm.']],
          ['Teamwork', ['Don’t worry.', 'Sorry about this.', 'Can you check it at 8 am?']]
        ];
        var s = rows.map(function (r) {
          var e = slider(p, r[0], 0, 0, 2, '');
          e.setValText('Low');
          return e;
        });
        var levels = ['Low', 'Medium', 'High'];
        var bubble = live(p);
        var trustBar = bar(p, 'Teammate trust', 0);
        var mood = make('p', 'meta');
        p.appendChild(mood);
        var score = 0;

        function show() {
          score = 0;
          bubble.textContent = '“' + s.map(function (x, i) {
            var v = +x.value;
            score += v;
            x.setValText(levels[v]);
            return rows[i][1][v];
          }).join(' ') + '”';
          trustBar.set((score / 6) * 100, score < 3 ? 'danger' : score < 5 ? 'warn' : '');
          mood.textContent = score < 3 ? 'Teammate: worried. They cannot plan around this.'
            : score < 5 ? 'Teammate: unsure what happens next.'
            : 'Teammate: relieved. Now there is a clear plan.';
        }
        s.forEach(function (x) { x.addEventListener('input', show); });
        show();
        p.appendChild(btn('Send reply', 'btn', function () {
          done(score < 3 ? 'Sent a vague reply (trust ' + score + '/6)'
            : score < 5 ? 'Sent a partial update (trust ' + score + '/6)'
            : 'Sent a clear, honest update (trust ' + score + '/6)');
        }));
      }
    },
    {
      id: 'weekend-crunch',
      title: 'Weekend deadline crunch',
      type: 'Real-life scenario',
      area: 'time',
      desc: 'You have 10 free hours for a deadline, a friend’s dinner, and rest. Balance them.',
      whyPractice: 'Why this practice: planning priorities ahead prevents last-minute trade-offs.',
      q: ['How realistic feels your split for a real weekend?', 'How confident are you saying no when hours run out?'],
      build: function (p, done) {
        p.appendChild(make('p', '', 'It is Friday evening. You have 10 free hours before Monday’s deadline, a friend’s birthday dinner, and sleep to catch up on. Allocate your hours.'));
        var budget = 10;
        var a = slider(p, 'Assignment due Monday', 4, 0, 8, ' h');
        var b = slider(p, 'Friend’s birthday dinner', 3, 0, 6, ' h');
        var c = slider(p, 'Rest & recovery sleep', 3, 0, 8, ' h');
        var meter = bar(p, 'Hours used', 100);
        var out = live(p);
        var submit = btn('Lock in my plan', 'btn', function () {
          var va = +a.value, vb = +b.value, vc = +c.value;
          var verdict = vc < 2 ? 'Low rest — burnout risk'
            : va < 3 ? 'Light study — deadline risk'
            : vb === 0 ? 'Skipped social time completely'
            : 'Balanced plan';
          done(verdict + ' (' + va + 'h work · ' + vb + 'h social · ' + vc + 'h rest)');
        });

        function show() {
          var total = +a.value + +b.value + +c.value;
          var rem = budget - total;
          meter.set((total / budget) * 100, total > budget ? 'danger' : rem > 2 ? 'warn' : '');
          if (total > budget) {
            out.textContent = total + '/10 hours used — ' + Math.abs(rem) + ' h over budget. Trim a slider before locking in.';
            submit.disabled = true;
          } else if (total === 0) {
            out.textContent = '0/10 hours planned. Drag sliders to allocate your weekend.';
            submit.disabled = true;
          } else {
            out.textContent = total + '/10 hours used (' + rem + ' h buffer remaining).' + (+c.value < 2 ? ' Warning: under 2 h rest will hurt focus.' : '');
            submit.disabled = false;
          }
        }
        [a, b, c].forEach(function (x) { x.addEventListener('input', show); });
        show();
        p.appendChild(submit);
      }
    },
    {
      id: 'energy',
      title: 'Your energy map',
      type: 'Self-awareness',
      area: 'time',
      desc: 'Spot your peak time of day for hard work and your low time for easy chores.',
      whyPractice: 'Why this practice: tracking daily patterns helps you match tasks to your energy.',
      q: ['How well do you protect your best time now?', 'How likely are you to use this map tomorrow?'],
      build: function (p, done) {
        p.appendChild(make('p', '', 'Slide each time of day to match your energy on a normal day.'));
        var names = ['Morning', 'Afternoon', 'Evening', 'Night'];
        var s = names.map(function (n) { return slider(p, n + ' energy', 5, 0, 10, '/10'); });
        var chart = make('div', 'energy-bars');
        chart.setAttribute('aria-hidden', 'true');
        var cols = names.map(function (n) {
          var d = make('div');
          var i = make('i');
          d.appendChild(i);
          d.appendChild(make('span', '', n.slice(0, 3)));
          chart.appendChild(d);
          return i;
        });
        p.appendChild(chart);
        var out = live(p);
        var best = '', worst = '';
        var keepBtn = btn('Keep this map', 'btn', function () {
          if (!best) return;
          done('Peak: ' + best + ' · Low: ' + worst);
        });

        function show() {
          var v = s.map(function (x) { return +x.value; });
          var hi = Math.max.apply(null, v), lo = Math.min.apply(null, v);
          best = hi === lo ? '' : names[v.indexOf(hi)];
          worst = hi === lo ? '' : names[v.indexOf(lo)];
          cols.forEach(function (barEl, idx) {
            barEl.style.height = Math.max(4, v[idx] * 8.5) + 'px';
            barEl.className = best && v[idx] === hi ? 'peak' : '';
          });
          out.textContent = best
            ? best + ' (' + hi + '/10): save for your hardest task. ' + worst + ' (' + lo + '/10): keep for easy chores.'
            : 'All times look equal right now. Drag at least one slider to match your normal day.';
          keepBtn.disabled = !best;
        }
        s.forEach(function (x) { x.addEventListener('input', show); });
        show();
        p.appendChild(keepBtn);
      }
    },
    {
      id: 'weigh',
      title: 'Weigh it up',
      type: 'Decision-making',
      area: 'focus',
      desc: 'It is the night before a test. Weigh study late against getting sleep.',
      whyPractice: 'Why this practice: slowing down helps you choose with intention instead of stress.',
      q: ['How much does the result match your gut?', 'How confident are you in your choice?'],
      build: function (p, done) {
        p.appendChild(make('p', '', 'Drag each slider to show how strongly that reason matters to you tonight.'));
        var reasons = [
          ['Study: topics still to cover', 0],
          ['Study: I will feel more prepared', 0],
          ['Sleep: better memory and focus tomorrow', 1],
          ['Sleep: I am already tired', 1]
        ];
        var s = reasons.map(function (r) { return slider(p, r[0], 5, 0, 10, '/10'); });
        var ends = make('div', 'act-scale-ends');
        ends.appendChild(make('span', '', '← Study late'));
        ends.appendChild(make('span', '', 'Sleep →'));
        p.appendChild(ends);
        var beam = bar(p, 'Balance between study and sleep', 50);
        var out = live(p);
        var result = '';

        function show() {
          var t = [0, 0];
          s.forEach(function (x, i) { t[reasons[i][1]] += +x.value; });
          var pct = (t[0] + t[1]) ? (t[1] / (t[0] + t[1])) * 100 : 50;
          beam.set(pct);
          result = t[0] === t[1] ? 'Evenly balanced' : 'Leaning: ' + (t[1] > t[0] ? 'sleep' : 'study');
          out.textContent = 'Study ' + t[0] + ' vs Sleep ' + t[1] + '. ' + result + '.';
        }
        s.forEach(function (x) { x.addEventListener('input', show); });
        show();
        p.appendChild(btn('I have decided', 'btn', function () {
          done(result);
        }));
      }
    }
  ];

  function screen(title) {
    clearTimer();
    var box = $('challengeBox');
    box.textContent = '';
    var p = make('section', 'panel');
    box.appendChild(p);
    var h = make('h2', '', title);
    h.tabIndex = -1;
    p.appendChild(h);
    window.scrollTo(0, 0);
    h.focus({ preventScroll: true });
    return p;
  }

  function open(x) {
    var p = screen(x.title);
    var tags = make('div');
    tags.appendChild(make('span', 'tag ' + (TYPE_META[x.type] || 'activity'), x.type));
    var areaName = A.areaLabel(x.area);
    if (areaName) tags.appendChild(make('span', 'tag area', areaName));
    p.appendChild(tags);
    x.build(p, function (result) { reflect(x, result); });
  }

  function reflect(x, result) {
    var p = screen('Reflect on what you tried');
    p.appendChild(make('p', 'notice', result));
    var answers = x.q.map(function (q) {
      var e = slider(p, q, 5, 0, 10, '/10');
      var ends = make('div', 'act-scale-ends');
      ends.appendChild(make('span', '', 'Not at all'));
      ends.appendChild(make('span', '', 'Very much'));
      p.appendChild(ends);
      return e;
    });
    var noteWrap = make('label', 'field', 'Optional takeaway (no personal details)');
    var note = make('textarea');
    note.maxLength = 200;
    note.placeholder = 'One thing you noticed or want to try next time';
    noteWrap.appendChild(note);
    p.appendChild(noteWrap);
    p.appendChild(make('p', 'hint', 'Saved only in this browser.'));

    p.appendChild(btn('Save to my progress', 'btn', function () {
      var r = A.record('activity', x.title, x.area);
      r.entry.choice = result;
      var ratingText = x.q.map(function (q, i) { return q + ' ' + answers[i].value + '/10'; }).join(' | ');
      var extra = note.value.trim();
      r.entry.note = extra ? ratingText + ' — Note: ' + extra : ratingText;
      var saved = A.storeLog();
      A.renderProgress();
      showSaved(x, result, saved);
    }));
    p.appendChild(btn('Back to Activities', 'btn secondary', function () {
      location.hash = '#activities';
    }));
  }

  function showSaved(x, result, saved) {
    var p = screen('Well done, that’s recorded.');
    p.querySelector('h2').className = 'act-done-head';
    if (!saved) {
      p.appendChild(make('p', 'notice', 'This browser blocked saving, so this entry will be lost on reload.'));
    }
    var n = A.count(x.title);
    p.appendChild(make('p', '', 'Saved “' + x.title + '” (' + n + (n > 1 ? ' completions total' : ' completion') + ').'));
    p.appendChild(make('p', 'meta', result));

    var prac = A.practiceCard(x.area, x.whyPractice);
    if (prac) {
      var slot = make('div', 'act-practice-slot');
      slot.appendChild(make('label', '', 'Suggested follow-up practice'));
      slot.appendChild(prac);
      p.appendChild(slot);
    }

    var see = make('a', 'btn', 'See my progress');
    see.href = '#progress';
    p.appendChild(see);
    var again = btn('Try this again', 'btn secondary', function () { open(x); });
    p.appendChild(again);
    var back = make('a', 'btn secondary', 'Explore more activities');
    back.href = '#activities';
    p.appendChild(back);
  }

  function buildCard(x, artKind, pill) {
    var d = make('div', 'item');
    if (A.artSVG) d.appendChild(A.artSVG(artKind, x.area, pill || x.type));
    var body = make('div', 'item-body');
    var tags = make('div', 'badge-row');
    tags.appendChild(make('span', 'tag ' + (TYPE_META[x.type] || 'activity'), x.type));
    var areaName = A.areaLabel(x.area);
    if (areaName) tags.appendChild(make('span', 'tag area', areaName));
    body.appendChild(tags);
    body.appendChild(make('h3', '', x.title));
    body.appendChild(make('p', '', x.desc));
    var n = A.count(x.title);
    if (n) body.appendChild(make('p', 'meta', '✓ Done ' + n + (n > 1 ? ' times' : ' time')));
    body.appendChild(make('div', 'item-spacer'));
    body.appendChild(btn('Try it', 'btn small', function () {
      current = x;
      location.hash = '#challenge';
    }));
    d.appendChild(body);
    return d;
  }

  function list() {
    var areaSel = $('activitiesArea');
    var areaPick = areaSel ? areaSel.value : '';

    var scenEl = $('scenariosList');
    var expEl = $('experimentsList');
    var refEl = $('reflectionsList');

    if (scenEl) {
      scenEl.textContent = '';
      // Include Distraction Discovery simulation card inside Real-life Scenarios
      if (!areaPick || areaPick === 'distraction') {
        var disc = make('div', 'item');
        if (A.artSVG) disc.appendChild(A.artSVG('scenario', 'distraction', '3 min sim'));
        var db = make('div', 'item-body');
        var dtags = make('div', 'badge-row');
        dtags.appendChild(make('span', 'tag scenario', 'SIMULATION'));
        dtags.appendChild(make('span', 'tag area', 'Distraction'));
        db.appendChild(dtags);
        db.appendChild(make('h3', '', 'Distraction discovery'));
        db.appendChild(make('p', '', 'Make a real choice, reflect on what drove it, and get a matched practice.'));
        db.appendChild(make('div', 'item-spacer'));
        var da = make('a', 'btn small', 'Start scenario');
        da.href = '#discover';
        db.appendChild(da);
        disc.appendChild(db);
        scenEl.appendChild(disc);
      }
      LIST.filter(function (x) { return x.type === 'Real-life scenario' && (!areaPick || x.area === areaPick); })
        .forEach(function (x) { scenEl.appendChild(buildCard(x, 'scenario', '3 min')); });
      if (!scenEl.children.length) scenEl.appendChild(make('div', 'empty', 'No real-life scenarios match this area.'));
    }

    if (expEl) {
      expEl.textContent = '';
      LIST.filter(function (x) { return x.type === 'Challenge' && (!areaPick || x.area === areaPick); })
        .forEach(function (x) { expEl.appendChild(buildCard(x, 'activity', '2 min')); });
    }

    if (refEl) {
      refEl.textContent = '';
      LIST.filter(function (x) { return (x.type === 'Self-awareness' || x.type === 'Decision-making') && (!areaPick || x.area === areaPick); })
        .forEach(function (x) { refEl.appendChild(buildCard(x, 'reflection', '2–3 min')); });

      // Situation Reflection Check (quiz.js) lives strictly under Reflection Activities
      var qc = make('div', 'item');
      if (A.artSVG) qc.appendChild(A.artSVG('quiz', 'habits', '5 situations'));
      var qb = make('div', 'item-body');
      var qtags = make('div', 'badge-row');
      qtags.appendChild(make('span', 'tag awareness', 'REFLECTION CHECK'));
      qtags.appendChild(make('span', 'tag area', 'Self-awareness'));
      qb.appendChild(qtags);
      qb.appendChild(make('h3', '', 'Situation Reflection Check'));
      qb.appendChild(make('p', '', 'Walk through 5 everyday moments with instant feedback and matched practice ideas.'));
      var qn = A.count('Situation Reflection Check');
      if (qn) qb.appendChild(make('p', 'meta', '✓ Completed ' + qn + (qn > 1 ? ' times' : ' time')));
      qb.appendChild(make('div', 'item-spacer'));
      var qa = make('a', 'btn small', 'Start check');
      qa.href = '#quiz';
      qb.appendChild(qa);
      qc.appendChild(qb);
      refEl.appendChild(qc);
    }
  }

  function renderFilterBar() {}

  var areaSel = $('activitiesArea');
  if (areaSel) areaSel.addEventListener('change', list);

  var previous = window.onView;
  window.onView = function (view) {
    if (previous) previous(view);
    clearTimer();
    if (view === 'activities') list();
    if (view === 'challenge') {
      if (current) open(current);
      else if (!$('challengeBox').firstChild) location.hash = '#activities';
    }
  };

  window.ActBridgeActivities = { render: list };
  list();
})();
