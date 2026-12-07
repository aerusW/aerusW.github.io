/* ================================================
   Command palette — Ctrl/⌘ Shift Space or "/" to open
   ================================================
   Plain script, loaded after main.js (it calls main.js's global jumpTo).
   Works without GSAP; transitions are CSS and the reduced-motion rule in
   style.css flattens them. */
'use strict';

(() => {
  const EMAIL = 'francesco.serangeli@proton.me';
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

  // ── Commands ───────────────────────────────────────
  const SECTIONS = ['Home', 'About', 'Projects', 'Elsewhere', 'Contact'];
  const go = i => () => (typeof jumpTo === 'function'
    ? jumpTo(i, { push: true })
    : document.getElementById(SECTIONS[i].toLowerCase())?.scrollIntoView());
  const open = url => () => window.open(url, '_blank', 'noopener');

  function baseCommands() {
    return [
      ...SECTIONS.map((name, i) => ({ group: 'Go to', label: name, hint: String(i + 1).padStart(2, '0'), run: go(i) })),
      { group: 'Contact', label: 'Copy email address', hint: EMAIL, run: copyEmail },
      { group: 'Contact', label: 'Write an email', hint: 'mailto', run: () => { location.href = 'mailto:' + EMAIL; } },
      { group: 'Elsewhere', label: 'Open GitHub', hint: 'aerusW', run: open('https://github.com/aerusW') },
      { group: 'Elsewhere', label: 'Open LinkedIn', hint: 'linkedin.com', run: open('https://www.linkedin.com/in/francesco-serangeli-39082733b/') },
      { group: 'Elsewhere', label: 'Open Instagram', hint: 'instagram.com', run: open('https://www.instagram.com/francesco.serangeli/') },
      { group: 'Page', label: 'Copy link to this section', hint: 'URL', run: copyLink },
      { group: 'Page', label: 'Back to top', hint: 'Home', run: go(0) },
      { group: 'Page', label: 'View this site\'s source', hint: 'GitHub', run: open('https://github.com/aerusW/aerusW.github.io') },
      { group: 'Fun', label: 'Glitch the name', hint: 'hero', run: glitchName },
      { group: 'Fun', label: 'What should I cook tonight?', hint: 'Tuscan', run: cookTonight },
      { group: 'Fun', label: 'What time is it in Brussels?', hint: 'local time', run: brusselsTime },
      { group: 'Fun', label: 'Open a random project', hint: 'surprise', run: randomProject },
      { group: 'Fun', label: 'Cycle the accent colour', hint: 'until reload', run: cycleAccent },
      { group: 'Fun', label: 'Toggle film grain', hint: 'texture', run: toggleGrain },
    ];
  }
  // Projects come from the rendered allowlist, so the palette never lists
  // anything that isn't on the page.
  function projectCommands() {
    return [...document.querySelectorAll('.project-row')].map(row => ({
      group: 'Projects',
      label: 'Open ' + (row.querySelector('.pr-name')?.firstChild?.textContent.trim() || 'project'),
      hint: row.querySelector('.pr-contrib') ? 'contributor' : 'GitHub',
      run: open(row.href),
    }));
  }

  // ── Actions ────────────────────────────────────────
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const t = Object.assign(document.createElement('textarea'), { value: text });
      t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); return ok;
    }
  }
  // ── Fun ────────────────────────────────────────────
  function glitchName() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { toast('Glitch is off: reduced motion is on'); return; }
    go(0)();
    setTimeout(() => {
      if (typeof runGlitchBurst === 'function') runGlitchBurst();
      if (typeof runScanLine === 'function') runScanLine();
    }, 900);
  }
  const DISHES = ['Ribollita', 'Pappa al pomodoro', 'Pici cacio e pepe', 'Panzanella', 'Risotto al radicchio',
    'Peposo', 'Cecina', 'Pasta e fagioli', 'Tagliatelle al ragù', 'Fagioli all\'uccelletto'];
  let lastDish = -1;
  function cookTonight() {
    let i; do { i = Math.floor(Math.random() * DISHES.length); } while (i === lastDish);
    lastDish = i;
    toast('Tonight: ' + DISHES[i]);
  }
  function brusselsTime() {
    const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Brussels', hour: '2-digit', minute: '2-digit' }).format(new Date());
    toast(`It's ${t} in Brussels`);
  }
  function randomProject() {
    const rows = [...document.querySelectorAll('.project-row')];
    if (!rows.length) { toast('Projects are still loading'); return; }
    const row = rows[Math.floor(Math.random() * rows.length)];
    toast('Opening ' + (row.querySelector('.pr-name')?.firstChild?.textContent.trim() || 'a project'));
    window.open(row.href, '_blank', 'noopener');
  }
  const ACCENTS = [['#c8102e', 'Red'], ['#2f7de1', 'Blue'], ['#3fb37f', 'Green'], ['#e0a03c', 'Amber'], ['#9b6bff', 'Violet']];
  let accent = 0;
  function cycleAccent() {
    accent = (accent + 1) % ACCENTS.length;
    document.documentElement.style.setProperty('--accent', ACCENTS[accent][0]);
    toast('Accent: ' + ACCENTS[accent][1]);
  }
  function toggleGrain() {
    const off = document.documentElement.classList.toggle('no-grain');
    toast(off ? 'Film grain off' : 'Film grain on');
  }

  async function copyEmail() { toast(await copyText(EMAIL) ? 'Email copied' : 'Copy failed: ' + EMAIL); }
  async function copyLink() { toast(await copyText(location.href) ? 'Link copied' : 'Copy failed'); }

  let toastTimer;
  function toast(msg) {
    let el = document.getElementById('cp-toast');
    if (!el) {
      el = Object.assign(document.createElement('div'), { id: 'cp-toast' });
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
  }

  // ── Matching: case-insensitive subsequence, prefix/word hits rank first ─
  function score(q, text) {
    const t = text.toLowerCase();
    if (!q) return 1;
    if (t.startsWith(q)) return 100;
    if (t.includes(' ' + q)) return 80;
    if (t.includes(q)) return 60;
    let i = 0;
    for (const c of t) if (c === q[i]) i++;
    return i === q.length ? 20 : 0;
  }

  // ── DOM ────────────────────────────────────────────
  const root = document.createElement('div');
  root.id = 'cp';
  root.hidden = true;
  root.innerHTML = `
    <div class="cp-backdrop"></div>
    <div class="cp-box" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="cp-field">
        <span class="cp-prompt" aria-hidden="true">›</span>
        <input class="cp-input" type="text" autocomplete="off" spellcheck="false"
          role="combobox" aria-expanded="true" aria-controls="cp-list" aria-autocomplete="list"
          placeholder="Type a command or section…">
        <kbd class="cp-esc">esc</kbd>
      </div>
      <ul class="cp-list" id="cp-list" role="listbox" aria-label="Commands"></ul>
      <div class="cp-foot" aria-hidden="true"><span>↑↓ move</span><span>↵ run</span><span>${isMac ? '⌘' : 'Ctrl'} ⇧ Space toggle</span></div>
    </div>`;
  document.body.appendChild(root);
  const input = root.querySelector('.cp-input');
  const list = root.querySelector('.cp-list');
  const fp = document.getElementById('fp');

  let items = [], active = 0, lastFocus = null;

  function render() {
    const q = input.value.trim().toLowerCase();
    items = [...baseCommands(), ...projectCommands()]
      .map(c => ({ ...c, s: Math.max(score(q, c.label), score(q, c.group + ' ' + c.label) - 10) }))
      .filter(c => c.s > 0)
      .sort((a, b) => b.s - a.s);
    active = Math.min(active, Math.max(0, items.length - 1));
    list.replaceChildren();
    if (!items.length) {
      const li = document.createElement('li');
      li.className = 'cp-empty';
      li.textContent = 'Nothing matches.';
      list.appendChild(li);
      input.removeAttribute('aria-activedescendant');
      return;
    }
    let lastGroup = null;
    items.forEach((c, i) => {
      if (!q && c.group !== lastGroup) {
        const g = document.createElement('li');
        g.className = 'cp-group';
        g.setAttribute('role', 'presentation');
        g.textContent = c.group;
        list.appendChild(g);
        lastGroup = c.group;
      }
      const li = document.createElement('li');
      li.className = 'cp-item';
      li.id = 'cp-opt-' + i;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', String(i === active));
      const label = document.createElement('span');
      label.className = 'cp-label';
      label.textContent = c.label;
      const hint = document.createElement('span');
      hint.className = 'cp-hint';
      hint.textContent = c.hint;
      li.append(label, hint);
      li.addEventListener('pointermove', () => { if (active !== i) { active = i; mark(); } });
      li.addEventListener('click', () => runActive(i));
      list.appendChild(li);
    });
    mark();
  }

  function mark() {
    list.querySelectorAll('.cp-item').forEach(li => {
      const on = li.id === 'cp-opt-' + active;
      li.setAttribute('aria-selected', String(on));
      if (on) li.scrollIntoView({ block: 'nearest' });
    });
    input.setAttribute('aria-activedescendant', 'cp-opt-' + active);
  }

  function runActive(i = active) {
    const c = items[i];
    if (!c) return;
    close();
    // after close so jumps scroll the page, not a page that's inert
    requestAnimationFrame(() => c.run());
  }

  function openPalette() {
    if (!root.hidden) return;
    if (document.getElementById('mobile-menu')?.classList.contains('open')) {
      document.getElementById('menu-toggle')?.click();
    }
    lastFocus = document.activeElement;
    root.hidden = false;
    fp?.setAttribute('inert', '');
    input.value = '';
    active = 0;
    render();
    requestAnimationFrame(() => { root.classList.add('open'); input.focus(); });
  }
  function close() {
    if (root.hidden) return;
    root.classList.remove('open');
    root.hidden = true;
    fp?.removeAttribute('inert');
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
  }

  input.addEventListener('input', () => { active = 0; render(); });
  root.querySelector('.cp-backdrop').addEventListener('click', close);
  // Handle keys here and stop them, so main.js's arrow-key section jumps
  // don't fire while the palette is open.
  root.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'ArrowDown') { e.preventDefault(); active = (active + 1) % items.length; mark(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); active = (active - 1 + items.length) % items.length; mark(); }
    else if (e.key === 'Enter') { e.preventDefault(); runActive(); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'Tab') { e.preventDefault(); input.focus(); } // focus stays in the dialog
    else if (isShortcut(e)) { e.preventDefault(); close(); }
  });

  // Ctrl/⌘ + Shift + Space: Ctrl K is Firefox's search bar and Ctrl Shift P
  // its private window; this combo isn't a browser shortcut.
  function isShortcut(e) { return (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.code === 'Space'; }
  window.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (isShortcut(e)) { e.preventDefault(); openPalette(); }
    else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); openPalette(); }
  });

  // Visible trigger in the nav, for anyone who doesn't know the shortcut
  const btn = document.getElementById('cp-open');
  if (btn) {
    btn.querySelector('.cp-key').textContent = isMac ? '⌘ ⇧ Space' : 'Ctrl ⇧ Space';
    btn.addEventListener('click', openPalette);
  }
})();
