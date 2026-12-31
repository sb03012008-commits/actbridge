// ActBridge Core Application — Router, Design Helpers, Dashboard, Practices,
// My Actions, Progress Analytics, Profile/Settings, Admin Studio & Shared API.
// Preserves all existing localStorage keys: actbridge.content.v1, actbridge.log.v1,
// actbridge.area, actbridge.seeded.v2, actbridge.seeded.v3.

(function () {
  var ids = ['home', 'dashboard', 'activities', 'practices', 'actions', 'progress', 'signin', 'profile', 'admin', 'start', 'task', 'do', 'discover', 'challenge', 'story', 'quiz', 'games', 'game'];
  var user = null; // in-memory demo profile (no real accounts)
  var adminUnlocked = false;
  try { adminUnlocked = sessionStorage.getItem('actbridge.admin') === '1'; } catch (e) {}

  function $(id) { return document.getElementById(id); }

  function renderAuthUI() {
    var name = user ? user.nick : 'Guest';
    var letter = name.charAt(0).toUpperCase() || 'G';
    if ($('profName')) $('profName').textContent = name;
    if ($('profNickInput')) $('profNickInput').value = user ? user.nick : '';
    if ($('avatar')) $('avatar').textContent = letter;
    if ($('sideAvatar')) $('sideAvatar').textContent = letter;
    if ($('mobAvatar')) $('mobAvatar').textContent = letter;
    if ($('sideUserName')) $('sideUserName').textContent = name;
    if ($('mobUserName')) $('mobUserName').textContent = user ? user.nick : 'Demo';
    if ($('sideUserRole')) $('sideUserRole').textContent = adminUnlocked ? 'Demo Admin' : (user ? 'Demo participant' : 'Demo workspace');
    if ($('navProfile')) $('navProfile').textContent = user ? 'Profile' : 'Profile';

    var pill = $('adminPill');
    if (pill) {
      pill.textContent = adminUnlocked ? 'OPEN' : 'LOCKED';
      pill.className = 'nav-lock' + (adminUnlocked ? ' open' : '');
    }
    var sw = $('toggleAdminBtn');
    if (sw) sw.setAttribute('aria-checked', adminUnlocked ? 'true' : 'false');
    if ($('adminLocked') && $('adminContent')) {
      $('adminLocked').hidden = adminUnlocked;
      $('adminContent').hidden = !adminUnlocked;
    }
    if (window.ActBridge && window.ActBridge.refreshDashboard) {
      window.ActBridge.refreshDashboard();
    }
  }

  function setAdmin(flag) {
    adminUnlocked = !!flag;
    try {
      if (adminUnlocked) sessionStorage.setItem('actbridge.admin', '1');
      else sessionStorage.removeItem('actbridge.admin');
    } catch (e) {}
    renderAuthUI();
    if (adminUnlocked && window.ActBridge && window.ActBridge.renderAdminAll) {
      window.ActBridge.renderAdminAll();
    }
  }

  function show() {
    var raw = location.hash.slice(1);
    if (ids.indexOf(raw) === -1) raw = 'dashboard';
    var view = raw === 'dashboard' ? 'home' : raw;
    if (raw === 'profile' && !user) view = 'profile-out';

    ['home','activities','practices','actions','progress','signin','profile','profile-out','admin','start','task','do','discover','challenge','story','quiz','games','game'].forEach(function (v) {
      var el = $(v);
      if (el) el.hidden = (v !== view);
    });

    var tab = (raw === 'home' || raw === 'dashboard') ? 'dashboard'
      : (raw === 'discover' || raw === 'challenge' || raw === 'story' || raw === 'quiz' || raw === 'games' || raw === 'game') ? 'activities'
      : (raw === 'start' || raw === 'task') ? 'actions'
      : (raw === 'do') ? 'practices'
      : (raw === 'signin') ? 'profile'
      : raw;

    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === tab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    window.scrollTo(0, 0);
    if (window.onView) window.onView(view);
  }

  function enter(nick) {
    nick = (nick || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    user = { nick: nick || 'Guest' };
    renderAuthUI();
    location.hash = '#profile';
  }

  $('enterBtn').addEventListener('click', function () { enter($('nick').value); });
  $('guestBtn').addEventListener('click', function () { enter(''); });
  $('nick').addEventListener('keydown', function (e) { if (e.key === 'Enter') enter(this.value); });
  $('saveNickBtn').addEventListener('click', function () {
    var v = $('profNickInput').value.replace(/\s+/g, ' ').trim().slice(0, 20);
    user = { nick: v || 'Guest' };
    renderAuthUI();
  });
  $('signoutBtn').addEventListener('click', function () {
    user = null;
    $('nick').value = '';
    renderAuthUI();
    location.hash = '#dashboard';
  });
  $('unlockAdminBtn').addEventListener('click', function () { setAdmin(true); });
  $('lockAdminBtn').addEventListener('click', function () { setAdmin(false); });
  $('toggleAdminBtn').addEventListener('click', function () { setAdmin(!adminUnlocked); });

  // Reduced motion preference
  var PREF_KEY = 'actbridge.prefs.v1';
  var reduceMotion = false;
  try {
    var pr = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
    reduceMotion = !!pr.reduceMotion;
  } catch (e) {}
  function applyMotion() {
    document.body.classList.toggle('reduce-motion', reduceMotion);
    var mBtn = $('toggleMotionBtn');
    if (mBtn) mBtn.setAttribute('aria-checked', reduceMotion ? 'true' : 'false');
  }
  $('toggleMotionBtn').addEventListener('click', function () {
    reduceMotion = !reduceMotion;
    try { localStorage.setItem(PREF_KEY, JSON.stringify({ reduceMotion: reduceMotion })); } catch (e) {}
    applyMotion();
  });
  applyMotion();

  window.addEventListener('hashchange', show);
  window.__abGetUser = function () { return user; };
  window.__abIsAdmin = function () { return adminUnlocked; };

  renderAuthUI();
  initContent();
  show();
})();

// ===== Core Content, Storage, Dashboard, Practices, My Actions, Progress & Admin =====
function initContent() {
  var KEY = 'actbridge.content.v1';
  var CUSTOM_STORIES_KEY = 'actbridge.customStories.v1';
  var CUSTOM_PROMPTS_KEY = 'actbridge.reflections.v1';
  var GAME_CONFIG_KEY = 'actbridge.gameConfig.v1';
  var LOG_KEY = 'actbridge.log.v1';
  var AREA_KEY = 'actbridge.area';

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

  function $(id) { return document.getElementById(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function readJSON(k, fallback) {
    try { var d = JSON.parse(localStorage.getItem(k)); return d == null ? fallback : d; } catch (e) { return fallback; }
  }
  function writeJSON(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var d = JSON.parse(raw);
        if (Array.isArray(d)) {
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
        }
      }
    } catch (e) {}
    return clone(SAMPLE);
  }

  var items = load();
  var customStories = readJSON(CUSTOM_STORIES_KEY, []);
  if (!Array.isArray(customStories)) customStories = [];
  var customPrompts = readJSON(CUSTOM_PROMPTS_KEY, []);
  if (!Array.isArray(customPrompts)) customPrompts = [];
  var customGameLevels = readJSON(GAME_CONFIG_KEY, []);
  if (!Array.isArray(customGameLevels)) customGameLevels = [];

  var editingId = null, filter = 'all', pendingDelete = null, toastTimer = null;
  var pracMode = 'all', histFilter = 'all', actCat = 'all';

  var FEELINGS = ['Better', 'About the same', 'Still stuck'];
  var DURATION = 120, left = DURATION, endAt = 0, tick = null, started = false;
  var current = null, currentItem = null, answers = {}, log = [];
  try { var l = JSON.parse(localStorage.getItem(LOG_KEY)); if (Array.isArray(l)) log = l.filter(function (e) { return e && e.date; }); } catch (e) {}
  try { current = area(localStorage.getItem(AREA_KEY)) || AREAS[0]; } catch (e) { current = AREAS[0]; }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
      localStorage.setItem('actbridge.seeded.v2', '1');
      localStorage.setItem('actbridge.seeded.v3', '1');
      return true;
    } catch (e) { return false; }
  }
  function storeLog() { return writeJSON(LOG_KEY, log); }
  function make(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null && text !== '') e.textContent = text;
    return e;
  }
  function btn(text, cls, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = cls; b.textContent = text;
    b.addEventListener('click', fn);
    return b;
  }
  function choices(el, list, onPick) {
    el.textContent = '';
    list.forEach(function (text, n) {
      var b = btn(text, '', function () {
        Array.prototype.forEach.call(el.children, function (c) { c.setAttribute('aria-pressed', c === b); });
        onPick(n, text);
      });
      b.setAttribute('aria-pressed', 'false');
      el.appendChild(b);
    });
  }

  // Bespoke minimal SVG artwork headers keyed by category/area
  var AREA_ACCENT = {
    procrastination: ['#fbbf24', '#2dd4bf'],
    consistency: ['#5eead4', '#22d3ee'],
    distraction: ['#22d3ee', '#c4b5fd'],
    starting: ['#5eead4', '#38bdf8'],
    time: ['#38bdf8', '#fbbf24'],
    focus: ['#2dd4bf', '#818cf8'],
    habits: ['#c4b5fd', '#5eead4']
  };
  function artSVG(kind, areaKey, pillText) {
    var colors = AREA_ACCENT[areaKey] || ['#5eead4', '#22d3ee'];
    var c1 = colors[0], c2 = colors[1];
    var wrap = make('div', 'card-art');
    var motif = '';
    if (kind === 'practice' || kind === 'guided') {
      motif = '<circle cx="160" cy="90" r="46" fill="' + c1 + '" opacity=".14"/>' +
        '<circle cx="160" cy="90" r="30" fill="none" stroke="' + c1 + '" stroke-width="3" opacity=".8"/>' +
        '<path d="M160 66v24l15 9" fill="none" stroke="' + c2 + '" stroke-width="3.5" stroke-linecap="round"/>' +
        '<circle cx="96" cy="52" r="4" fill="' + c2 + '" opacity=".55"/>' +
        '<circle cx="228" cy="128" r="5" fill="' + c1 + '" opacity=".45"/>';
    } else if (kind === 'game') {
      motif = '<rect x="86" y="48" width="148" height="84" rx="14" fill="#0d1b36" stroke="' + c1 + '" stroke-width="2" opacity=".85"/>' +
        '<circle cx="128" cy="90" r="14" fill="' + c1 + '" opacity=".85"/>' +
        '<rect x="170" y="76" width="38" height="10" rx="5" fill="' + c2 + '"/>' +
        '<rect x="170" y="96" width="26" height="10" rx="5" fill="' + c1 + '" opacity=".6"/>';
    } else if (kind === 'scenario') {
      motif = '<rect x="64" y="44" width="118" height="54" rx="14" fill="#132645" stroke="' + c1 + '" stroke-width="2"/>' +
        '<rect x="138" y="84" width="118" height="52" rx="14" fill="#0f3b3a" stroke="' + c2 + '" stroke-width="2"/>' +
        '<line x1="84" y1="68" x2="152" y2="68" stroke="' + c1 + '" stroke-width="4" stroke-linecap="round" opacity=".75"/>' +
        '<line x1="158" y1="108" x2="232" y2="108" stroke="' + c2 + '" stroke-width="4" stroke-linecap="round" opacity=".85"/>';
    } else if (kind === 'reflection' || kind === 'quiz') {
      motif = '<path d="M92 126 Q160 40 228 126" fill="none" stroke="' + c1 + '" stroke-width="3" opacity=".6"/>' +
        '<circle cx="120" cy="94" r="12" fill="' + c1 + '" opacity=".35"/>' +
        '<circle cx="160" cy="64" r="16" fill="' + c2 + '" opacity=".85"/>' +
        '<circle cx="200" cy="94" r="12" fill="' + c1 + '" opacity=".55"/>';
    } else {
      motif = '<rect x="62" y="106" width="52" height="24" rx="8" fill="' + c1 + '" opacity=".55"/>' +
        '<rect x="130" y="82" width="58" height="48" rx="8" fill="' + c1 + '" opacity=".78"/>' +
        '<rect x="204" y="54" width="54" height="76" rx="8" fill="' + c2 + '" opacity=".92"/>';
    }
    wrap.innerHTML = '<svg viewBox="0 0 320 180" aria-hidden="true">' +
      '<defs><linearGradient id="g-' + kind + '-' + (areaKey || 'x') + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#091326"/><stop offset="100%" stop-color="#112242"/></linearGradient></defs>' +
      '<rect width="320" height="180" fill="url(#g-' + kind + '-' + (areaKey || 'x') + ')"/>' +
      '<circle cx="280" cy="24" r="90" fill="' + c2 + '" opacity=".08"/>' +
      '<circle cx="30" cy="160" r="80" fill="' + c1 + '" opacity=".07"/>' +
      motif + '</svg>';
    if (pillText) wrap.appendChild(make('span', 'art-pill', pillText));
    return wrap;
  }

  function card(it, admin) {
    var div = make('div', 'item');
    if (!admin) {
      var pill = it.mins ? it.mins + ' min' : (it.freq || '');
      div.appendChild(artSVG(it.steps ? 'guided' : it.type, it.area, pill));
    }
    var body = make('div', 'item-body');
    var row = make('div', 'badge-row');
    row.appendChild(make('span', 'tag ' + it.type, it.steps ? 'GUIDED PRACTICE' : it.type === 'practice' ? 'PRACTICE' : 'ACTIVITY'));
    if (area(it.area)) row.appendChild(make('span', 'tag area', area(it.area)[1]));
    body.appendChild(row);
    body.appendChild(make('h3', '', it.title));
    body.appendChild(make('p', '', it.desc));
    var bits = [];
    if (it.mins) bits.push(it.mins + ' min');
    if (it.type === 'practice' && it.freq) bits.push(it.freq);
    var n = log.filter(function (e) { return e.title === it.title; }).length;
    if (n && !admin) bits.push('Done ' + n + '×');
    if (bits.length) body.appendChild(make('p', 'meta', bits.join(' · ')));
    body.appendChild(make('div', 'item-spacer'));

    if (!admin) {
      body.appendChild(btn(it.steps ? 'Start guided practice' : 'Start ' + it.type, 'btn small', function () { openItem(it.id); }));
    } else {
      var acts = make('div', 'row');
      if (pendingDelete === it.id) {
        acts.appendChild(btn('Confirm delete', 'btn small danger', function () {
          items = items.filter(function (x) { return x.id !== it.id; });
          if (editingId === it.id) resetForm();
          pendingDelete = null; save(); renderAll(); toast('Deleted.');
        }));
        acts.appendChild(btn('Keep', 'btn small secondary', function () { pendingDelete = null; renderAdmin(); }));
      } else {
        acts.appendChild(btn('Edit', 'btn small secondary', function () { startEdit(it.id); }));
        acts.appendChild(btn('Delete', 'btn small danger', function () { pendingDelete = it.id; renderAdmin(); }));
      }
      body.appendChild(acts);
    }
    div.appendChild(body);
    return div;
  }

  function record(kind, title, areaKey) {
    var a = areaKey ? area(areaKey) : current;
    var entry = { kind: kind, title: title, area: a ? a[1] : '', date: new Date().toISOString(), feeling: '', note: '' };
    log.push(entry);
    var ok = storeLog();
    renderProgress();
    renderDashboard();
    renderActions();
    return { entry: entry, ok: ok };
  }

  function fillList(el, type, emptyMsg) {
    if (!el) return;
    el.textContent = '';
    var pick = $(type === 'activity' ? 'activitiesArea' : 'practicesArea').value;
    var list = items.filter(function (i) {
      if (i.type !== type) return false;
      if (pick && i.area !== pick) return false;
      if (type === 'practice') {
        if (pracMode === 'guided' && !i.steps) return false;
        if (pracMode === 'daily' && i.steps) return false;
      }
      return true;
    });
    if (!list.length) {
      var e = make('div', 'empty');
      e.appendChild(make('p', '', emptyMsg));
      el.appendChild(e);
      return;
    }
    list.sort(function (x, y) { return (y.steps ? 1 : 0) - (x.steps ? 1 : 0); });
    list.forEach(function (i) { el.appendChild(card(i, false)); });
  }

  function renderPromptsLibrary() {
    var el = $('promptsList');
    if (!el) return;
    el.textContent = '';
    var pick = $('activitiesArea') ? $('activitiesArea').value : '';
    var shown = customPrompts.filter(function (p) { return !pick || !p.area || p.area === pick; });
    shown.forEach(function (pr) {
      var d = make('div', 'item');
      d.appendChild(artSVG('reflection', pr.area || 'habits', 'Prompt'));
      var b = make('div', 'item-body');
      var row = make('div', 'badge-row');
      row.appendChild(make('span', 'tag awareness', 'REFLECTION PROMPT'));
      if (area(pr.area)) row.appendChild(make('span', 'tag area', area(pr.area)[1]));
      b.appendChild(row);
      b.appendChild(make('h3', '', pr.title));
      b.appendChild(make('p', '', pr.question));
      b.appendChild(make('div', 'item-spacer'));
      b.appendChild(btn('Reflect now', 'btn small', function () {
        var box = $('challengeBox');
        box.textContent = '';
        var p = make('section', 'panel');
        p.appendChild(make('span', 'tag awareness', 'REFLECTION PROMPT'));
        p.appendChild(make('h2', '', pr.title));
        p.appendChild(make('p', '', pr.question));
        var ta = make('textarea'); ta.maxLength = 300; ta.placeholder = 'Write your honest reflection (saved locally)…';
        ta.style.marginTop = '12px';
        p.appendChild(ta);
        p.appendChild(btn('Save reflection', 'btn', function () {
          var r = record('activity', pr.title, pr.area || (current ? current[0] : 'habits'));
          r.entry.choice = 'Completed reflection prompt';
          r.entry.note = ta.value.trim();
          storeLog(); renderProgress(); renderDashboard();
          location.hash = '#progress';
        }));
        box.appendChild(p);
        location.hash = '#challenge';
      }));
      d.appendChild(b);
      el.appendChild(d);
    });
  }

  function renderAdmin() {
    var el = $('adminList');
    if (!el) return;
    el.textContent = '';
    var list = items.filter(function (i) { return filter === 'all' || i.type === filter; });
    if (!list.length) {
      el.appendChild(make('div', 'empty', 'Nothing saved here yet. Use the form to add some.'));
    } else list.forEach(function (i) { el.appendChild(card(i, true)); });
    document.querySelectorAll('[data-filter]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-filter') === filter ? 'true' : 'false');
    });
  }

  function renderAdminExtras() {
    // Stories
    var sEl = $('adminStoriesList');
    if (sEl) {
      sEl.textContent = '';
      if (!customStories.length) sEl.appendChild(make('div', 'empty', 'No custom stories added yet. The 3 built-in animated episodes are live in Activities.'));
      customStories.forEach(function (st) {
        var d = make('div', 'item');
        d.appendChild(make('span', 'tag scenario', 'CUSTOM STORY'));
        d.appendChild(make('h3', '', st.title));
        d.appendChild(make('p', '', st.character + ' · ' + st.summary));
        d.appendChild(btn('Delete', 'btn small danger', function () {
          customStories = customStories.filter(function (x) { return x.id !== st.id; });
          writeJSON(CUSTOM_STORIES_KEY, customStories);
          renderAdminExtras();
          if (window.ActBridgeStories) window.ActBridgeStories.render();
          toast('Story removed.');
        }));
        sEl.appendChild(d);
      });
    }
    // Games
    var gEl = $('adminGamesList');
    if (gEl) {
      gEl.textContent = '';
      if (!customGameLevels.length) gEl.appendChild(make('div', 'empty', 'No custom levels yet. Add one on the left to extend Beat Procrastination.'));
      customGameLevels.forEach(function (lv) {
        var d = make('div', 'item');
        d.appendChild(make('span', 'tag challenge', 'BEAT PROCRASTINATION'));
        d.appendChild(make('h3', '', lv.name));
        d.appendChild(make('p', '', lv.steps.length + ' ordered steps'));
        d.appendChild(btn('Delete', 'btn small danger', function () {
          customGameLevels = customGameLevels.filter(function (x) { return x.id !== lv.id; });
          writeJSON(GAME_CONFIG_KEY, customGameLevels);
          renderAdminExtras();
          toast('Game level removed.');
        }));
        gEl.appendChild(d);
      });
    }
    // Prompts
    var pEl = $('adminPromptsList');
    if (pEl) {
      pEl.textContent = '';
      if (!customPrompts.length) pEl.appendChild(make('div', 'empty', 'No custom prompts yet. Add one on the left.'));
      customPrompts.forEach(function (pr) {
        var d = make('div', 'item');
        d.appendChild(make('span', 'tag awareness', 'PROMPT'));
        d.appendChild(make('h3', '', pr.title));
        d.appendChild(make('p', '', pr.question));
        d.appendChild(btn('Delete', 'btn small danger', function () {
          customPrompts = customPrompts.filter(function (x) { return x.id !== pr.id; });
          writeJSON(CUSTOM_PROMPTS_KEY, customPrompts);
          renderAdminExtras(); renderPromptsLibrary();
          toast('Prompt removed.');
        }));
        pEl.appendChild(d);
      });
    }
  }

  function renderAll() {
    fillList($('activitiesList'), 'activity', 'No one-off activities match this area filter.');
    fillList($('practicesList'), 'practice', 'No practices match this filter.');
    renderPromptsLibrary();
    renderAdmin();
    renderAdminExtras();
    renderDashboard();
    renderActions();
    if (window.ActBridgeActivities) window.ActBridgeActivities.render();
    if (window.ActBridgeQuiz) window.ActBridgeQuiz.render();
    if (window.ActBridgeStories) window.ActBridgeStories.render();
    if (window.ActBridgeGames) window.ActBridgeGames.render();
  }

  function toast(msg) {
    var t = $('toast'); if (!t) return;
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3500);
  }

  // ===== Dashboard =====
  function renderDashboard() {
    var u = window.__abGetUser ? window.__abGetUser() : null;
    var hr = new Date().getHours();
    var greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    if ($('dashGreeting')) $('dashGreeting').textContent = greet + (u && u.nick ? ', ' + u.nick : '');

    var cur = current || AREAS[0];
    if ($('sideFocusLabel')) $('sideFocusLabel').textContent = cur[1];
    if ($('dashFocusArea')) $('dashFocusArea').textContent = 'Focus: ' + cur[1];
    if ($('dashFocusDesc')) $('dashFocusDesc').textContent = cur[2];
    if ($('dashActionTitle')) $('dashActionTitle').textContent = cur[3];
    if ($('dashActionDesc')) $('dashActionDesc').textContent = cur[4];
    if ($('profFocusSelect')) $('profFocusSelect').value = cur[0];

    var cTask = log.filter(function (e) { return e.kind === 'task'; }).length;
    var cAct = log.filter(function (e) { return e.kind === 'activity' || e.kind === 'story'; }).length;
    var cPrac = log.filter(function (e) { return e.kind === 'practice'; }).length;
    var cGame = log.filter(function (e) { return e.kind === 'game' || e.kind === 'quiz'; }).length;
    if ($('dashStatActions')) $('dashStatActions').textContent = String(cTask);
    if ($('dashStatAct')) $('dashStatAct').textContent = String(cAct);
    if ($('dashStatPrac')) $('dashStatPrac').textContent = String(cPrac);
    if ($('dashStatGames')) $('dashStatGames').textContent = String(cGame);
    if ($('storageSummary')) $('storageSummary').textContent = log.length + ' logged ' + (log.length === 1 ? 'entry' : 'entries') + ' saved on this device.';

    // Continue learning cards
    var cl = $('dashContinue');
    if (cl) {
      cl.textContent = '';
      var recs = [
        { tag: 'ANIMATED STORY', cls: 'scenario', kind: 'story', area: 'procrastination', title: 'The Tomorrow Trap', desc: 'Watch Rahul move past “I’ll start tomorrow” in a 52-sec interactive episode.', dur: '52 sec', cta: 'Open in Activities', href: '#activities' },
        { tag: 'PLAY & EXPLORE', cls: 'challenge', kind: 'game', area: 'distraction', title: 'Focus Rescue', desc: 'Slide to catch productive task tokens and dodge distractions across 3 levels.', dur: '3 levels', cta: 'Play mini-game', href: '#games' },
        { tag: 'GUIDED PRACTICE', cls: 'practice', kind: 'guided', area: 'distraction', title: 'Short breathing pause', desc: 'Reset attention with a gentle 4-step breathing check-in.', dur: '1 min', cta: 'Start practice', fn: function () { openItem('g-breathing'); } }
      ];
      recs.forEach(function (rc) {
        var d = make('div', 'item');
        d.appendChild(artSVG(rc.kind, rc.area, rc.dur));
        var b = make('div', 'item-body');
        b.appendChild(make('div', 'badge-row')).appendChild(make('span', 'tag ' + rc.cls, rc.tag));
        b.appendChild(make('h3', '', rc.title));
        b.appendChild(make('p', '', rc.desc));
        b.appendChild(make('div', 'item-spacer'));
        if (rc.fn) b.appendChild(btn(rc.cta, 'btn small', rc.fn));
        else { var a = make('a', 'btn small', rc.cta); a.href = rc.href; b.appendChild(a); }
        d.appendChild(b);
        cl.appendChild(d);
      });
    }

    // Recent reflections
    var dr = $('dashReflections');
    if (dr) {
      dr.textContent = '';
      var refs = log.filter(function (e) { return e.feeling || e.note || e.choice; }).slice(-4).reverse();
      if (!refs.length) {
        var emp = make('div', '');
        emp.appendChild(make('p', '', 'No reflections logged yet. Complete a two-minute action or animated story to see your takeaways here.'));
        var cta = make('a', 'btn small inline', 'Start a 2-minute action'); cta.href = '#task'; cta.style.marginTop = '12px';
        emp.appendChild(cta);
        dr.appendChild(emp);
      } else {
        refs.forEach(function (e) {
          var row = make('div', 'history-item');
          var top = make('div', 'history-top');
          top.appendChild(make('strong', '', e.title));
          if (e.feeling) top.appendChild(make('span', 'tag area', e.feeling));
          row.appendChild(top);
          var sub = [e.area, e.choice, e.note].filter(Boolean).join(' · ');
          if (sub) row.appendChild(make('p', 'meta', sub));
          dr.appendChild(row);
        });
      }
    }
  }

  // ===== My Actions =====
  function renderActions() {
    var ws = $('actionsWorkspace');
    if (ws) {
      ws.textContent = '';
      var cur = current || AREAS[0];
      var cardA = make('section', 'panel accent');
      cardA.appendChild(make('span', 'tag activity', 'YOUR TWO-MINUTE ACTION'));
      cardA.appendChild(make('h2', '', cur[3]));
      cardA.appendChild(make('p', '', cur[4]));
      cardA.appendChild(make('p', 'meta', 'Why this works: ' + cur[5]));
      var goBtn = make('a', 'btn', 'Launch 2-minute timer');
      goBtn.href = '#task';
      cardA.appendChild(goBtn);
      ws.appendChild(cardA);

      var cardB = make('section', 'panel');
      cardB.appendChild(make('h2', '', 'Switch growth focus'));
      cardB.appendChild(make('p', '', 'Pick what feels hardest right now to update your personalised two-minute action.'));
      var ch = make('div', 'choice');
      ch.style.marginTop = '12px';
      AREAS.forEach(function (a) {
        var b = btn(a[1], '', function () {
          current = a;
          try { localStorage.setItem(AREA_KEY, a[0]); } catch (e) {}
          renderActions(); renderDashboard();
        });
        b.setAttribute('aria-pressed', a[0] === cur[0] ? 'true' : 'false');
        ch.appendChild(b);
      });
      cardB.appendChild(ch);
      ws.appendChild(cardB);
    }

    var rec = $('actionsRecent');
    if (rec) {
      rec.textContent = '';
      var tasks = log.filter(function (e) { return e.kind === 'task'; }).slice(-6).reverse();
      if (!tasks.length) rec.appendChild(make('p', '', 'No two-minute actions completed yet. Launch the timer above to log your first win!'));
      else tasks.forEach(function (e) {
        var row = make('div', 'history-item');
        var top = make('div', 'history-top');
        top.appendChild(make('strong', '', e.title));
        if (e.feeling) top.appendChild(make('span', 'tag area', e.feeling));
        row.appendChild(top);
        row.appendChild(make('p', 'meta', [e.area, new Date(e.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }), e.note].filter(Boolean).join(' · ')));
        rec.appendChild(row);
      });
    }
  }

  // ===== Activities Category Filter =====
  document.querySelectorAll('#actCatFilter button').forEach(function (b) {
    b.addEventListener('click', function () {
      actCat = b.getAttribute('data-cat');
      document.querySelectorAll('#actCatFilter button').forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      document.querySelectorAll('[data-cat-section]').forEach(function (sec) {
        sec.hidden = !(actCat === 'all' || sec.getAttribute('data-cat-section') === actCat);
      });
    });
  });

  // ===== Practices Mode Filter =====
  document.querySelectorAll('#pracModeFilter button').forEach(function (b) {
    b.addEventListener('click', function () {
      pracMode = b.getAttribute('data-pmode');
      document.querySelectorAll('#pracModeFilter button').forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      fillList($('practicesList'), 'practice', 'No practices match this filter.');
    });
  });

  // ===== History Filter =====
  document.querySelectorAll('#histFilter button').forEach(function (b) {
    b.addEventListener('click', function () {
      histFilter = b.getAttribute('data-h');
      document.querySelectorAll('#histFilter button').forEach(function (x) {
        x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
      });
      renderProgress();
    });
  });

  // ===== Admin Tabs & Forms =====
  document.querySelectorAll('#adminTabBar button').forEach(function (b) {
    b.addEventListener('click', function () {
      var tab = b.getAttribute('data-atab');
      document.querySelectorAll('#adminTabBar button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      document.querySelectorAll('.admin-tab').forEach(function (t) { t.hidden = t.id !== 'atab-' + tab; });
    });
  });

  function toggleFreq() { if ($('fFreq')) $('fFreq').hidden = $('type').value !== 'practice'; }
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
    if (wasEdit) items = items.map(function (x) { return x.id === editingId ? Object.assign({}, x, rec) : x; });
    else { rec.id = 'i' + Date.now() + Math.floor(Math.random() * 1000); items.push(rec); }
    save(); resetForm(); renderAll();
    toast(wasEdit ? 'Changes saved.' : 'Added: ' + title + '.');
  });

  document.querySelectorAll('[data-filter]').forEach(function (b) {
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

  $('storyForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = $('stTitle').value.trim(), ch = $('stChar').value.trim(), sm = $('stSummary').value.trim();
    if (!t || !ch || !sm) { toast('Please fill title, character, and summary.'); return; }
    customStories.push({
      id: 'cs-' + Date.now(), title: t, character: ch,
      area: $('stArea').value || 'procrastination', summary: sm,
      reflectionQ: $('stReflect').value.trim() || 'What is one small shift you can try today?'
    });
    writeJSON(CUSTOM_STORIES_KEY, customStories);
    this.reset(); renderAdminExtras();
    if (window.ActBridgeStories) window.ActBridgeStories.render();
    toast('Added animated story: ' + t);
  });

  $('gameLevelForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('glName').value.trim();
    var steps = $('glSteps').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!name || steps.length < 3 || steps.length > 6) { toast('Provide a name and 3–6 ordered steps (one per line).'); return; }
    customGameLevels.push({ id: 'gl-' + Date.now(), name: name, steps: steps });
    writeJSON(GAME_CONFIG_KEY, customGameLevels);
    this.reset(); renderAdminExtras();
    toast('Added playable level to Beat Procrastination!');
  });

  $('promptForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = $('prTitle').value.trim(), q = $('prQuestion').value.trim();
    if (!t || !q) { toast('Enter both a title and reflection question.'); return; }
    customPrompts.push({ id: 'cp-' + Date.now(), title: t, area: $('prArea').value || 'habits', question: q });
    writeJSON(CUSTOM_PROMPTS_KEY, customPrompts);
    this.reset(); renderAdminExtras(); renderPromptsLibrary();
    toast('Saved reflection prompt: ' + t);
  });

  document.querySelectorAll('[data-new]').forEach(function (a) {
    a.addEventListener('click', function () { resetForm(); $('type').value = a.getAttribute('data-new'); toggleFreq(); });
  });

  // ===== Check-in survey =====
  AREAS.forEach(function (a) {
    var box = make('div', 'panel'), row = make('div', 'choice');
    row.style.marginTop = 'auto';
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
    resetTimer(); renderDashboard(); renderActions();
    location.hash = '#task';
  }

  // ===== Two-minute Timer =====
  function paint() {
    $('clock').textContent = Math.floor(left / 60) + ':' + ('0' + left % 60).slice(-2);
    $('ring').style.setProperty('--p', (100 * (DURATION - left) / DURATION) + '%');
    $('startBtn').disabled = !!tick || left === 0; $('startBtn').hidden = !!tick || left === 0;
    $('startBtn').textContent = started ? 'Resume' : 'Start';
    $('pauseBtn').disabled = !tick;
    $('doneBtn').hidden = !started;
    $('timerMsg').textContent = left === 0 ? 'Time’s up. Did you complete the action?' : '';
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
    p.appendChild(make('h2', 'act-done-head', 'Well done, that’s recorded.'));
    if (!r.ok) p.appendChild(make('p', 'notice', 'This browser blocked saving, so progress will be lost on reload.'));
    p.appendChild(make('label', '', question));
    choices(row, FEELINGS, function (n, t) { feeling = t; err.style.display = 'none'; });
    var note = make('textarea'); note.maxLength = 200; note.placeholder = 'Optional note (no personal details)'; note.style.marginTop = '12px';
    var err = make('p', 'error', 'Choose how you felt, or skip.'); err.setAttribute('role', 'alert');
    p.appendChild(row); p.appendChild(note); p.appendChild(err);
    p.appendChild(btn('Save reflection', 'btn', function () {
      if (!feeling) { err.style.display = 'block'; return; }
      r.entry.feeling = feeling; r.entry.note = note.value.trim(); storeLog(); renderProgress(); renderDashboard(); next(feeling);
    }));
    p.appendChild(btn('Skip', 'btn secondary', function () { next(''); }));
  }
  function showNext() {
    var box = $('doBox'); box.textContent = '';
    box.appendChild(make('h2', '', 'Keep the momentum going'));
    box.appendChild(make('p', '', current ? 'Suggested for ' + current[1].toLowerCase() + '.' : 'Pick one to try next.'));
    ['activity', 'practice'].forEach(function (type) {
      var of = items.filter(function (i) { return i.type === type; });
      var match = of.filter(function (i) { return current && i.area === current[0]; });
      if (!match.length) match = of.filter(function (i) { return !i.area; });
      if (match.length) { var c = card(match[0], false); c.style.marginTop = '12px'; box.appendChild(c); }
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
      var r = record(it.type, it.title, it.area); currentItem = null;
      reflect(r, 'What did you notice after doing this?', function () { location.hash = '#progress'; });
    }));
    p.appendChild(btn('Not yet', 'btn secondary', function () {
      currentItem = null; p.textContent = '';
      p.appendChild(make('h2', '', 'That’s okay.'));
      p.appendChild(make('p', '', 'Nothing was recorded. A two-minute action can make starting easier.'));
      var a = make('a', 'btn', 'Try a two-minute action'); a.href = '#task'; p.appendChild(a);
    }));
    if (location.hash === '#do') window.scrollTo(0, 0); else location.hash = '#do';
  }
  function guided(it) {
    function screen(title) {
      var p = panel(); p.appendChild(make('span', 'tag practice', 'GUIDED PRACTICE'));
      var h = make('h2', '', title); h.tabIndex = -1; p.appendChild(h);
      window.scrollTo(0, 0); h.focus({ preventScroll: true }); return p;
    }
    function leave() { currentItem = null; location.hash = '#practices'; }
    function step(n) {
      var p = screen(it.title);
      p.appendChild(make('p', 'meta', 'Step ' + (n + 1) + ' of ' + it.steps.length));
      p.appendChild(make('p', '', it.steps[n]));
      var last = n === it.steps.length - 1;
      p.appendChild(btn(last ? 'Finish' : 'Next step', 'btn', function () { if (last) finish(); else step(n + 1); }));
      p.appendChild(btn('Stop', 'btn secondary', leave));
    }
    function finish() {
      var r = record('practice', it.title, it.area), p = screen('Practice finished');
      if (!r.ok) p.appendChild(make('p', 'notice', 'Browser storage blocked — entry will not persist on reload.'));
      p.appendChild(make('p', '', 'Optional: ' + it.followup));
      var note = make('textarea'); note.maxLength = 200; note.placeholder = 'No personal details';
      p.appendChild(note);
      p.appendChild(btn('Save & see progress', 'btn', function () {
        r.entry.note = note.value.trim(); storeLog(); renderProgress(); renderDashboard(); currentItem = null; location.hash = '#progress';
      }));
      p.appendChild(btn('Skip', 'btn secondary', function () { currentItem = null; location.hash = '#progress'; }));
    }
    var p = screen(it.title);
    p.appendChild(make('p', '', it.purpose));
    p.appendChild(make('p', 'meta', 'About ' + it.mins + ' min · ' + it.steps.length + ' steps'));
    p.appendChild(btn('Begin guided session', 'btn', function () { step(0); }));
    p.appendChild(btn('Skip', 'btn secondary', leave));
    if (location.hash !== '#do') location.hash = '#do';
  }

  // ===== Progress Analytics =====
  function renderProgress() {
    [['statTask', 'task'], ['statAct', 'activity'], ['statPrac', 'practice'], ['statStory', 'story'], ['statGame', 'game'], ['statQuiz', 'quiz']].forEach(function (s) {
      var el = $(s[0]);
      if (el) el.textContent = String(log.filter(function (e) { return e.kind === s[1]; }).length);
    });
    var KIND_LABEL = { task: 'Two-minute action', practice: 'Practice', activity: 'Activity', story: 'Animated story', game: 'Mini-game', quiz: 'Reflection check' };

    // 7-day bar chart
    var days = [], i;
    for (i = 6; i >= 0; i--) {
      var d = new Date(); d.setDate(d.getDate() - i);
      days.push({ d: d, n: log.filter(function (e) { return new Date(e.date).toDateString() === d.toDateString(); }).length });
    }
    var max = Math.max.apply(null, days.map(function (x) { return x.n; }).concat(1));
    if ($('bars')) {
      $('bars').textContent = '';
      days.forEach(function (x) {
        var col = make('div'), bar = make('i');
        bar.style.height = Math.max(4, (x.n / max) * 112) + 'px';
        col.appendChild(make('span', '', String(x.n)));
        col.appendChild(bar);
        col.appendChild(make('span', '', x.d.toLocaleDateString(undefined, { weekday: 'short' })));
        $('bars').appendChild(col);
      });
    }

    // Self-reported behavioural shift bars
    var fb = $('feelingBars');
    if (fb) {
      fb.textContent = '';
      var felt = log.filter(function (e) { return !!e.feeling; });
      if (!felt.length) {
        fb.appendChild(make('p', 'meta', 'Complete an action or activity and choose how you felt to track your shifts here.'));
      } else {
        [['Better', ''], ['About the same', 'same'], ['Still stuck', 'stuck']].forEach(function (f) {
          var cnt = felt.filter(function (e) { return e.feeling === f[0]; }).length;
          var pct = Math.round((cnt / felt.length) * 100);
          var row = make('div', 'hbar-row');
          var head = make('div', 'hbar-head');
          head.appendChild(make('strong', '', f[0]));
          head.appendChild(make('span', '', cnt + ' (' + pct + '%)'));
          var track = make('div', 'hbar-track');
          var fill = make('div', 'hbar-fill ' + f[1]);
          fill.style.width = pct + '%';
          track.appendChild(fill);
          row.appendChild(head); row.appendChild(track);
          fb.appendChild(row);
        });
      }
    }

    // Focus area breakdown
    var ab = $('areaBreakdown');
    if (ab) {
      ab.textContent = '';
      var counts = {};
      log.forEach(function (e) { if (e.area) counts[e.area] = (counts[e.area] || 0) + 1; });
      var keys = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
      if (!keys.length) ab.appendChild(make('p', 'meta', 'Your strongest growth areas will appear once you complete your first item.'));
      else {
        var topMax = counts[keys[0]];
        keys.slice(0, 5).forEach(function (k) {
          var row = make('div', 'hbar-row');
          var head = make('div', 'hbar-head');
          head.appendChild(make('strong', '', k));
          head.appendChild(make('span', '', counts[k] + ' logged'));
          var track = make('div', 'hbar-track');
          var fill = make('div', 'hbar-fill');
          fill.style.width = Math.round((counts[k] / topMax) * 100) + '%';
          track.appendChild(fill);
          row.appendChild(head); row.appendChild(track);
          ab.appendChild(row);
        });
      }
    }

    // Filterable history
    var h = $('history');
    if (h) {
      h.textContent = '';
      var shown = log.filter(function (e) { return histFilter === 'all' || e.kind === histFilter; }).slice(-12).reverse();
      if (!shown.length) h.appendChild(make('p', 'meta', 'Nothing recorded for this filter yet.'));
      shown.forEach(function (e) {
        var row = make('div', 'history-item');
        var top = make('div', 'history-top');
        top.appendChild(make('strong', '', e.title));
        top.appendChild(make('span', 'tag area', KIND_LABEL[e.kind] || 'Activity'));
        row.appendChild(top);
        row.appendChild(make('p', 'meta', [e.area, new Date(e.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }), e.feeling].filter(Boolean).join(' · ')));
        if (e.choice) row.appendChild(make('p', 'meta', 'Outcome: ' + e.choice));
        if (e.reason) row.appendChild(make('p', 'meta', 'Why: ' + e.reason));
        if (e.note) row.appendChild(make('p', 'meta', e.note));
        h.appendChild(row);
      });
    }
  }

  function exportProgress() {
    var payload = { exportedAt: new Date().toISOString(), app: 'ActBridge', entries: log };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = 'actbridge-progress.json';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  $('exportBtn').addEventListener('click', exportProgress);
  $('profExportBtn').addEventListener('click', exportProgress);

  $('clearBtn').addEventListener('click', function () {
    var self = this;
    if (!self.dataset.arm) {
      self.dataset.arm = '1'; self.textContent = 'Tap again to clear all progress';
      setTimeout(function () { delete self.dataset.arm; self.textContent = 'Clear my progress'; }, 4000); return;
    }
    delete self.dataset.arm; self.textContent = 'Clear my progress';
    log = []; storeLog(); renderProgress(); renderDashboard(); renderActions();
  });

  // ===== Distraction discovery simulation =====
  var DEFAULT_PRACTICE = { id: 'p-distraction', why: 'Why: a calm, simple place to start.' };
  var MAP = {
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
  var HELP = {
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
  function ask(path, r) {
    var cfg = REFLECT[path], p = dPanel(), a1 = '', a2 = '';
    var h = dHead(p, path === 'completed' ? 'Well done, that’s recorded.' : 'That’s okay.');
    p.appendChild(make('p', '', path === 'completed' ? 'Two quick questions about your choice.' : 'Nothing is added to your progress. Two quick questions with no right answers.'));
    var err = make('p', 'error', 'Pick an answer to the second question, or skip.'); err.setAttribute('role', 'alert');
    p.appendChild(make('label', '', cfg.q1));
    var row1 = make('div', 'choice stack');
    choices(row1, cfg.a1, function (n, t) { a1 = t; }); p.appendChild(row1);
    var l2 = make('label', '', cfg.q2); l2.style.marginTop = '16px'; p.appendChild(l2);
    var row2 = make('div', 'choice stack');
    choices(row2, cfg.a2, function (n, t) { a2 = t; err.style.display = 'none'; }); p.appendChild(row2);
    var note = make('textarea'); note.maxLength = 200; note.placeholder = cfg.hint + ' (no personal details)'; note.style.marginTop = '12px';
    p.appendChild(note); p.appendChild(err);
    function finish(m, feeling) {
      if (r) { r.entry.reason = a1; r.entry.feeling = feeling; r.entry.note = note.value.trim(); storeLog(); renderProgress(); renderDashboard(); }
      suggest(path, m, a1, feeling);
    }
    p.appendChild(btn('Save reflection', 'btn', function () {
      if (!a2) { err.style.display = 'block'; return; }
      finish(path === 'completed' ? MAP[a2] : HELP[a2], path === 'completed' ? a2 : '');
    }));
    p.appendChild(btn('Skip', 'btn secondary', function () { a2 = ''; finish(DEFAULT_PRACTICE, ''); }));
    h.focus({ preventScroll: true });
  }
  function suggest(path, m, reason, answer) {
    var p = dPanel(); dHead(p, 'Keep the momentum going');
    var bits = [];
    if (reason) bits.push((path === 'completed' ? 'You chose it because: ' : 'You chose “Not yet” because: ') + '“' + reason + '”.');
    bits.push(m === DEFAULT_PRACTICE ? 'Here is a calm default practice to start with.' :
      path === 'completed' ? 'You felt “' + answer + '”, so here is a practice to match.' : 'Here is a practice to match what could help you.');
    p.appendChild(make('p', '', bits.join(' ')));
    var pr = practiceCard(m.id ? m.id.replace(/^p-/, '') : 'distraction', m.why);
    if (pr) { pr.style.marginTop = '12px'; p.appendChild(pr); }
    if (path === 'notyet') p.appendChild(btn('Try a 2-minute action', 'btn secondary', function () { resetTimer(); location.hash = '#task'; }));
    var see = make('a', 'btn secondary', 'See my progress'); see.href = '#progress'; p.appendChild(see);
  }

  function practiceCard(areaKey, why) {
    var pr = items.filter(function (i) { return i.type === 'practice' && areaKey && i.area === areaKey; })[0] ||
             items.filter(function (i) { return i.type === 'practice' && i.area === 'distraction'; })[0] ||
             items.filter(function (i) { return i.type === 'practice'; })[0];
    if (!pr) return null;
    var c = card(pr, false);
    if (why) c.querySelector('.item-body').insertBefore(make('p', 'meta', why), c.querySelector('.btn'));
    return c;
  }

  // Populate area dropdowns
  ['activitiesArea', 'practicesArea', 'area', 'stArea', 'prArea', 'profFocusSelect'].forEach(function (id) {
    var sel = $(id); if (!sel) return;
    if (id !== 'profFocusSelect') {
      var first = make('option', '', id === 'area' ? 'Any area' : 'All areas');
      first.value = ''; sel.appendChild(first);
    }
    AREAS.forEach(function (a) { var o = make('option', '', a[1]); o.value = a[0]; sel.appendChild(o); });
    if (id === 'activitiesArea' || id === 'practicesArea') sel.addEventListener('change', renderAll);
    if (id === 'profFocusSelect') sel.addEventListener('change', function () {
      var chosen = area(sel.value);
      if (chosen) { current = chosen; try { localStorage.setItem(AREA_KEY, chosen[0]); } catch (e) {} renderDashboard(); renderActions(); }
    });
  });

  window.onView = function (view) {
    if (view === 'home') renderDashboard();
    if (view === 'actions') renderActions();
    if (view === 'discover') startDiscover();
    if (view === 'task') {
      if (!current) { location.hash = '#start'; return; }
      $('taskArea').textContent = current[1];
      $('taskTitle').textContent = current[3];
      $('taskWhy').textContent = current[4] + ' Why this helps: ' + current[5];
      paint();
    }
    if (view === 'progress') renderProgress();
    if (view === 'admin') { renderAdmin(); renderAdminExtras(); }
    if (view === 'do' && !$('doBox').firstChild) showNext();
  };

  window.ActBridge = {
    make: make,
    btn: btn,
    choices: choices,
    record: record,
    storeLog: storeLog,
    renderProgress: renderProgress,
    refreshDashboard: renderDashboard,
    renderAdminAll: function () { renderAdmin(); renderAdminExtras(); },
    areaLabel: function (key) { var a = area(key); return a ? a[1] : ''; },
    artSVG: artSVG,
    practiceCard: practiceCard,
    count: function (title) { return log.filter(function (e) { return e.title === title; }).length; },
    getCustomStories: function () { return customStories.slice(); },
    getCustomGameLevels: function () { return customGameLevels.slice(); },
    getCustomPrompts: function () { return customPrompts.slice(); }
  };

  renderAll();
  renderProgress();
  toggleFreq();
}
