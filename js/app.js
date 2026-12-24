(function () {
  var ids = ['home', 'activities', 'practices', 'progress', 'signin', 'profile', 'admin', 'start', 'task', 'do', 'discover'];
  var user = null; // in-memory only; nothing is stored
  var hasFocusFix = false;
  function render() {
    var name = user ? user.nick : '';
    document.getElementById('profName').textContent = name;
    document.getElementById('avatar').textContent = name ? name.charAt(0).toUpperCase() : '?';
    document.getElementById('navProfile').textContent = user ? 'Profile' : 'Sign in';
  }
  function show() {
    var id = location.hash.slice(1);
    if (ids.indexOf(id) === -1) id = 'home';
    var view = id;
    if (id === 'profile' && !user) view = 'profile-out';
    ['home','activities','practices','progress','signin','profile','profile-out','admin','start','task','do','discover'].forEach(function (v) {
      document.getElementById(v).hidden = (v !== view);
    });
    var tab = (id === 'signin') ? 'profile' : (id === 'discover') ? 'activities' : id;
    document.querySelectorAll('nav a').forEach(function (a) {
      if (a.getAttribute('href') === '#' + tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);
    if (window.onView) window.onView(view);
  }
  function enter(nick) {
    nick = (nick || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    user = { nick: nick || 'Guest' };
    render();
    location.hash = '#profile';
  }
  document.getElementById('enterBtn').addEventListener('click', function () {
    enter(document.getElementById('nick').value);
  });
  document.getElementById('guestBtn').addEventListener('click', function () { enter(''); });
  document.getElementById('nick').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') enter(this.value);
  });
  document.getElementById('signoutBtn').addEventListener('click', function () {
    user = null;
    document.getElementById('nick').value = '';
    render();
    location.hash = '#home';
  });
  window.addEventListener('hashchange', show);
  render();
  show();
  initContent();
  show();
})();

// ===== Task 2: editable activities and practices =====
function initContent() {
  var KEY = 'actbridge.content.v1';
  var SAMPLE = [
    { id: 's1', type: 'activity', title: 'Take a 5 minute walk', desc: 'Step outside or walk around your home. Notice how you feel afterwards.', mins: 5, freq: '' },
    { id: 's2', type: 'activity', title: 'Write one small goal', desc: 'Write one thing you want to do today on paper or in your phone.', mins: 3, freq: '' },
    { id: 's3', type: 'practice', title: 'Morning glass of water', desc: 'Drink a glass of water before checking your phone.', mins: 2, freq: 'Daily' },
    { id: 's4', type: 'practice', title: 'Evening reflection', desc: 'Note one thing you did today that moved you forward.', mins: 5, freq: 'Weekdays' }
  ];
  // [key, label, survey statement, task title, task steps, why, activity, activity text, practice, practice text]
  var AREAS = [
    ['procrastination','Procrastination','I put things off even when I know they matter.','Read one paragraph','Open your study material and read just one paragraph.','Putting things off often eases once you have begun, so this asks only for a beginning.','Do the first five minutes','Pick the task you are avoiding and work on its first step.','Name the feeling, then begin','Emotional regulation: take three slow breaths, name what you feel about the task, then take one step.'],
    ['consistency','Lack of consistency','I start things but don’t keep them up.','Return to one postponed task','Spend two minutes on something you have been postponing.','Coming back briefly counts. It practises showing up without needing a perfect run.','Plan your next three sessions','Write down when and where you will do your task next.','Weekly self-reflection','Note what helped you show up, what got in the way and one change.'],
    ['distraction','Distraction','I keep switching to my phone or other things.','One thing, no switching','Choose one activity and stay with it until the timer ends.','A short, protected stretch shows you that you can stay with one thing.','Clear your space','Silence your phone, put it out of reach and close extra tabs.','Mindful breathing','Breathe in for 4 and out for 6. When your mind wanders, gently return.'],
    ['starting','Difficulty starting tasks','I don’t know how or where to begin.','Set out what you need','Open the file or lay out the materials, then write the first tiny step.','A clear first step removes the guesswork that makes starting hard.','Break a task into three steps','Write three small steps and do the first one.','If-then planning','Habit building: write “If it is (time), then I will (first step).”'],
    ['time','Poor time management','I run out of time or lose track of it.','List your top three','Write down your three most important tasks for today.','Choosing priorities first helps your time go to what matters.','Block time for task one','Put a 25-minute block in your day for your first priority.','Evening planning journal','Journal what got done, then choose tomorrow’s top three.'],
    ['focus','Lack of focus','My mind wanders while I work.','Focus on one small thing','Pick one small task and give it your full attention.','Small, clear targets are easier to concentrate on than big ones.','One 10-minute focus block','Set a single goal and work on only that for 10 minutes.','Mindful noticing','Mindfulness: notice five things you see, four you feel and three you hear.'],
    ['habits','Difficulty maintaining habits','I find it hard to make habits stick.','Do two minutes of your habit','Start the habit you want, only for two minutes.','Making the habit tiny makes it easier to repeat.','Choose your habit cue','Pick a daily moment to attach the habit to and write it down.','Habit journal','Record whether you did your habit and how it felt.']
  ];
  function area(k) { return AREAS.filter(function (a) { return a[0] === k; })[0]; }
  var ADDED = [];
  AREAS.forEach(function (a) {
    ADDED.push({ id: 'a-' + a[0], type: 'activity', area: a[0], title: a[6], desc: a[7], mins: 10, freq: '' });
    ADDED.push({ id: 'p-' + a[0], type: 'practice', area: a[0], title: a[8], desc: a[9], mins: 5, freq: a[0] === 'consistency' ? 'Weekly' : 'Daily' });
  });
  var OLD_AREAS = { s1: 'focus', s2: 'starting', s3: 'habits', s4: 'consistency' };
  SAMPLE.forEach(function (i) { i.area = OLD_AREAS[i.id]; });
  SAMPLE = SAMPLE.concat(ADDED);
  // Guided practices: same content structure as other items, plus purpose, steps and followup
  var GUIDED = [
    { id: 'g-breathing', type: 'practice', area: 'distraction', title: 'Short breathing pause', desc: 'A brief pause to notice your breathing.', mins: 1, freq: 'Daily',
      purpose: 'Take a short break and notice how you are right now.',
      steps: ['Sit or stand in a way that feels comfortable.', 'Breathe in gently, without forcing it.', 'Breathe out slowly.', 'Repeat a few times at your own pace.'],
      followup: 'What do you notice right now?' },
    { id: 'g-phone', type: 'practice', area: 'distraction', title: 'Phone-use reflection', desc: 'Look back at one time you picked up your phone.', mins: 2, freq: 'Daily',
      purpose: 'Notice how and why you use your phone, without judging yourself.',
      steps: ['Think of the last time you picked up your phone.', 'What were you looking for or doing?', 'Notice how you felt afterwards.', 'Choose one small thing you would like to do next.'],
      followup: 'Is there a time today you would like to be phone-free?' }
  ];
  SAMPLE = SAMPLE.concat(GUIDED);
  var items = load();
  var editingId = null, filter = 'all', pendingDelete = null, toastTimer = null;

  function $(id) { return document.getElementById(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) { var d = JSON.parse(raw); if (Array.isArray(d)) {
        // one-time upgrade of content saved by the earlier version
        d = d.filter(function (x) { return x && x.id && x.title; });
        if (!localStorage.getItem('actbridge.seeded.v2')) {
          d.forEach(function (x) { if (x.area === undefined) x.area = OLD_AREAS[x.id] || ''; });
          ADDED.forEach(function (n) { if (!d.some(function (x) { return x.id === n.id; })) d.push(clone(n)); });
          localStorage.setItem(KEY, JSON.stringify(d));
          localStorage.setItem('actbridge.seeded.v2', '1');
        }
        if (!localStorage.getItem('actbridge.seeded.v3')) {
          GUIDED.forEach(function (n) { if (!d.some(function (x) { return x.id === n.id; })) d.push(clone(n)); });
          localStorage.setItem(KEY, JSON.stringify(d));
          localStorage.setItem('actbridge.seeded.v3', '1');
        }
        return d;
      } }
    } catch (e) {}
    return clone(SAMPLE);
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(items)); localStorage.setItem('actbridge.seeded.v2', '1'); localStorage.setItem('actbridge.seeded.v3', '1'); return true; }
    catch (e) { return false; }
  }

  function card(it, admin) {
    var div = document.createElement('div');
    div.className = 'item';
    var tag = document.createElement('span');
    tag.className = 'tag ' + it.type;
    tag.textContent = it.type === 'practice' ? 'PRACTICE' : 'ACTIVITY';
    var h = document.createElement('h3'); h.textContent = it.title;
    var p = document.createElement('p'); p.textContent = it.desc;
    div.appendChild(tag);
    if (area(it.area)) div.appendChild(make('span', 'tag area', area(it.area)[1]));
    div.appendChild(h); div.appendChild(p);
    var bits = [];
    if (it.mins) bits.push(it.mins + ' min');
    if (it.type === 'practice' && it.freq) bits.push(it.freq);
    if (bits.length) {
      var m = document.createElement('p'); m.className = 'meta'; m.textContent = bits.join(' \u00b7 ');
      div.appendChild(m);
    }
    if (!admin) div.appendChild(btn('Start ' + it.type, 'btn small', function () { openItem(it.id); }));
    if (admin) {
      var row = document.createElement('div'); row.className = 'row';
      if (pendingDelete === it.id) {
        row.appendChild(btn('Confirm delete', 'btn small danger', function () {
          items = items.filter(function (x) { return x.id !== it.id; });
          if (editingId === it.id) resetForm();
          pendingDelete = null; save(); renderAll(); toast('Deleted.');
        }));
        row.appendChild(btn('Keep', 'btn small secondary', function () { pendingDelete = null; renderAdmin(); }));
      } else {
        row.appendChild(btn('Edit', 'btn small secondary', function () { startEdit(it.id); }));
        row.appendChild(btn('Delete', 'btn small danger', function () { pendingDelete = it.id; renderAdmin(); }));
      }
      div.appendChild(row);
    }
    return div;
  }
  function btn(text, cls, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = text;
    b.addEventListener('click', fn);
    return b;
  }

  function fillList(el, type, emptyMsg) {
    el.textContent = '';
    var pick = $(type === 'activity' ? 'activitiesArea' : 'practicesArea').value;
    var list = items.filter(function (i) { return i.type === type && (!pick || i.area === pick); });
    if (!list.length) {
      var e = document.createElement('div'); e.className = 'empty'; e.textContent = emptyMsg;
      el.appendChild(e); return;
    }
    list.sort(function (x, y) { return (y.steps ? 1 : 0) - (x.steps ? 1 : 0); });
    list.forEach(function (i) { el.appendChild(card(i, false)); });
  }

  function renderAdmin() {
    var el = $('adminList'); el.textContent = '';
    var list = items.filter(function (i) { return filter === 'all' || i.type === filter; });
    if (!list.length) {
      var e = document.createElement('div'); e.className = 'empty'; e.textContent = 'Nothing saved here yet. Use the form above to add some.';
      el.appendChild(e);
    } else list.forEach(function (i) { el.appendChild(card(i, true)); });
    document.querySelectorAll('.seg button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-filter') === filter ? 'true' : 'false');
    });
  }
  function renderAll() {
    fillList($('activitiesList'), 'activity', 'No activities for this choice. Add one from the Admin screen.');
    fillList($('practicesList'), 'practice', 'No practices for this choice. Add one from the Admin screen.');
    renderAdmin();
  }

  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3500);
  }

  function toggleFreq() { $('fFreq').hidden = $('type').value !== 'practice'; }
  $('type').addEventListener('change', function () { toggleFreq(); $('fType').classList.remove('invalid'); });
  ['title', 'desc', 'mins'].forEach(function (id) {
    $(id).addEventListener('input', function () { $(id).parentNode.classList.remove('invalid'); });
  });

  function resetForm() {
    editingId = null;
    $('form').reset();
    ['fType', 'fTitle', 'fDesc', 'fMins'].forEach(function (f) { $(f).classList.remove('invalid'); });
    $('formTitle').textContent = 'Add new content';
    $('saveBtn').textContent = 'Save';
    $('cancelBtn').hidden = true;
    toggleFreq();
  }
  function startEdit(id) {
    var it = items.filter(function (x) { return x.id === id; })[0];
    if (!it) return;
    editingId = id;
    $('area').value = it.area || ''; $('type').value = it.type; $('title').value = it.title; $('desc').value = it.desc;
    $('mins').value = it.mins || ''; $('freq').value = it.freq || 'Daily';
    $('formTitle').textContent = 'Edit content';
    $('saveBtn').textContent = 'Save changes';
    $('cancelBtn').hidden = false;
    toggleFreq();
    $('form').scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('title').focus({ preventScroll: true });
  }

  $('cancelBtn').addEventListener('click', resetForm);

  $('form').addEventListener('submit', function (e) {
    e.preventDefault();
    var type = $('type').value;
    var title = $('title').value.replace(/\s+/g, ' ').trim();
    var desc = $('desc').value.trim();
    var minsRaw = $('mins').value.trim();
    var mins = minsRaw === '' ? '' : Number(minsRaw);
    var ok = true, first = null;
    function bad(f, ctl) { $(f).classList.add('invalid'); ok = false; if (!first) first = $(ctl); }
    if (!type) bad('fType', 'type'); else $('fType').classList.remove('invalid');
    if (!title) bad('fTitle', 'title'); else $('fTitle').classList.remove('invalid');
    if (!desc) bad('fDesc', 'desc'); else $('fDesc').classList.remove('invalid');
    if (mins !== '' && (!isFinite(mins) || mins < 1 || mins > 240)) bad('fMins', 'mins'); else $('fMins').classList.remove('invalid');
    if (!ok) { first.focus(); return; }

    var rec = { area: $('area').value, type: type, title: title, desc: desc, mins: mins === '' ? '' : Math.round(mins), freq: type === 'practice' ? $('freq').value : '' };
    var wasEdit = !!editingId;
    if (wasEdit) {
      items = items.map(function (x) { return x.id === editingId ? Object.assign({}, x, rec) : x; });
    } else {
      rec.id = 'i' + Date.now() + Math.floor(Math.random() * 1000);
      items.push(rec);
    }
    var saved = save();
    resetForm(); renderAll();
    toast((wasEdit ? 'Changes saved.' : 'Added: ' + title + '.') + (saved ? '' : ' (Could not save to browser storage; changes will be lost on reload.)'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.querySelectorAll('.seg button').forEach(function (b) {
    b.addEventListener('click', function () { filter = b.getAttribute('data-filter'); pendingDelete = null; renderAdmin(); });
  });
  $('resetBtn').addEventListener('click', function () {
    if (!this.dataset.arm) {
      this.dataset.arm = '1'; this.textContent = 'Tap again to confirm reset';
      var self = this;
      setTimeout(function () { delete self.dataset.arm; self.textContent = 'Reset to sample content'; }, 4000);
      return;
    }
    delete this.dataset.arm; this.textContent = 'Reset to sample content';
    items = clone(SAMPLE); resetForm(); save(); renderAll(); toast('Sample content restored.');
  });

  // "Add" shortcuts from the Activities / Practices screens preselect the type
  document.querySelectorAll('[data-new]').forEach(function (a) {
    a.addEventListener('click', function () { resetForm(); $('type').value = a.getAttribute('data-new'); toggleFreq(); });
  });

  // ===== two-minute bridge and progress =====
  var LOG_KEY = 'actbridge.log.v1', AREA_KEY = 'actbridge.area';
  var FEELINGS = ['Better', 'About the same', 'Still stuck'];
  var DURATION = 120, left = DURATION, endAt = 0, tick = null, started = false;
  var current = null, currentItem = null, answers = {}, log = [];
  try { var l = JSON.parse(localStorage.getItem(LOG_KEY)); if (Array.isArray(l)) log = l.filter(function (e) { return e && e.date; }); } catch (e) {}
  try { current = area(localStorage.getItem(AREA_KEY)) || null; } catch (e) {}

  function make(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function storeLog() {
    try { localStorage.setItem(LOG_KEY, JSON.stringify(log)); return true; } catch (e) { return false; }
  }
  function record(kind, title) {
    var entry = { kind: kind, title: title, area: current ? current[1] : '', date: new Date().toISOString(), feeling: '', note: '' };
    log.push(entry); var ok = storeLog(); renderProgress();
    return { entry: entry, ok: ok };
  }
  function choices(el, list, onPick) {
    el.textContent = '';
    list.forEach(function (text, n) {
      var b = btn(text, '', function () {
        Array.prototype.forEach.call(el.children, function (c) { c.setAttribute('aria-pressed', c === b); });
        onPick(n, text);
      });
      b.setAttribute('aria-pressed', 'false'); el.appendChild(b);
    });
  }

  // check-in
  AREAS.forEach(function (a) {
    var box = make('div', 'panel'), row = make('div', 'choice');
    row.style.width = '100%'; row.style.marginTop = 'auto';
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', a[2]);
    choices(row, ['Rarely', 'Sometimes', 'Often'], function (n) { answers[a[0]] = n; $('surveyError').style.display = 'none'; });
    box.appendChild(make('p', '', a[2])); box.appendChild(row); $('survey').appendChild(box);
  });
  choices($('areaPick'), AREAS.map(function (a) { return a[1]; }), function (n) { setArea(AREAS[n]); });
  $('surveyBtn').addEventListener('click', function () {
    var best = null, score = 0;
    AREAS.forEach(function (a) { if ((answers[a[0]] || 0) > score) { best = a; score = answers[a[0]]; } });
    if (!best) { $('surveyError').style.display = 'block'; return; }
    setArea(best);
  });
  function setArea(a) {
    current = a;
    try { localStorage.setItem(AREA_KEY, a[0]); } catch (e) {}
    resetTimer(); location.hash = '#task';
  }

  // timer (uses the clock, so it stays accurate in a background tab)
  function paint() {
    $('clock').textContent = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
    $('ring').style.setProperty('--p', (100 * (DURATION - left) / DURATION) + '%');
    $('startBtn').disabled = !!tick || left === 0; $('startBtn').hidden = !!tick || left === 0;
    $('startBtn').textContent = started ? 'Resume' : 'Start';
    $('pauseBtn').disabled = !tick;
    $('doneBtn').hidden = !started;
    $('timerMsg').textContent = left === 0 ? 'Time’s up. Did you complete the task?' : '';
  }
  function stop() { clearInterval(tick); tick = null; }
  function update() { left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000)); if (!left) stop(); paint(); }
  function resetTimer() { stop(); left = DURATION; started = false; paint(); }
  $('startBtn').addEventListener('click', function () { started = true; endAt = Date.now() + left * 1000; tick = setInterval(update, 250); paint(); });
  $('pauseBtn').addEventListener('click', function () { update(); stop(); paint(); });
  $('resetTimerBtn').addEventListener('click', resetTimer);
  $('doneBtn').addEventListener('click', function () {
    stop(); var r = record('task', current[3]); resetTimer();
    currentItem = null; reflect(r, 'How did you feel after completing this small action?', showNext);
    location.hash = '#do';
  });

  function panel() {
    var box = $('doBox'); box.textContent = '';
    var p = make('section', 'panel'); box.appendChild(p); return p;
  }
  function reflect(r, question, next) {
    var p = panel(), feeling = '', row = make('div', 'choice');
    p.appendChild(make('h2', '', 'Well done, that’s recorded.'));
    if (!r.ok) p.appendChild(make('p', 'notice', 'This browser blocked saving, so progress will be lost on reload.'));
    p.appendChild(make('label', '', question));
    choices(row, FEELINGS, function (n, t) { feeling = t; err.style.display = 'none'; });
    var note = make('textarea'); note.maxLength = 200; note.placeholder = 'Optional note (no personal details)'; note.style.marginTop = '12px';
    note.setAttribute('aria-label', 'Optional note');
    var err = make('p', 'error', 'Choose how you felt, or skip.'); err.setAttribute('role', 'alert');
    p.appendChild(row); p.appendChild(note); p.appendChild(err);
    p.appendChild(btn('Save reflection', 'btn', function () {
      if (!feeling) { err.style.display = 'block'; return; }
      r.entry.feeling = feeling; r.entry.note = note.value.trim(); storeLog(); renderProgress(); next(feeling);
    }));
    p.appendChild(btn('Skip', 'btn secondary', function () { next(''); }));
  }
  function showNext() {
    var box = $('doBox'); box.textContent = '';
    box.appendChild(make('h2', '', 'Keep the momentum going'));
    box.appendChild(make('p', '', current ? 'Suggested for ' + current[1].toLowerCase() + '. Pick one to try.' : 'Choose an area to get a suggestion.'));
    ['activity', 'practice'].forEach(function (type) {
      var of = items.filter(function (i) { return i.type === type; });
      var match = of.filter(function (i) { return current && i.area === current[0]; });
      if (!match.length) match = of.filter(function (i) { return !i.area; });
      if (match.length) { var c = card(match[0], false); c.style.marginTop = '12px'; box.appendChild(c); }
      else box.appendChild(make('p', 'notice', 'No ' + type + ' for this area yet. You can add one in Admin.'));
    });
    var a = make('a', 'btn secondary', 'See my progress'); a.href = '#progress'; box.appendChild(a);
  }
  function openItem(id) {
    var it = items.filter(function (x) { return x.id === id; })[0];
    if (!it) return;
    currentItem = it; current = area(it.area) || current;
    if (it.steps && it.type === 'practice') { guided(it); return; }
    var p = panel();
    p.appendChild(make('span', 'tag ' + it.type, it.type.toUpperCase()));
    p.appendChild(make('h2', '', it.title)); p.appendChild(make('p', '', it.desc));
    if (it.mins) p.appendChild(make('p', 'meta', 'About ' + it.mins + ' minutes'));
    p.appendChild(btn('I completed it', 'btn', function () {
      var r = record(it.type, it.title); currentItem = null;
      reflect(r, 'What did you notice after doing this?', function () { location.hash = '#progress'; });
    }));
    p.appendChild(btn('Not yet', 'btn secondary', function () {
      currentItem = null; p.textContent = '';
      p.appendChild(make('h2', '', 'That’s okay.'));
      p.appendChild(make('p', '', 'Nothing was recorded. A two-minute task can make starting easier.'));
      var a = make('a', 'btn', 'Try a two-minute task'); a.href = current ? '#task' : '#start'; p.appendChild(a);
    }));
    if (location.hash === '#do') window.scrollTo(0, 0); else location.hash = '#do';
  }

  // guided practice: intro -> one step at a time -> finish. Skip or Stop records nothing.
  function guided(it) {
    function screen(title) {
      var p = panel(); p.appendChild(make('span', 'tag practice', 'PRACTICE'));
      var h = make('h2', '', title); h.tabIndex = -1; p.appendChild(h);
      window.scrollTo(0, 0); h.focus({ preventScroll: true }); return p;
    }
    function leave() { currentItem = null; location.hash = '#practices'; }
    function step(n) {
      var p = screen(it.title);
      p.appendChild(make('p', 'meta', 'Step ' + (n + 1) + ' of ' + it.steps.length));
      p.appendChild(make('p', '', it.steps[n]));
      var last = n === it.steps.length - 1;
      p.appendChild(btn(last ? 'Finish' : 'Next', 'btn', function () { if (last) finish(); else step(n + 1); }));
      p.appendChild(btn('Stop', 'btn secondary', leave));
    }
    function finish() {
      var r = record('practice', it.title), p = screen('Practice finished');
      if (!r.ok) p.appendChild(make('p', 'notice', 'This browser blocked saving, so progress will be lost on reload.'));
      p.appendChild(make('p', '', 'Optional: ' + it.followup));
      var note = make('textarea'); note.maxLength = 200; note.placeholder = 'No personal details';
      note.setAttribute('aria-label', it.followup); p.appendChild(note);
      p.appendChild(btn('Save and see progress', 'btn', function () {
        r.entry.note = note.value.trim(); storeLog(); renderProgress(); currentItem = null; location.hash = '#progress';
      }));
      p.appendChild(btn('Skip', 'btn secondary', function () { currentItem = null; location.hash = '#progress'; }));
    }
    var p = screen(it.title);
    p.appendChild(make('p', '', it.purpose));
    p.appendChild(make('p', 'meta', 'About ' + it.mins + ' min \u00b7 ' + it.steps.length + ' steps'));
    p.appendChild(btn('Start', 'btn', function () { step(0); }));
    p.appendChild(btn('Skip', 'btn secondary', leave));
    if (location.hash !== '#do') location.hash = '#do';
  }

  function renderProgress() {
    [['statTask', 'task'], ['statAct', 'activity'], ['statPrac', 'practice']].forEach(function (s) {
      $(s[0]).textContent = log.filter(function (e) { return e.kind === s[1]; }).length;
    });
    var days = [], i;
    for (i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      days.push({ d: d, n: log.filter(function (e) { return new Date(e.date).toDateString() === d.toDateString(); }).length });
    }
    var max = Math.max.apply(null, days.map(function (x) { return x.n; }).concat(1));
    $('bars').textContent = '';
    days.forEach(function (x) {
      var col = make('div'), bar = make('i'); bar.style.height = (x.n / max * 100) + 'px';
      col.appendChild(make('span', '', String(x.n))); col.appendChild(bar);
      col.appendChild(make('span', '', x.d.toLocaleDateString(undefined, { weekday: 'short' }))); $('bars').appendChild(col);
    });
    var h = $('history'); h.textContent = '';
    if (!log.length) h.appendChild(make('p', '', 'Nothing yet. Complete a two-minute task and it will show here.'));
    log.slice(-10).reverse().forEach(function (e) {
      var row = make('div', 'field');
      row.appendChild(make('strong', '', e.title));
      row.appendChild(make('p', 'meta', [e.kind === 'task' ? 'Two-minute task' : e.kind === 'practice' ? 'Practice' : 'Activity', e.area, new Date(e.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }), e.feeling].filter(Boolean).join(' · ')));
      if (e.choice) row.appendChild(make('p', 'meta', 'Choice: ' + e.choice));
      if (e.reason) row.appendChild(make('p', 'meta', 'Why: ' + e.reason));
      if (e.note) row.appendChild(make('p', 'meta', e.note));
      h.appendChild(row);
    });
  }
  $('clearBtn').addEventListener('click', function () {
    var self = this;
    if (!self.dataset.arm) {
      self.dataset.arm = '1'; self.textContent = 'Tap again to clear all progress';
      setTimeout(function () { delete self.dataset.arm; self.textContent = 'Clear my progress'; }, 4000); return;
    }
    delete self.dataset.arm; self.textContent = 'Clear my progress';
    log = []; storeLog(); renderProgress();
  });

  // ===== Task 3: choice-based discovery activity (follows the flow sketch) =====
  // Screen 1: choice -> Screen 2: reflection tied to that choice -> Screen 3: practice suggestion -> Progress
  var DEFAULT_PRACTICE = { id: 'p-distraction', why: 'Why: a calm, simple place to start.' };
  var MAP = {   // completed path: practice matched to how the person felt
    'Better': { id: 'p-distraction', why: 'Why: locks in the calm focus you just felt.' },
    'About the same': { id: 'p-focus', why: 'Why: trains attention gently, a small step up.' },
    'Still stuck': { id: 'p-starting', why: 'Why: a concrete plan when willpower is low.' }
  };
  var REFLECT = {
    completed: {
      q1: 'What made you choose to do it?',
      a1: ['It felt quick and doable', 'My phone was pulling my attention', 'I wanted to focus', 'I just wanted to try it'],
      q2: 'What did you notice after doing this?',
      a2: FEELINGS,
      hint: 'Optional: what could help you do this again next time?'
    },
    notyet: {
      q1: 'What made you choose “Not yet”?',
      a1: ['It wasn’t the right moment', 'It felt like too much', 'I wasn’t sure how to start', 'I needed my phone'],
      q2: 'What could help you start next time?',
      a2: ['A smaller first step', 'A plan for when to do it', 'Calming down first'],
      hint: 'Optional: anything else that would make it easier?'
    }
  };
  var HELP = {   // not-yet path: practice matched to what would help
    'A smaller first step': { id: 'p-starting', why: 'Why: a tiny first step is easier to begin.' },
    'A plan for when to do it': { id: 'p-time', why: 'Why: choosing the moment ahead makes it easier to act.' },
    'Calming down first': { id: 'p-distraction', why: 'Why: a calmer start makes it easier to choose differently.' }
  };
  function dPanel() { var b = $('discoverBox'); b.textContent = ''; var p = make('section', 'panel'); b.appendChild(p); return p; }
  function dHead(p, text) { var h = make('h2', '', text); h.tabIndex = -1; p.appendChild(h); return h; }

  function startDiscover() {
    var it = items.filter(function (x) { return x.id === 'a-distraction'; })[0] ||
             { id: '', type: 'activity', title: 'Clear your space', desc: 'Silence your phone, put it out of reach and close extra tabs.' };
    var p = dPanel();
    p.appendChild(make('span', 'tag area', 'Scenario: Distraction'));
    p.appendChild(make('p', '', 'You keep switching between your work and your phone. Try one small action to change that.'));
    p.appendChild(make('span', 'tag activity', 'ACTIVITY'));
    dHead(p, it.title); p.appendChild(make('p', '', it.desc));
    var row = make('div', 'row'); p.appendChild(row);
    row.appendChild(btn('I completed it', 'btn', function () {
      current = area('distraction') || current;
      try { localStorage.setItem(AREA_KEY, current[0]); } catch (e) {}
      var r = record('activity', it.title);
      r.entry.choice = it.title + ': completed'; storeLog(); renderProgress();
      ask('completed', r, it);
    }));
    row.appendChild(btn('Not yet', 'btn secondary', function () {
      current = area('distraction') || current;
      try { localStorage.setItem(AREA_KEY, current[0]); } catch (e) {}
      ask('notyet', null, it);
    }));
  }

  // reflection that opens straight after the choice and uses that choice's own questions
  function ask(path, r, it) {
    var cfg = REFLECT[path], p = dPanel(), a1 = '', a2 = '';
    var h = dHead(p, path === 'completed' ? 'Well done, that’s recorded.' : 'That’s okay.');
    p.appendChild(make('p', '', path === 'completed' ? 'Two quick questions about your choice.' : 'Nothing is added to your progress. Two quick questions about your choice, with no right answers.'));
    if (r && !r.ok) p.appendChild(make('p', 'notice', 'This browser blocked saving, so progress will be lost on reload.'));
    var err = make('p', 'error', 'Pick an answer to the second question, or skip.'); err.setAttribute('role', 'alert');
    p.appendChild(make('label', '', cfg.q1));
    var row1 = make('div', 'choice stack'); row1.setAttribute('role', 'group'); row1.setAttribute('aria-label', cfg.q1);
    choices(row1, cfg.a1, function (n, t) { a1 = t; }); p.appendChild(row1);
    var l2 = make('label', '', cfg.q2); l2.style.marginTop = '16px'; p.appendChild(l2);
    var row2 = make('div', 'choice stack'); row2.setAttribute('role', 'group'); row2.setAttribute('aria-label', cfg.q2);
    choices(row2, cfg.a2, function (n, t) { a2 = t; err.style.display = 'none'; }); p.appendChild(row2);
    var note = make('textarea'); note.maxLength = 200; note.placeholder = cfg.hint + ' (no personal details)';
    note.setAttribute('aria-label', 'Optional note'); note.style.marginTop = '12px';
    p.appendChild(note); p.appendChild(err);
    function finish(m, feeling) {
      if (r) { r.entry.reason = a1; r.entry.feeling = feeling; r.entry.note = note.value.trim(); storeLog(); renderProgress(); }
      suggest(path, m, a1, feeling);
    }
    p.appendChild(btn('Save reflection', 'btn', function () {
      if (!a2) { err.style.display = 'block'; return; }
      finish(path === 'completed' ? MAP[a2] : HELP[a2], path === 'completed' ? a2 : '');
    }));
    p.appendChild(btn('Skip', 'btn secondary', function () { a2 = ''; finish(DEFAULT_PRACTICE, ''); }));
    h.focus({ preventScroll: true }); window.scrollTo(0, 0);
  }

  // practice suggestion, shown only after the reflection
  function suggest(path, m, reason, answer) {
    var p = dPanel(); dHead(p, 'Keep the momentum going');
    var bits = [];
    if (reason) bits.push((path === 'completed' ? 'You chose it because: ' : 'You chose “Not yet” because: ') + '“' + reason + '”.');
    bits.push(m === DEFAULT_PRACTICE ? 'You skipped the second question, so here is the default practice.' :
      path === 'completed' ? 'You felt “' + answer + '”, so here is a practice to match.' : 'Here is a practice to match what could help you.');
    p.appendChild(make('p', '', bits.join(' ')));
    var pr = items.filter(function (i) { return i.id === m.id; })[0] ||
             items.filter(function (i) { return i.type === 'practice' && i.area === 'distraction'; })[0] ||
             items.filter(function (i) { return i.type === 'practice'; })[0];
    if (pr) {
      var c = card(pr, false); c.style.marginTop = '12px';
      c.insertBefore(make('p', 'meta', m.why), c.querySelector('.btn')); p.appendChild(c);
    } else p.appendChild(make('p', 'notice', 'No practice yet. You can add one in Admin.'));
    if (path === 'notyet') p.appendChild(btn('Try a 2-minute task', 'btn secondary', function () { resetTimer(); location.hash = '#task'; }));
    [['See my progress', '#progress'], ['Replay the scenario', '#discover']].forEach(function (l) {
      var a = make('a', 'btn secondary', l[0]); a.href = l[1];
      if (l[1] === '#discover') a.addEventListener('click', function () { startDiscover(); });
      p.appendChild(a);
    });
    window.scrollTo(0, 0); p.querySelector('h2').focus({ preventScroll: true });
  }

  window.onView = function (view) {
    if (view === 'discover') startDiscover();
    if (view === 'task') {
      if (!current) { location.hash = '#start'; return; }
      $('taskArea').textContent = current[1]; $('taskTitle').textContent = current[3];
      $('taskWhy').textContent = current[4] + ' Why this task: ' + current[5];
      paint();
    }
    if (view === 'do' && !$('doBox').firstChild) showNext();
  };

  ['activitiesArea', 'practicesArea', 'area'].forEach(function (id) {
    var sel = $(id), first = make('option', '', id === 'area' ? 'Any area' : 'All areas'); first.value = ''; sel.appendChild(first);
    AREAS.forEach(function (a) { var o = make('option', '', a[1]); o.value = a[0]; sel.appendChild(o); });
    if (id !== 'area') sel.addEventListener('change', renderAll);
  });
  renderProgress();
  toggleFreq();
  renderAll();
}
