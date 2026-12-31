// Situation-based Reflection Check (strictly inside Activities -> Reflection Activities,
// NEVER inside Games / Play & Explore). Adapted from ActBridge's core growth concepts.
// Uses shared helpers from window.ActBridge and saves to actbridge.log.v1 as kind: 'quiz'.
(function () {
  var A = window.ActBridge;
  if (!A) return;
  var make = A.make, btn = A.btn;
  function $(id) { return document.getElementById(id); }

  var QUESTIONS = [
    {
      area: 'starting',
      prompt: 'You have a large assignment due later this week. What is the most useful first move?',
      options: [
        'Break it into one 2-minute step you can begin right now.',
        'Keep thinking about the whole task until you feel ready.',
        'Wait until the deadline feels urgent.'
      ],
      best: 0,
      feedback: 'Action usually comes before motivation. A tiny, clear first step removes the friction of starting.'
    },
    {
      area: 'distraction',
      prompt: 'Notifications keep pulling you away mid-study. What helps most first?',
      options: [
        'Identify the trigger and silence or move the phone for one block.',
        'Promise yourself to try harder while leaving alerts on.',
        'Assume you just lack willpower.'
      ],
      best: 0,
      feedback: 'Changing your environment beats fighting temptation with willpower every few minutes.'
    },
    {
      area: 'consistency',
      prompt: 'You missed a planned habit yesterday. What is the most constructive response?',
      options: [
        'Restart with one realistic step today.',
        'Give up on the plan for the rest of the week.',
        'Double up and try to do everything you missed at once.'
      ],
      best: 0,
      feedback: 'Consistency grows from coming back quickly without needing a perfect streak.'
    },
    {
      area: 'time',
      prompt: 'Your study schedule keeps failing because it doesn’t fit your real energy. What should change?',
      options: [
        'Shift the hard task to a realistic peak-energy window.',
        'Keep copying the same strict schedule again.',
        'Pack even more tasks into the evening slot.'
      ],
      best: 0,
      feedback: 'A useful plan fits the time and energy you actually have, not an idealised day.'
    },
    {
      area: 'focus',
      prompt: 'After finishing one small step, what helps carry momentum forward?',
      options: [
        'Notice what helped and choose the next manageable step.',
        'Jump straight into a massive 4-hour session.',
        'Ignore the win and move on immediately.'
      ],
      best: 0,
      feedback: 'Brief reflection reinforces what worked so repeating it feels easier next time.'
    }
  ];

  function openQuiz() {
    var box = $('quizBox');
    if (!box) return;
    var idx = 0, score = 0, answered = false, areaHits = {};

    function draw() {
      box.textContent = '';
      var p = make('section', 'panel');
      var q = QUESTIONS[idx];
      var row = make('div', 'badge-row');
      row.appendChild(make('span', 'tag awareness', 'REFLECTION CHECK'));
      row.appendChild(make('span', 'tag area', 'Question ' + (idx + 1) + ' of ' + QUESTIONS.length));
      p.appendChild(row);

      var prog = make('div', 'quiz-progress');
      var fill = make('i');
      fill.style.width = ((idx / QUESTIONS.length) * 100) + '%';
      prog.appendChild(fill);
      p.appendChild(prog);

      p.appendChild(make('h2', '', q.prompt));
      var opts = make('div', 'choice stack');
      opts.style.marginTop = '14px';
      var fb = make('div', 'quiz-feedback'); fb.hidden = true;
      var nextBtn = btn(idx === QUESTIONS.length - 1 ? 'See summary & reflect' : 'Next question', 'btn', function () {
        if (idx < QUESTIONS.length - 1) { idx++; answered = false; draw(); }
        else showSummary();
      });
      nextBtn.hidden = true;

      q.options.forEach(function (optText, oi) {
        var b = btn(optText, '', function () {
          if (answered) return;
          answered = true;
          var correct = oi === q.best;
          if (correct) score++;
          else areaHits[q.area] = (areaHits[q.area] || 0) + 1;
          Array.prototype.forEach.call(opts.children, function (c, ci) {
            c.disabled = true;
            if (ci === q.best) c.classList.add('is-correct');
            else if (ci === oi && !correct) c.classList.add('is-wrong');
          });
          fb.className = 'quiz-feedback' + (correct ? '' : ' warn');
          fb.textContent = (correct ? 'Spot on. ' : 'Worth noticing: ') + q.feedback;
          fb.hidden = false;
          nextBtn.hidden = false;
        });
        opts.appendChild(b);
      });

      p.appendChild(opts);
      p.appendChild(fb);
      p.appendChild(nextBtn);
      box.appendChild(p);
    }

    function showSummary() {
      box.textContent = '';
      var p = make('section', 'panel accent');
      p.appendChild(make('span', 'tag awareness', 'CHECK COMPLETE'));
      p.appendChild(make('h2', '', 'You aligned on ' + score + ' of ' + QUESTIONS.length + ' situations'));
      var focusArea = Object.keys(areaHits)[0] || 'starting';
      p.appendChild(make('p', '', score === QUESTIONS.length
        ? 'You already spot the patterns that close the knowing-doing gap. Now turn one insight into action.'
        : 'Great self-awareness check! Notice which situation surprised you most and try its matched practice below.'));

      var wrap = make('label', 'field', 'Quick reflection: Which habit could help you most this week?');
      var ta = make('textarea'); ta.maxLength = 200; ta.placeholder = 'Optional note (no personal details)';
      wrap.appendChild(ta); p.appendChild(wrap);

      p.appendChild(btn('Save result & see practice', 'btn', function () {
        var r = A.record('quiz', 'Situation Reflection Check', focusArea);
        r.entry.choice = score + '/' + QUESTIONS.length + ' aligned';
        r.entry.note = ta.value.trim();
        A.storeLog();
        A.renderProgress();
        if (A.refreshDashboard) A.refreshDashboard();
        showDone(focusArea);
      }));
      box.appendChild(p);
    }

    function showDone(areaKey) {
      box.textContent = '';
      var p = make('section', 'panel');
      p.appendChild(make('h2', 'act-done-head', 'Saved to your Progress!'));
      var prac = A.practiceCard(areaKey, 'Suggested practice based on your check:');
      if (prac) {
        var slot = make('div', 'act-practice-slot');
        slot.appendChild(prac);
        p.appendChild(slot);
      }
      var see = make('a', 'btn', 'View analytics');
      see.href = '#progress';
      p.appendChild(see);
      p.appendChild(btn('Retake check', 'btn secondary', function () { idx = 0; score = 0; answered = false; areaHits = {}; draw(); }));
      box.appendChild(p);
    }

    draw();
  }

  var prev = window.onView;
  window.onView = function (view) {
    if (prev) prev(view);
    if (view === 'quiz') openQuiz();
  };

  window.ActBridgeQuiz = { render: function () {}, open: openQuiz };
})();
