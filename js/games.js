// Playable Mini-Games Section — STRICTLY NO MCQs / NO quiz-style questions.
// Every game uses real interactive controls (mouse, touch, and keyboard),
// start screen, live gameplay, levels, score/progress tracking, win screen, replay,
// and saves completions to ActBridge Progress (actbridge.log.v1).
(function () {
  var A = window.ActBridge;
  if (!A) return;
  var make = A.make, btn = A.btn;
  function $(id) { return document.getElementById(id); }

  var activeGame = null;
  var cleanupActive = null;

  function stopGame() {
    if (cleanupActive) {
      cleanupActive();
      cleanupActive = null;
    }
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    // guarantee it isn't already identical to original order
    if (a.length > 1 && a.every(function (v, idx) { return v === arr[idx]; })) {
      var tmp = a[0]; a[0] = a[1]; a[1] = tmp;
    }
    return a;
  }

  function showStartScreen(box, game, onStart) {
    box.textContent = '';
    var p = make('section', 'panel');
    var tags = make('div', 'story-badge-row');
    tags.appendChild(make('span', 'tag challenge', game.mechanic));
    var areaName = A.areaLabel(game.area);
    if (areaName) tags.appendChild(make('span', 'tag area', areaName));
    p.appendChild(tags);
    p.appendChild(make('h2', '', game.title));
    p.appendChild(make('p', '', game.desc));
    p.appendChild(make('p', 'notice', game.how));
    var n = A.count(game.title);
    if (n) p.appendChild(make('p', 'meta', '✓ Completed ' + n + (n > 1 ? ' times' : ' time')));
    p.appendChild(btn('Start game', 'btn', onStart));
    box.appendChild(p);
  }

  function showWinScreen(box, game, summary, areaWhy, onReplay) {
    stopGame();
    var r = A.record('game', game.title, game.area);
    r.entry.choice = summary;
    var ok = A.storeLog();
    A.renderProgress();

    box.textContent = '';
    var p = make('section', 'panel');
    p.appendChild(make('h2', 'act-done-head', '🎉 ' + game.title + ' complete!'));
    p.appendChild(make('p', 'notice', summary));
    if (!ok) p.appendChild(make('p', 'meta', 'Browser storage blocked — this result will not persist on reload.'));
    var prac = A.practiceCard(game.area, areaWhy);
    if (prac) {
      var slot = make('div', 'act-practice-slot');
      slot.appendChild(make('label', '', 'Apply what you practiced'));
      slot.appendChild(prac);
      p.appendChild(slot);
    }
    var see = make('a', 'btn', 'See my progress');
    see.href = '#progress';
    p.appendChild(see);
    p.appendChild(btn('Play again', 'btn secondary', onReplay));
    var back = make('a', 'btn secondary', 'Back to Mini-games');
    back.href = '#games';
    p.appendChild(back);
    box.appendChild(p);
  }

  // =========================================================================
  // GAME 1: FOCUS RESCUE (Catch productive tokens, dodge distractions, 3 levels)
  // =========================================================================
  function mountFocusRescue(box, game) {
    var GOOD = ['📝 Notes', '⏱ Timer', '📚 Read', '✅ Draft', '🎯 Plan'];
    var BAD = ['📱 Scroll', '🔔 Ping', '🎬 Clip', '💬 Chat'];
    var GOALS = [60, 140, 240];

    var level = 1, score = 0, combo = 0, lives = 3, px = 50; // % x
    var tokens = [], raf = null, spawnTimer = 0, last = 0, keys = {};
    var running = true;

    box.textContent = '';
    var hud = make('div', 'game-hud');
    var sLvl = make('span', 'game-stat'); sLvl.innerHTML = 'Level <b>1/3</b>';
    var sScore = make('span', 'game-stat'); sScore.innerHTML = 'Score <b>0/60</b>';
    var sCombo = make('span', 'game-stat'); sCombo.innerHTML = 'Streak <b>0</b>';
    var sLives = make('span', 'game-stat'); sLives.innerHTML = 'Focus <b>♥♥♥</b>';
    hud.appendChild(sLvl); hud.appendChild(sScore); hud.appendChild(sCombo); hud.appendChild(sLives);
    box.appendChild(hud);

    var arena = make('div', 'game-stage fr-arena');
    arena.setAttribute('aria-label', 'Focus Rescue playfield');
    arena.appendChild(make('div', 'fr-grid-bg'));
    var player = make('div', 'fr-player', 'FOCUS');
    player.style.left = px + '%';
    arena.appendChild(player);
    box.appendChild(arena);

    var controls = make('div', 'fr-controls');
    var leftBtn = btn('◀ Move left', 'btn secondary small', function () {});
    var rightBtn = btn('Move right ▶', 'btn secondary small', function () {});
    controls.appendChild(leftBtn);
    controls.appendChild(rightBtn);
    box.appendChild(controls);
    box.appendChild(make('p', 'hint', 'Move mouse/finger across the arena, tap buttons, or hold ← / → (A / D).'));

    function updateHud() {
      var goal = GOALS[level - 1];
      sLvl.querySelector('b').textContent = level + '/3';
      sScore.querySelector('b').textContent = score + '/' + goal;
      sCombo.querySelector('b').textContent = combo + (combo >= 3 ? ' 🔥' : '');
      var hearts = '';
      for (var i = 0; i < 3; i++) hearts += i < lives ? '♥' : '♡';
      var lb = sLives.querySelector('b');
      lb.textContent = hearts;
      lb.className = lives === 1 ? 'bad' : lives === 2 ? 'warn' : '';
    }

    function spawnPop(xPct, yPx, text, cls) {
      var pop = make('div', 'fr-pop ' + cls, text);
      pop.style.left = xPct + '%';
      pop.style.top = yPx + 'px';
      arena.appendChild(pop);
      setTimeout(function () { if (pop.parentNode) pop.parentNode.removeChild(pop); }, 720);
    }

    function spawnToken() {
      var isGood = Math.random() < 0.62;
      var list = isGood ? GOOD : BAD;
      var label = list[Math.floor(Math.random() * list.length)];
      var el = make('div', 'fr-token ' + (isGood ? 'good' : 'bad'), label);
      var x = 10 + Math.random() * 80;
      el.style.left = x + '%';
      el.style.top = '-18px';
      arena.appendChild(el);
      tokens.push({
        el: el, x: x, y: -18,
        speed: 88 + level * 28 + Math.random() * 34,
        good: isGood
      });
    }

    function onKeyDown(e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.l = true; e.preventDefault(); }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.r = true; e.preventDefault(); }
    }
    function onKeyUp(e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
    }
    function moveFromClientX(clientX) {
      var rect = arena.getBoundingClientRect();
      if (!rect.width) return;
      px = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
      player.style.left = px + '%';
    }
    function onPointerMove(e) { moveFromClientX(e.clientX); }
    function onPointerDown(e) { moveFromClientX(e.clientX); }

    leftBtn.addEventListener('pointerdown', function () { keys.bl = true; });
    rightBtn.addEventListener('pointerdown', function () { keys.br = true; });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      leftBtn.addEventListener(ev, function () { keys.bl = false; });
      rightBtn.addEventListener(ev, function () { keys.br = false; });
    });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    arena.addEventListener('pointermove', onPointerMove);
    arena.addEventListener('pointerdown', onPointerDown);

    function endFail() {
      running = false;
      stopGame();
      box.textContent = '';
      var p = make('section', 'panel');
      p.appendChild(make('h2', '', 'Distractions broke your focus!'));
      p.appendChild(make('p', 'notice', 'Reached Level ' + level + ' with ' + score + ' points. Notice how faster pings drain focus when you try to catch everything at once.'));
      p.appendChild(btn('Try again', 'btn', function () { mountFocusRescue(box, game); }));
      var back = make('a', 'btn secondary', 'Back to Mini-games');
      back.href = '#games';
      p.appendChild(back);
      box.appendChild(p);
    }

    function step(now) {
      if (!running) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (keys.l || keys.bl) px = Math.max(8, px - dt * 95);
      if (keys.r || keys.br) px = Math.min(92, px + dt * 95);
      player.style.left = px + '%';

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnToken();
        spawnTimer = Math.max(0.48, 1.15 - level * 0.18);
      }

      var h = arena.clientHeight || 340;
      var catchTop = h - 54;
      var catchBottom = h - 10;

      for (var i = tokens.length - 1; i >= 0; i--) {
        var tk = tokens[i];
        tk.y += tk.speed * dt;
        tk.el.style.top = tk.y + 'px';

        var hitX = Math.abs(tk.x - px) < 14;
        var hitY = tk.y >= catchTop && tk.y <= catchBottom;

        if (hitX && hitY) {
          if (tk.good) {
            combo++;
            var pts = 10 + Math.min(10, combo >= 3 ? 5 : 0);
            score += pts;
            spawnPop(tk.x, tk.y - 10, '+' + pts, 'good');
            if (score >= GOALS[level - 1]) {
              if (level < 3) {
                level++;
                spawnPop(50, h * 0.4, 'LEVEL ' + level + '!', 'good');
              } else {
                running = false;
                showWinScreen(
                  box, game,
                  'Cleared all 3 levels · Score ' + score + ' · Focus left ' + lives + '/3',
                  'Why this practice: protecting your space keeps distractions from piling up.',
                  function () { mountFocusRescue(box, game); }
                );
                return;
              }
            }
          } else {
            combo = 0;
            lives--;
            spawnPop(tk.x, tk.y - 10, '-1 Focus', 'bad');
            if (lives <= 0) { endFail(); return; }
          }
          if (tk.el.parentNode) tk.el.parentNode.removeChild(tk.el);
          tokens.splice(i, 1);
          updateHud();
        } else if (tk.y > h + 30) {
          if (tk.el.parentNode) tk.el.parentNode.removeChild(tk.el);
          tokens.splice(i, 1);
        }
      }
      raf = requestAnimationFrame(step);
    }

    cleanupActive = function () {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      arena.removeEventListener('pointermove', onPointerMove);
      arena.removeEventListener('pointerdown', onPointerDown);
    };

    updateHud();
    spawnToken();
    last = performance.now();
    raf = requestAnimationFrame(step);
  }

  // =========================================================================
  // GAME 2: BEAT PROCRASTINATION (Drag-and-drop / tap sequence puzzle, 3 levels)
  // =========================================================================
  function mountBeatProcrastination(box, game) {
    var LEVELS = [
      {
        name: 'Start a Research Essay',
        steps: [
          'Silence phone & clear the desk',
          'Open a blank document & type the title',
          'Write 3 rough section headings',
          'Draft 2 imperfect sentences under heading 1'
        ]
      },
      {
        name: 'Prepare for a Lab Exam',
        steps: [
          'List the 3 highest-priority topics',
          'Pick the easiest topic for a 5-min warm-up',
          'Review key formulas without looking',
          'Test yourself on one past problem',
          'Note the one weak spot to revisit tomorrow'
        ]
      },
      {
        name: 'Rescue a Delayed Group Project',
        steps: [
          'Send a short, honest status text to your team',
          'Split remaining work into 3 clear pieces',
          'Claim the next 15-minute deliverable',
          'Share a rough draft before polishing',
          'Confirm the final review time together'
        ]
      }
    ];
    if (A.getCustomGameLevels) {
      A.getCustomGameLevels().forEach(function (lv) {
        if (lv && lv.name && Array.isArray(lv.steps) && lv.steps.length >= 2) LEVELS.push(lv);
      });
    }

    var lvlIdx = 0, totalMoves = 0;

    function playLevel() {
      var lv = LEVELS[lvlIdx];
      var correct = lv.steps;
      var poolItems = shuffle(correct.map(function (t, i) { return { id: i, text: t }; }));
      var slots = correct.map(function () { return null; });
      var locked = correct.map(function () { return false; });
      var selectedPoolId = null;
      var draggedId = null;
      var moves = 0;

      box.textContent = '';
      var hud = make('div', 'game-hud');
      var hLvl = make('span', 'game-stat'); hLvl.innerHTML = 'Level <b>' + (lvlIdx + 1) + '/' + LEVELS.length + '</b>';
      var hName = make('span', 'game-stat', lv.name);
      var hMoves = make('span', 'game-stat'); hMoves.innerHTML = 'Moves <b>0</b>';
      hud.appendChild(hLvl); hud.appendChild(hName); hud.appendChild(hMoves);
      box.appendChild(hud);

      // Animated stepping-stone character track
      var track = make('div', 'bp-track');
      var stones = make('div', 'bp-stones');
      var walker = make('div', 'bp-walker', '🚶');
      var flag = make('div', 'bp-flag', '🏁');
      var stoneEls = correct.map(function () {
        var st = make('div', 'bp-stone');
        stones.appendChild(st);
        return st;
      });
      track.appendChild(walker);
      track.appendChild(flag);
      track.appendChild(stones);
      box.appendChild(track);

      var msg = make('p', 'notice', 'Drag steps (or tap a step, then tap a numbered slot) into the order that gets you moving.');
      msg.setAttribute('role', 'status');
      box.appendChild(msg);

      var slotWrap = make('div', 'bp-slots');
      box.appendChild(slotWrap);
      var poolLabel = make('label', '', 'Available task steps');
      box.appendChild(poolLabel);
      var poolWrap = make('div', 'bp-pool');
      box.appendChild(poolWrap);

      var checkBtn = btn('Check my sequence', 'btn', checkOrder);
      box.appendChild(checkBtn);

      function updateWalker() {
        var doneCount = locked.filter(Boolean).length;
        stoneEls.forEach(function (st, i) { st.className = 'bp-stone' + (i < doneCount ? ' lit' : ''); });
        var pct = 6 + (doneCount / correct.length) * 86;
        walker.style.left = pct + '%';
        hMoves.querySelector('b').textContent = String(moves);
      }

      function placeInSlot(slotIndex, itemObj) {
        if (locked[slotIndex] || !itemObj) return;
        // Remove from any previous slot
        for (var i = 0; i < slots.length; i++) {
          if (slots[i] && slots[i].id === itemObj.id) slots[i] = null;
        }
        slots[slotIndex] = itemObj;
        selectedPoolId = null;
        moves++;
        totalMoves++;
        render();
      }

      function checkOrder() {
        var filled = slots.filter(Boolean).length;
        if (filled < correct.length) {
          msg.textContent = 'Fill all ' + correct.length + ' numbered slots before checking.';
          return;
        }
        var wrongCount = 0;
        var slotNodes = slotWrap.querySelectorAll('.bp-slot');
        slots.forEach(function (item, idx) {
          if (item && item.id === idx) {
            locked[idx] = true;
          } else {
            wrongCount++;
            slotNodes[idx].classList.add('wrong');
            setTimeout(function () {
              slots[idx] = null;
              render();
            }, 420);
          }
        });
        updateWalker();
        if (wrongCount === 0) {
          msg.textContent = 'Perfect sequence! Every stone lit up.';
          checkBtn.disabled = true;
          setTimeout(function () {
            if (lvlIdx < LEVELS.length - 1) {
              lvlIdx++;
              playLevel();
            } else {
              showWinScreen(
                box, game,
                'All 3 projects sequenced in ' + totalMoves + ' moves',
                'Why this practice: breaking work into ordered steps makes starting feel automatic.',
                function () { mountBeatProcrastination(box, game); }
              );
            }
          }, 700);
        } else {
          msg.textContent = wrongCount + (wrongCount === 1 ? ' step is' : ' steps are') + ' out of order — bounced back to retry!';
        }
      }

      function render() {
        slotWrap.textContent = '';
        slots.forEach(function (item, idx) {
          var s = make('div', 'bp-slot' + (locked[idx] ? ' correct' : ''));
          s.setAttribute('role', 'button');
          s.tabIndex = locked[idx] ? -1 : 0;
          s.setAttribute('aria-label', 'Slot ' + (idx + 1) + (item ? ': ' + item.text : ': empty'));
          s.appendChild(make('span', 'bp-num', String(idx + 1)));
          var txt = make('span', 'bp-slot-text' + (item ? '' : ' empty'), item ? item.text : 'Drop or tap a step here');
          s.appendChild(txt);

          if (!locked[idx]) {
            s.addEventListener('dragover', function (e) { e.preventDefault(); s.classList.add('over'); });
            s.addEventListener('dragleave', function () { s.classList.remove('over'); });
            s.addEventListener('drop', function (e) {
              e.preventDefault();
              s.classList.remove('over');
              var id = draggedId != null ? draggedId : Number(e.dataTransfer.getData('text/plain'));
              var found = poolItems.filter(function (x) { return x.id === id; })[0];
              placeInSlot(idx, found);
              draggedId = null;
            });
            s.addEventListener('click', function () {
              if (selectedPoolId != null) {
                var found = poolItems.filter(function (x) { return x.id === selectedPoolId; })[0];
                placeInSlot(idx, found);
              } else if (item) {
                slots[idx] = null;
                render();
              }
            });
            s.addEventListener('keydown', function (e) {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                s.click();
              }
            });
          }
          slotWrap.appendChild(s);
        });

        poolWrap.textContent = '';
        poolItems.forEach(function (item) {
          var isPlaced = slots.some(function (s) { return s && s.id === item.id; });
          var t = make('button', 'bp-tile' + (isPlaced ? ' placed' : '') + (selectedPoolId === item.id ? ' selected' : ''));
          t.type = 'button';
          t.draggable = !isPlaced;
          t.disabled = isPlaced;
          t.appendChild(make('span', 'bp-handle', '⋮⋮'));
          t.appendChild(make('span', '', item.text));
          t.addEventListener('dragstart', function (e) {
            draggedId = item.id;
            if (e.dataTransfer) e.dataTransfer.setData('text/plain', String(item.id));
          });
          t.addEventListener('click', function () {
            selectedPoolId = (selectedPoolId === item.id) ? null : item.id;
            render();
          });
          poolWrap.appendChild(t);
        });

        checkBtn.disabled = slots.filter(Boolean).length < correct.length;
        updateWalker();
      }

      render();
    }

    cleanupActive = function () {};
    playLevel();
  }

  // =========================================================================
  // GAME 3: DECISION PATH (2D playable tile-map navigation, 2 campus maps)
  // =========================================================================
  function mountDecisionPath(box, game) {
    // Legend: '.' open, '#' wall, 'S' start, 'G' goal, 'K' key/plan item,
    // 'D' gate (needs key), 'P' phone trap (-3 time, -1 focus), 'N' ping fog (-2 time),
    // 'W' water/energy (+2 time), 'L' library calm (+1 focus)
    var MAPS = [
      {
        name: 'Map 1 · Exam Evening',
        time: 24,
        keyName: 'Task Plan',
        rows: [
          'S..#..G',
          '.P.##D#',
          '.W....#',
          '###.N.#',
          'K...L..',
          '.P.#...'
        ]
      },
      {
        name: 'Map 2 · Group Submission Sprint',
        time: 28,
        keyName: 'Team Sync',
        rows: [
          'S.N#..G',
          '#..##D#',
          'W..#..#',
          '.P..#L.',
          '.#..N..',
          'K..#P.W'
        ]
      }
    ];

    var mapIdx = 0;

    function loadMap() {
      var m = MAPS[mapIdx];
      var H = m.rows.length, W = m.rows[0].length;
      var px = 0, py = 0, time = m.time, focus = 3, hasKey = false, steps = 0;
      var grid = m.rows.map(function (r, y) {
        return r.split('').map(function (ch, x) {
          if (ch === 'S') { px = x; py = y; return '.'; }
          return ch;
        });
      });
      var visited = {};
      visited[px + ',' + py] = true;
      var lastMsg = 'Navigate to ' + m.keyName + ' (📋) to unlock the gate (🔒), then reach the finish flag (🏁).';
      var finished = false;

      box.textContent = '';
      var hud = make('div', 'game-hud');
      var hMap = make('span', 'game-stat', m.name);
      var hTime = make('span', 'game-stat'); hTime.innerHTML = 'Time <b>' + time + '</b>';
      var hFocus = make('span', 'game-stat'); hFocus.innerHTML = 'Focus <b>' + focus + '</b>';
      var hKey = make('span', 'game-stat'); hKey.innerHTML = m.keyName + ' <b class="warn">Missing</b>';
      hud.appendChild(hMap); hud.appendChild(hTime); hud.appendChild(hFocus); hud.appendChild(hKey);
      box.appendChild(hud);

      var board = make('div', 'dp-board');
      board.style.gridTemplateColumns = 'repeat(' + W + ', 1fr)';
      board.setAttribute('aria-label', m.name + ' navigable map');
      box.appendChild(board);

      var logEl = make('p', 'dp-log', lastMsg);
      logEl.setAttribute('role', 'status');
      box.appendChild(logEl);

      // Mobile/mouse D-pad
      var dpad = make('div', 'dp-dpad');
      dpad.appendChild(make('span', ''));
      dpad.appendChild(btn('↑', '', function () { move(0, -1); }));
      dpad.appendChild(make('span', ''));
      dpad.appendChild(btn('←', '', function () { move(-1, 0); }));
      dpad.appendChild(btn('↓', '', function () { move(0, 1); }));
      dpad.appendChild(btn('→', '', function () { move(1, 0); }));
      box.appendChild(dpad);

      var legend = make('div', 'dp-legend');
      legend.innerHTML = '<span>🧑 You</span><span>📋 ' + m.keyName + '</span><span>🔒 Gate</span><span>🏁 Goal</span><span>📱 Phone trap (-3)</span><span>🔔 Ping (-2)</span><span>💧 Boost (+2)</span><span>🎧 Focus (+1)</span>';
      box.appendChild(legend);

      function iconFor(ch, isPlayer) {
        if (isPlayer) return '🧑';
        if (ch === '#') return '';
        if (ch === 'G') return '🏁';
        if (ch === 'K') return '📋';
        if (ch === 'D') return hasKey ? '🔓' : '🔒';
        if (ch === 'P') return '📱';
        if (ch === 'N') return '🔔';
        if (ch === 'W') return '💧';
        if (ch === 'L') return '🎧';
        return '';
      }

      function clsFor(ch, x, y) {
        var c = 'dp-cell';
        if (x === px && y === py) return c + ' player';
        if (ch === '#') return c + ' wall';
        if (ch === 'G') c += ' goal';
        else if (ch === 'K' || ch === 'D') c += ' gate';
        else if (ch === 'P' || ch === 'N') c += ' bad';
        else if (ch === 'W' || ch === 'L') c += ' good';
        else if (visited[x + ',' + y]) c += ' visited';
        if (Math.abs(x - px) + Math.abs(y - py) === 1) c += ' adj';
        return c;
      }

      function updateHud() {
        var tb = hTime.querySelector('b');
        tb.textContent = String(time);
        tb.className = time <= 4 ? 'bad' : time <= 8 ? 'warn' : '';
        var fb = hFocus.querySelector('b');
        fb.textContent = String(focus);
        fb.className = focus <= 1 ? 'bad' : '';
        var kb = hKey.querySelector('b');
        kb.textContent = hasKey ? 'Collected ✓' : 'Missing';
        kb.className = hasKey ? '' : 'warn';
      }

      function renderBoard() {
        board.textContent = '';
        for (var y = 0; y < H; y++) {
          for (var x = 0; x < W; x++) {
            (function (cx, cy) {
              var ch = grid[cy][cx];
              var cell = make('div', clsFor(ch, cx, cy), iconFor(ch, cx === px && cy === py));
              if (Math.abs(cx - px) + Math.abs(cy - py) === 1 && ch !== '#') {
                cell.addEventListener('click', function () { move(cx - px, cy - py); });
              }
              board.appendChild(cell);
            })(x, y);
          }
        }
        logEl.textContent = lastMsg;
        updateHud();
      }

      function showRetry(reason) {
        finished = true;
        box.textContent = '';
        var p = make('section', 'panel');
        p.appendChild(make('h2', '', 'Out of time on ' + m.name));
        p.appendChild(make('p', 'notice', reason));
        p.appendChild(btn('Retry this map', 'btn', loadMap));
        var back = make('a', 'btn secondary', 'Back to Mini-games');
        back.href = '#games';
        p.appendChild(back);
        box.appendChild(p);
      }

      function move(dx, dy) {
        if (finished) return;
        var nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) return;
        var tile = grid[ny][nx];
        if (tile === '#') { lastMsg = 'Blocked wall — pick another route.'; renderBoard(); return; }
        if (tile === 'D' && !hasKey) {
          lastMsg = 'Gate locked! Grab ' + m.keyName + ' (📋) first to unlock the path.';
          renderBoard();
          return;
        }
        px = nx; py = ny; steps++; time--;
        visited[px + ',' + py] = true;

        if (tile === 'K') {
          hasKey = true;
          grid[ny][nx] = '.';
          lastMsg = 'Picked up ' + m.keyName + '! The gate (🔓) is now unlocked.';
        } else if (tile === 'D') {
          grid[ny][nx] = '.';
          lastMsg = 'Passed through the unlocked gate with a clear plan!';
        } else if (tile === 'P') {
          time = Math.max(0, time - 2);
          focus = Math.max(0, focus - 1);
          grid[ny][nx] = '.';
          lastMsg = 'Phone trap! Lost extra time & 1 focus. Routing around distractions saves time.';
        } else if (tile === 'N') {
          time = Math.max(0, time - 1);
          grid[ny][nx] = '.';
          lastMsg = 'Notification fog slowed you down (-1 extra time).';
        } else if (tile === 'W') {
          time += 3;
          grid[ny][nx] = '.';
          lastMsg = 'Water & quick stretch boost (+3 net time)!';
        } else if (tile === 'L') {
          focus = Math.min(5, focus + 1);
          grid[ny][nx] = '.';
          lastMsg = 'Quiet library desk! Focus restored (+1).';
        } else if (tile === 'G') {
          finished = true;
          if (mapIdx < MAPS.length - 1) {
            mapIdx++;
            lastMsg = 'Map cleared! Loading ' + MAPS[mapIdx].name + '…';
            renderBoard();
            setTimeout(loadMap, 700);
            return;
          }
          showWinScreen(
            box, game,
            'Completed both maps · ' + time + ' time left · Focus ' + focus,
            'Why this practice: planning your route before acting helps you avoid hidden traps.',
            function () { mountDecisionPath(box, game); }
          );
          return;
        } else {
          lastMsg = 'Moved forward (' + steps + ' steps).';
        }

        if (time <= 0) {
          showRetry('Distractions and detours used up the clock before reaching the finish flag.');
          return;
        }
        renderBoard();
      }

      function onKey(e) {
        if (finished) return;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); move(0, -1); }
        else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); move(0, 1); }
        else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); move(-1, 0); }
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); move(1, 0); }
      }

      if (cleanupActive) cleanupActive();
      window.addEventListener('keydown', onKey);
      cleanupActive = function () {
        finished = true;
        window.removeEventListener('keydown', onKey);
      };

      renderBoard();
    }

    loadMap();
  }

  // ---------- Games registry ----------
  var GAMES = [
    {
      id: 'focus-rescue',
      title: 'Focus Rescue',
      mechanic: 'Catch & Dodge · 3 Levels',
      area: 'distraction',
      desc: 'Slide your focus shield across a live grid to catch productive task tokens and dodge phone distractions.',
      how: 'How to play: Move with mouse/touch inside the arena, tap the arrows, or press ← / → (A / D). Reach each level’s target before losing 3 Focus hearts.',
      mount: mountFocusRescue
    },
    {
      id: 'beat-procrastination',
      title: 'Beat Procrastination',
      mechanic: 'Drag & Sequence Puzzle · 3 Levels',
      area: 'starting',
      desc: 'Drag shuffled task steps into a workable action sequence so the character walks across every stepping stone.',
      how: 'How to play: Drag and drop steps (or tap a step, then tap a numbered slot) into order and click Check my sequence.',
      mount: mountBeatProcrastination
    },
    {
      id: 'decision-path',
      title: 'Decision Path',
      mechanic: '2D Route Navigation · 2 Maps',
      area: 'time',
      desc: 'Navigate a student across campus maps, grab the key plan to unlock the gate, collect boosts, and dodge distraction traps.',
      how: 'How to play: Use Arrow keys / WASD, the on-screen D-pad, or click/tap adjacent tiles to reach the finish flag before time runs out.',
      mount: mountDecisionPath
    }
  ];

  function buildGameCard(g) {
    var d = make('div', 'item');
    if (A.artSVG) d.appendChild(A.artSVG('game', g.area, g.mechanic.split('·')[1] ? g.mechanic.split('·')[1].trim() : 'Playable'));
    var body = make('div', 'item-body');
    var tags = make('div', 'badge-row');
    tags.appendChild(make('span', 'tag challenge', g.mechanic));
    var areaName = A.areaLabel(g.area);
    if (areaName) tags.appendChild(make('span', 'tag area', areaName));
    body.appendChild(tags);
    body.appendChild(make('h3', '', g.title));
    body.appendChild(make('p', '', g.desc));
    var n = A.count(g.title);
    if (n) body.appendChild(make('p', 'meta', '✓ Completed ' + n + (n > 1 ? ' times' : ' time')));
    body.appendChild(make('div', 'item-spacer'));
    body.appendChild(btn('Play game', 'btn small', function () {
      activeGame = g;
      location.hash = '#game';
    }));
    d.appendChild(body);
    return d;
  }

  function renderGamesList() {
    var areaSel = $('activitiesArea');
    var pick = areaSel ? areaSel.value : '';
    var list = GAMES.filter(function (g) { return !pick || g.area === pick; });

    ['gamesList', 'gamesStandaloneList'].forEach(function (targetId) {
      var el = $(targetId);
      if (!el) return;
      el.textContent = '';
      var src = targetId === 'gamesStandaloneList' ? GAMES : list;
      if (!src.length) {
        el.appendChild(make('div', 'empty', 'No mini-games match this area filter.'));
        return;
      }
      src.forEach(function (g) { el.appendChild(buildGameCard(g)); });
    });
  }

  function openGame(g) {
    stopGame();
    var box = $('gameBox');
    showStartScreen(box, g, function () { g.mount(box, g); });
  }

  var prevOnView = window.onView;
  window.onView = function (view) {
    if (prevOnView) prevOnView(view);
    if (view !== 'game') stopGame();
    if (view === 'games' || view === 'activities') renderGamesList();
    if (view === 'game') {
      if (activeGame) openGame(activeGame);
      else location.hash = '#activities';
    }
  };

  window.ActBridgeGames = { render: renderGamesList };
  renderGamesList();
  var start = location.hash.slice(1);
  if (start === 'games' || start === 'game') window.onView(start);
})();
