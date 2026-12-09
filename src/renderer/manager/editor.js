// Editor: Leisten-Builder, Widget-Code, Mod-Editor, Wallpaper-Studio
(function () {
  const { h, toast, form, code, confirm, debounce, uid, clone, wallpaperSrcdoc } = UI;
  const W = BWWidgets;

  const TABS = [
    ['bar', 'Leisten-Builder'], ['widget', 'Widget-Code'], ['mod', 'Mod-Editor'], ['wallpaper', 'Wallpaper-Studio']
  ];

  async function mount(root, app, params) {
    let cleanup = null;
    const tabs = h('div', { class: 'ed-tabs' });
    const body = h('div', { class: 'ed-body' });
    root.append(tabs, body);
    const open = async (tab, id) => {
      if (cleanup) { try { cleanup(); } catch {} cleanup = null; }
      tabs.innerHTML = '';
      TABS.forEach(([k, label]) => tabs.append(h('button', { class: k === tab ? 'active' : '', onClick: () => open(k) }, label)));
      body.innerHTML = '';
      cleanup = await ({ bar: barBuilder, widget: widgetEditor, mod: modEditor, wallpaper: wallpaperStudio })[tab](body, { id, app, reopen: (i) => open(tab, i) });
    };
    await open(params.tab || 'bar', params.id);
    return () => cleanup && cleanup();
  }

  function listPanel(items, activeId, onPick, onNew, newLabel) {
    const presets = items.filter(i => i.preset), own = items.filter(i => !i.preset);
    const mk = (i) => h('div', { class: 'item' + (i.id === activeId ? ' active' : ''), onClick: () => onPick(i.id) }, h('span', {}, i.name));
    return h('div', { class: 'ed-list' },
      h('button', { class: 'btn btn-primary', onClick: onNew }, newLabel),
      h('h4', {}, 'Eigene'), own.length ? own.map(mk) : h('div', { class: 'hint', style: { padding: '0 4px' } }, 'Noch nichts erstellt.'),
      h('h4', {}, 'Vorlagen (werden kopiert)'), presets.map(mk));
  }

  function logTo(consoleEl, text, cls) {
    const line = h('div', { class: cls || '' }, text);
    consoleEl.appendChild(line); consoleEl.scrollTop = consoleEl.scrollHeight;
  }

  // =================================================================== Leisten-Builder
  async function barBuilder(body, { id, reopen }) {
    const [list, customWidgets, cfg] = await Promise.all([bw.bars.list(), bw.widgets.list(), bw.config.get()]);
    let src = id ? list.find(b => b.id === id) : null;
    let bar = src ? clone(src) : {
      name: 'Meine Leiste', description: '', position: 'top', height: 36, floating: true, margin: { x: 10, y: 6 }, widgetStyle: 'pill',
      style: { background: 'rgba(13,13,20,0.85)', foreground: '#e8e6f0', accent: '#4f8cff', accent2: '#a855f7', radius: 14, border: 'rgba(79,140,255,0.35)', fontSize: 13, widgetBackground: 'rgba(79,140,255,0.08)' },
      left: [{ type: 'start' }], center: [{ type: 'clock' }], right: [{ type: 'cpu' }, { type: 'memory' }]
    };
    if (bar.preset) { bar.name += ' (Kopie)'; delete bar.id; delete bar.preset; }
    for (const z of ['left', 'center', 'right']) bar[z] = (bar[z] || []).map(w => ({ ...w, uid: w.uid || uid(), options: w.options || {} }));
    bar.margin = bar.margin || { x: 0, y: 0 }; bar.style = bar.style || {};
    let selected = null, built = null, dirty = false;

    const stageScreen = h('div', { class: 'stage-screen' });
    const stage = h('div', { class: 'stage' }, stageScreen, h('div', { class: 'hint', style: { marginTop: '10px' } }, 'Widgets aus der Palette in einen Bereich (links / Mitte / rechts) ziehen. Widgets in der Leiste lassen sich verschieben, anklicken zum Bearbeiten oder in den Papierkorb ziehen.'));
    const side = h('div', { class: 'ed-side' });
    const nameInput = h('input', { type: 'text', value: bar.name, onInput: (e) => { bar.name = e.target.value; dirty = true; } });

    const findInst = (u) => { for (const z of ['left', 'center', 'right']) { const i = bar[z].findIndex(w => w.uid === u); if (i >= 0) return { zone: z, index: i, inst: bar[z][i] }; } return null; };

    function renderStage() {
      if (built) built.destroy();
      stageScreen.className = 'stage-screen' + (bar.position === 'bottom' ? ' bottom' : '');
      built = UI.scaledBar(stageScreen, bar, { preview: true, customWidgets }, 1000);
      const holder = stageScreen;
      holder.querySelectorAll('.bw-zone').forEach(zone => {
        zone.querySelectorAll(':scope > .w').forEach(el => {
          el.draggable = true;
          if (el.dataset.uid === selected) el.classList.add('selected');
          el.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/bw-move', el.dataset.uid); el.classList.add('dragging'); });
          el.addEventListener('dragend', () => el.classList.remove('dragging'));
          el.addEventListener('click', (e) => { e.stopPropagation(); selected = el.dataset.uid; renderStage(); renderSide(); });
        });
        let marker = null;
        const indexAt = (x) => { const kids = [...zone.querySelectorAll(':scope > .w')]; let i = 0; for (const k of kids) { const r = k.getBoundingClientRect(); if (x > r.left + r.width / 2) i++; } return { i, kids }; };
        zone.addEventListener('dragover', (e) => {
          e.preventDefault(); zone.classList.add('drop');
          const { i, kids } = indexAt(e.clientX);
          if (!marker) marker = h('div', { class: 'drop-marker' });
          if (kids[i]) zone.insertBefore(marker, kids[i]); else zone.appendChild(marker);
        });
        zone.addEventListener('dragleave', (e) => { if (!zone.contains(e.relatedTarget)) { zone.classList.remove('drop'); if (marker) { marker.remove(); marker = null; } } });
        zone.addEventListener('drop', (e) => {
          e.preventDefault(); zone.classList.remove('drop'); if (marker) { marker.remove(); marker = null; }
          let { i } = indexAt(e.clientX);
          const z = zone.dataset.zone;
          const newType = e.dataTransfer.getData('text/bw-new');
          const moveUid = e.dataTransfer.getData('text/bw-move');
          if (newType) {
            const inst = newType.startsWith('custom:') ? { type: 'custom', options: { widgetId: newType.slice(7) } } : { type: newType, options: {} };
            inst.uid = uid(); bar[z].splice(i, 0, inst); selected = inst.uid;
          } else if (moveUid) {
            const f = findInst(moveUid); if (!f) return;
            if (f.zone === z && f.index < i) i--;
            bar[f.zone].splice(f.index, 1); bar[z].splice(i, 0, f.inst);
          }
          dirty = true; renderStage(); renderSide();
        });
      });
    }

    function renderSide() {
      side.innerHTML = '';
      const f = selected && findInst(selected);
      if (!f) { side.append(h('h3', {}, 'Widget-Einstellungen'), h('p', { class: 'hint' }, 'Klicke ein Widget in der Leiste an, um es zu bearbeiten.')); }
      else {
        const def = W.DEFS[f.inst.type];
        const values = { ...(def ? def.defaults : {}), ...f.inst.options };
        side.append(
          h('h3', {}, def ? def.name : f.inst.type), h('p', { class: 'hint' }, def ? def.description : ''),
          def && def.schema.length ? form(def.schema, values, (k, v) => { f.inst.options[k] = v; dirty = true; rerender(); }, { customWidgets }) : h('p', { class: 'hint' }, 'Keine Einstellungen.'),
          h('div', { class: 'row', style: { marginTop: '14px' } },
            h('button', { class: 'btn btn-sm', onClick: () => { const c = clone(f.inst); c.uid = uid(); bar[f.zone].splice(f.index + 1, 0, c); dirty = true; renderStage(); } }, 'Duplizieren'),
            h('button', { class: 'btn btn-sm btn-danger', onClick: () => { bar[f.zone].splice(f.index, 1); selected = null; dirty = true; renderStage(); renderSide(); } }, 'Entfernen')));
      }
      const trash = h('div', { class: 'trash' }, '🗑 Hierher ziehen zum Entfernen');
      trash.addEventListener('dragover', (e) => { e.preventDefault(); trash.classList.add('drop'); });
      trash.addEventListener('dragleave', () => trash.classList.remove('drop'));
      trash.addEventListener('drop', (e) => { e.preventDefault(); trash.classList.remove('drop'); const f2 = findInst(e.dataTransfer.getData('text/bw-move')); if (f2) { bar[f2.zone].splice(f2.index, 1); if (selected === f2.inst.uid) selected = null; dirty = true; renderStage(); renderSide(); } });
      side.append(trash);
    }

    const palette = h('div', { class: 'palette' },
      Object.entries(W.DEFS).filter(([k]) => k !== 'custom').map(([k, d]) => h('div', { class: 'pw', draggable: 'true', title: d.description, onDragstart: (e) => e.dataTransfer.setData('text/bw-new', k), html: `${W.ICONS[d.icon] || ''}<span>${W.esc(d.name)}</span>` })),
      customWidgets.map(cw => h('div', { class: 'pw', draggable: 'true', title: cw.description || '', onDragstart: (e) => e.dataTransfer.setData('text/bw-new', 'custom:' + cw.id), html: `${W.ICONS.code}<span>${W.esc(cw.name)}</span>` })));

    const rerender = debounce(() => { renderStage(); }, 200);
    const s = bar.style;
    const designValues = {
      position: bar.position, height: bar.height, floating: !!bar.floating, marginX: bar.margin.x || 0, marginY: bar.margin.y || 0, widgetStyle: bar.widgetStyle || 'pill',
      background: s.background, foreground: s.foreground, accent: s.accent, accent2: s.accent2, border: s.border, widgetBackground: s.widgetBackground, radius: s.radius ?? 12, fontSize: s.fontSize || 13, fontFamily: s.fontFamily || ''
    };
    const designForm = form([
      { key: 'position', label: 'Position', type: 'select', options: [['top', 'Oben'], ['bottom', 'Unten']] },
      { key: 'height', label: 'Höhe (px)', type: 'range', min: 24, max: 64 },
      { key: 'floating', label: 'Schwebend (mit Abstand & runden Ecken)', type: 'bool' },
      { key: 'marginX', label: 'Abstand seitlich', type: 'range', min: 0, max: 600, step: 2 },
      { key: 'marginY', label: 'Abstand oben/unten', type: 'range', min: 0, max: 24 },
      { key: 'widgetStyle', label: 'Widget-Stil', type: 'select', options: [['pill', 'Kapseln'], ['block', 'Blöcke'], ['flat', 'Flach']] },
      { key: 'background', label: 'Hintergrund (Farbe oder rgba)', type: 'color' },
      { key: 'foreground', label: 'Textfarbe', type: 'color' },
      { key: 'accent', label: 'Akzent 1', type: 'color' },
      { key: 'accent2', label: 'Akzent 2', type: 'color' },
      { key: 'border', label: 'Rahmen', type: 'color' },
      { key: 'widgetBackground', label: 'Widget-Hintergrund', type: 'color' },
      { key: 'radius', label: 'Eckenradius', type: 'range', min: 0, max: 32 },
      { key: 'fontSize', label: 'Schriftgröße', type: 'range', min: 10, max: 20 },
      { key: 'fontFamily', label: 'Schriftart (CSS, leer = Inter)', type: 'text' }
    ], designValues, (k, v) => {
      if (k === 'position' || k === 'height' || k === 'widgetStyle') bar[k] = v;
      else if (k === 'floating') bar.floating = v;
      else if (k === 'marginX') bar.margin.x = v; else if (k === 'marginY') bar.margin.y = v;
      else bar.style[k] = v;
      dirty = true; rerender();
    });

    const cssWrap = h('div', { class: 'code-wrap', style: { height: '200px', flex: 'none' } });
    const save = async (activate) => {
      const data = clone(bar);
      for (const z of ['left', 'center', 'right']) data[z] = data[z].map(({ uid: _u, ...rest }) => rest);
      const newId = await bw.bars.save(data);
      bar.id = newId; dirty = false;
      if (activate) await bw.bars.activate(newId);
      toast(activate ? 'Gespeichert und aktiviert' : 'Gespeichert', 'ok');
      return newId;
    };

    body.append(
      listPanel(list, bar.id, (i) => reopen(i), () => reopen(null), '+ Neue Leiste'),
      h('div', { class: 'ed-main' },
        h('div', { class: 'ed-toolbar' }, h('b', {}, 'Name'), nameInput, h('div', { class: 'grow' }),
          h('button', { class: 'btn', onClick: () => bw.bars.exportFile({ ...bar }) }, 'Exportieren'),
          h('button', { class: 'btn', onClick: () => save(false) }, 'Speichern'),
          h('button', { class: 'btn btn-primary', onClick: () => save(true) }, 'Speichern & aktivieren')),
        h('div', { class: 'ed-split' },
          h('div', { class: 'ed-col' },
            stage,
            h('div', { class: 'section' }, h('h3', {}, 'Widgets (ziehen)'), palette),
            h('div', { class: 'section' }, h('h3', {}, 'Design'), designForm),
            h('div', { class: 'section' }, h('h3', {}, 'Eigenes CSS'), h('p', { class: 'hint' }, 'Klassen: .bw-bar, .bw-zone-left/-center/-right, .w, .w-clock, .w-cpu, … Variablen: --bar-accent, --bar-bg, …'), cssWrap)),
          side)));
    code(cssWrap, bar.css || '', 'css', (v) => { bar.css = v; dirty = true; rerender(); });
    renderStage(); renderSide();
    return () => { if (built) built.destroy(); };
  }

  // =================================================================== Widget-Code
  const WIDGET_TEMPLATE = {
    name: 'Mein Widget', description: '',
    html: '<span class="mein-widget">👋 <b class="wert">…</b></span>',
    css: '.mein-widget b { color: var(--bar-accent); }',
    js: `// el    = das Widget-Element
// api   = Hilfsfunktionen (siehe rechts)
// props = eigene Werte
const wert = api.$('.wert');

// jede Sekunde aktualisieren
api.every(1000, () => {
  wert.textContent = api.formatDate(new Date(), 'HH:mm:ss');
});

// Systemwerte abonnieren: 'cpu', 'memory', 'network', 'disk:C', 'activeWindow', 'uptime'
// api.on('cpu', (prozent) => { ... });

// PowerShell ausführen:
// const r = await api.run('Get-Date'); r.stdout

// Klick:
el.onclick = () => api.open('https://moinmeister3751.de');`
  };

  async function widgetEditor(body, { id, reopen }) {
    const [list, bars, cfg] = await Promise.all([bw.widgets.list(), bw.bars.list(), bw.config.get()]);
    const src = id ? list.find(w => w.id === id) : null;
    const wd = src ? clone(src) : clone(WIDGET_TEMPLATE);
    if (wd.preset) { wd.name += ' (Kopie)'; delete wd.id; delete wd.preset; }
    const activeBar = bars.find(b => b.id === cfg.bar.active) || bars[0];
    const consoleEl = h('div', { class: 'console' });
    const previewHolder = h('div', { class: 'stage-screen' });
    const preview = h('div', { class: 'stage' }, previewHolder);
    let built = null;
    const run = debounce(() => {
      if (built) built.destroy();
      consoleEl.innerHTML = '';
      const origErr = console.error;
      console.error = (...a) => { logTo(consoleEl, a.map(String).join(' '), 'err'); origErr(...a); };
      const pv = { ...clone(activeBar), left: [{ type: 'start' }], center: [{ type: 'custom', options: { widgetId: '__preview' } }], right: [{ type: 'clock' }] };
      built = UI.scaledBar(previewHolder, pv, { preview: true, customWidgets: [{ ...wd, id: "__preview" }] }, 900);
      setTimeout(() => { console.error = origErr; }, 50);
      logTo(consoleEl, 'Vorschau aktualisiert ' + new Date().toLocaleTimeString(), 'ok');
    }, 500);

    const codeTabs = h('div', { class: 'code-tabs' });
    const wraps = { js: h('div', { class: 'code-wrap' }), html: h('div', { class: 'code-wrap', style: { display: 'none' } }), css: h('div', { class: 'code-wrap', style: { display: 'none' } }) };
    const cms = {};
    const showTab = (k) => { codeTabs.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.k === k)); for (const [kk, w] of Object.entries(wraps)) w.style.display = kk === k ? '' : 'none'; cms[k] && cms[k].refresh(); };
    [['js', 'JavaScript'], ['html', 'HTML'], ['css', 'CSS']].forEach(([k, l]) => codeTabs.append(h('button', { 'data-k': k, onClick: () => showTab(k) }, l)));

    const save = async () => { const newId = await bw.widgets.save(wd); wd.id = newId; toast('Widget gespeichert – im Leisten-Builder findest du es in der Palette.', 'ok', 4500); };
    body.append(
      listPanel(list, wd.id, (i) => reopen(i), () => reopen(null), '+ Neues Widget'),
      h('div', { class: 'ed-main' },
        h('div', { class: 'ed-toolbar' }, h('b', {}, 'Name'), h('input', { type: 'text', value: wd.name, onInput: (e) => wd.name = e.target.value }),
          h('input', { type: 'text', value: wd.description || '', placeholder: 'Beschreibung', onInput: (e) => wd.description = e.target.value }),
          h('div', { class: 'grow' }),
          wd.id && !wd.preset ? h('button', { class: 'btn btn-danger', onClick: async () => { if (await confirm('Widget löschen?', wd.name)) { await bw.widgets.remove(wd.id); reopen(null); } } }, 'Löschen') : null,
          h('button', { class: 'btn btn-primary', onClick: save }, 'Speichern')),
        h('div', { class: 'ed-split' },
          h('div', { class: 'ed-col' }, preview, codeTabs, wraps.js, wraps.html, wraps.css, consoleEl),
          h('div', { class: 'ed-side' },
            h('h3', {}, 'API'),
            h('pre', { class: 'hint', style: { whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)', fontSize: '12px', lineHeight: 1.55 } },
`api.$(selector)        Element im Widget finden
api.every(ms, fn)      Funktion regelmäßig ausführen
api.on(key, fn)        Systemwerte abonnieren:
   'cpu'           → Prozent
   'memory'        → {percent, used, total}
   'disk:C'        → {percent, free, total}
   'network'       → {down, up} Bytes/s
   'activeWindow'  → {title, process}
   'uptime'        → Sekunden
api.run(ps)            PowerShell → {stdout, stderr}
api.open(ziel)         Programm/Ordner/URL öffnen
api.formatDate(d, f)   z. B. 'HH:mm', 'dddd'
api.formatBytes(n)     1536 → "1.5 KB"
api.preview            true im Editor

return () => {}        optional: Aufräumen`),
            h('p', { class: 'hint' }, 'Tipp: Speichern, dann im Leisten-Builder aus der Palette in deine Leiste ziehen.')))));
    cms.js = code(wraps.js, wd.js, 'javascript', (v) => { wd.js = v; run(); });
    cms.html = code(wraps.html, wd.html, 'htmlmixed', (v) => { wd.html = v; run(); });
    cms.css = code(wraps.css, wd.css, 'css', (v) => { wd.css = v; run(); });
    showTab('js'); run();
    return () => { if (built) built.destroy(); };
  }

  // =================================================================== Mod-Editor
  const MOD_TEMPLATE = {
    name: 'Meine Mod', description: 'Was macht diese Mod?', category: 'Eigene', restartExplorer: false, admin: false,
    check: "# Gibt $true zurück, wenn die Mod aktiv ist\n(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'HideFileExt' -ErrorAction SilentlyContinue).HideFileExt -eq 0",
    apply: "# Wird beim Einschalten ausgeführt\nSet-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'HideFileExt' -Value 0",
    revert: "# Wird beim Ausschalten ausgeführt\nSet-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced' -Name 'HideFileExt' -Value 1"
  };

  async function modEditor(body, { id, reopen }) {
    const list = await bw.mods.list();
    const src = id ? list.find(m => m.id === id) : null;
    const md = src ? clone(src) : clone(MOD_TEMPLATE);
    if (md.preset) { md.name += ' (Kopie)'; md.category = 'Eigene'; delete md.id; delete md.preset; }
    const consoleEl = h('div', { class: 'console', style: { height: '180px' } }, 'Hier erscheint die Ausgabe deiner Tests.');
    const codeTabs = h('div', { class: 'code-tabs' });
    const wraps = { check: h('div', { class: 'code-wrap' }), apply: h('div', { class: 'code-wrap' }), revert: h('div', { class: 'code-wrap' }) };
    const cms = {};
    let current = 'apply';
    const showTab = (k) => { current = k; codeTabs.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.k === k)); for (const [kk, w] of Object.entries(wraps)) w.style.display = kk === k ? '' : 'none'; cms[k] && cms[k].refresh(); };
    [['check', 'Prüfen'], ['apply', 'Aktivieren'], ['revert', 'Deaktivieren']].forEach(([k, l]) => codeTabs.append(h('button', { 'data-k': k, onClick: () => showTab(k) }, l)));
    const test = async (k) => {
      logTo(consoleEl, `\n▶ ${({ check: 'Prüfen', apply: 'Aktivieren', revert: 'Deaktivieren' })[k]} …`);
      const r = await bw.mods.test(md[k]);
      if (r.stdout) logTo(consoleEl, r.stdout);
      if (r.stderr) logTo(consoleEl, r.stderr, 'err');
      logTo(consoleEl, `Exit-Code ${r.code}`, r.code === 0 ? 'ok' : 'err');
    };
    const values = { name: md.name, description: md.description, category: md.category, restartExplorer: !!md.restartExplorer, admin: !!md.admin };
    body.append(
      listPanel(list, md.id, (i) => reopen(i), () => reopen(null), '+ Neue Mod'),
      h('div', { class: 'ed-main' },
        h('div', { class: 'ed-toolbar' },
          h('button', { class: 'btn', onClick: () => test(current) }, '▶ Aktuellen Tab testen'),
          h('button', { class: 'btn', onClick: () => test('check') }, 'Status prüfen'),
          h('div', { class: 'grow' }),
          md.id && !md.preset ? h('button', { class: 'btn btn-danger', onClick: async () => { if (await confirm('Mod löschen?', md.name)) { await bw.mods.remove(md.id); reopen(null); } } }, 'Löschen') : null,
          h('button', { class: 'btn btn-primary', onClick: async () => { md.id = await bw.mods.save(md); toast('Mod gespeichert – sie erscheint jetzt unter „Mods“.', 'ok'); } }, 'Speichern')),
        h('div', { class: 'ed-split' },
          h('div', { class: 'ed-col' }, codeTabs, wraps.check, wraps.apply, wraps.revert, consoleEl),
          h('div', { class: 'ed-side' },
            h('h3', {}, 'Mod-Details'),
            form([{ key: 'name', label: 'Name', type: 'text' }, { key: 'description', label: 'Beschreibung', type: 'textarea' }, { key: 'category', label: 'Kategorie', type: 'text' }, { key: 'restartExplorer', label: 'Explorer danach neu starten', type: 'bool' }, { key: 'admin', label: 'Braucht Adminrechte (UAC)', type: 'bool' }],
              values, (k, v) => { md[k] = v; }),
            h('p', { class: 'hint', style: { marginTop: '16px', lineHeight: 1.6 } }, 'Eine Mod besteht aus drei PowerShell-Skripten: „Prüfen“ gibt $true/$false zurück, „Aktivieren“ und „Deaktivieren“ ändern das System. Teste vorsichtig – Registry-Änderungen wirken sofort.')))));
    for (const k of ['check', 'apply', 'revert']) cms[k] = code(wraps[k], md[k] || '', 'powershell', (v) => { md[k] = v; });
    showTab('apply');
  }

  // =================================================================== Wallpaper-Studio
  const CODE_TEMPLATE = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8">
<style>html,body{margin:0;height:100%;overflow:hidden;background:#0d0d14}canvas{display:block}</style>
</head><body><canvas></canvas>
<script>
// Eigenschaften aus der App (siehe Tab „Eigenschaften“)
const DEF = { color: '#4f8cff', speed: 1 };
let P = Object.assign({}, DEF, (window.bwWallpaper && window.bwWallpaper.props) || {});
addEventListener('bw-props', e => P = Object.assign({}, DEF, e.detail));

const cv = document.querySelector('canvas'), ctx = cv.getContext('2d');
function resize() { cv.width = innerWidth; cv.height = innerHeight; }
addEventListener('resize', resize); resize();

let t = 0;
function frame() {
  t += 0.016 * P.speed;
  ctx.fillStyle = 'rgba(13,13,20,0.2)';
  ctx.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 12; i++) {
    const x = cv.width / 2 + Math.cos(t + i * 0.52) * cv.width * 0.3;
    const y = cv.height / 2 + Math.sin(t * 1.3 + i * 0.52) * cv.height * 0.3;
    ctx.fillStyle = P.color;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  }
  requestAnimationFrame(frame);
}
frame();
</script></body></html>`;
  const CODE_PROPS = { color: { label: 'Farbe', type: 'color', value: '#4f8cff' }, speed: { label: 'Tempo', type: 'range', min: 0.1, max: 3, step: 0.1, value: 1 } };

  async function wallpaperStudio(body, { id, reopen }) {
    const list = (await bw.wallpapers.list()).filter(w => w.type === 'html');
    const src = id ? list.find(w => w.id === id) : null;
    let meta, scene = null, html = null;
    if (src) {
      meta = { name: src.name, description: src.description || '', type: 'html', entry: src.entry || 'index.html', author: src.author || 'Du', properties: src.properties || {} };
      const sj = await bw.wallpapers.readFile(src.id, 'scene.json');
      if (sj) { try { scene = JSON.parse(sj); } catch {} }
      if (!scene) html = await bw.wallpapers.readFile(src.id, meta.entry);
    } else { meta = { name: 'Mein Wallpaper', description: '', type: 'html', entry: 'index.html', author: 'Du', properties: {} }; scene = Scene.defaultScene(); }
    let wpId = src && !src.preset ? src.id : null;
    if (src && src.preset) meta.name += ' (Kopie)';
    const baseUrl = src && src.preset ? src.dirUrl : null;

    const main = h('div', { class: 'ed-main' });
    body.append(listPanel(list, wpId, (i) => reopen(i), () => reopen(null), '+ Neues Wallpaper'), main);

    const save = async (activate) => {
      const files = scene ? { 'index.html': Scene.generate(scene, meta.name), 'scene.json': JSON.stringify(scene, null, 2) } : { 'index.html': html };
      if (scene) meta.properties = {};
      wpId = await bw.wallpapers.save({ id: wpId, meta, files });
      if (activate) await bw.wallpapers.activate(wpId);
      toast(activate ? 'Gespeichert und als Wallpaper gesetzt' : 'Gespeichert', 'ok');
    };
    const toolbar = (extra) => h('div', { class: 'ed-toolbar' },
      h('b', {}, 'Name'), h('input', { type: 'text', value: meta.name, onInput: (e) => meta.name = e.target.value }),
      h('span', { class: 'badge ' + (scene ? 'badge-primary' : 'badge-accent') }, scene ? 'Visuell (Drag & Drop)' : 'Code'),
      extra, h('div', { class: 'grow' }),
      wpId ? h('button', { class: 'btn btn-danger', onClick: async () => { if (await confirm('Wallpaper löschen?', meta.name)) { await bw.wallpapers.remove(wpId); reopen(null); } } }, 'Löschen') : null,
      h('button', { class: 'btn', onClick: () => save(false) }, 'Speichern'),
      h('button', { class: 'btn btn-primary', onClick: () => save(true) }, 'Speichern & setzen'));

    let cleanupFns = [];
    const render = () => {
      cleanupFns.forEach(f => f()); cleanupFns = [];
      main.innerHTML = '';
      if (scene) visual(); else codeMode();
    };

    // ---------- Visueller Modus
    function visual() {
      let selected = null;
      const screen = h('div', { class: 'studio-screen' });
      const overlay = h('div', { class: 'studio-overlay' });
      const frame = h('iframe', { sandbox: 'allow-scripts' });
      frame.style.width = '1920px'; frame.style.height = '1080px';
      frame.srcdoc = Scene.generate(scene, meta.name);
      screen.append(frame, overlay);
      const fit = () => { frame.style.transform = `scale(${screen.clientWidth / 1920})`; };
      const ro = new ResizeObserver(fit); ro.observe(screen); cleanupFns.push(() => ro.disconnect());
      const push = () => frame.contentWindow && frame.contentWindow.postMessage({ bwScene: clone(scene) }, '*');
      const side = h('div');
      const layerList = h('div', { class: 'layer-list' });

      function renderHandles() {
        overlay.innerHTML = '';
        for (const l of scene.layers) {
          const k = Scene.KINDS[l.kind]; if (!k.positioned) continue;
          const sz = Math.max(4, l.kind === 'text' ? l.size * Math.max(3, (l.text || '').length) * 0.55 : l.kind === 'clock' ? l.size * 2.8 : l.size);
          const hgt = l.kind === 'orb' ? l.size * 16 / 9 : l.kind === 'image' ? l.size * 0.6 * 16 / 9 : (l.kind === 'clock' ? l.size * (l.showDate ? 1.5 : 1.1) : l.size * 1.2) * 16 / 9;
          const el = h('div', { class: 'handle' + (selected === l.id ? ' selected' : ''), style: { left: l.x + '%', top: l.y + '%', width: sz + '%', height: hgt + '%' } }, h('span', {}, k.name));
          el.addEventListener('pointerdown', (e) => {
            e.preventDefault(); selected = l.id; renderSide(); renderHandles(); renderLayers();
            const r = overlay.getBoundingClientRect();
            const move = (ev) => { l.x = Math.round(Math.min(100, Math.max(0, (ev.clientX - r.left) / r.width * 100)) * 10) / 10; l.y = Math.round(Math.min(100, Math.max(0, (ev.clientY - r.top) / r.height * 100)) * 10) / 10; const hEl = overlay.querySelector('.handle.selected'); if (hEl) { hEl.style.left = l.x + '%'; hEl.style.top = l.y + '%'; } push(); };
            const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); renderSide(); };
            addEventListener('pointermove', move); addEventListener('pointerup', up);
          });
          overlay.appendChild(el);
        }
      }
      overlay.addEventListener('pointerdown', (e) => { if (e.target === overlay) { selected = null; renderSide(); renderHandles(); renderLayers(); } });
      overlay.addEventListener('dragover', (e) => { e.preventDefault(); overlay.classList.add('drop'); });
      overlay.addEventListener('dragleave', () => overlay.classList.remove('drop'));
      overlay.addEventListener('drop', (e) => {
        e.preventDefault(); overlay.classList.remove('drop');
        const kind = e.dataTransfer.getData('text/bw-layer'); if (!kind) return;
        const r = overlay.getBoundingClientRect();
        const l = { id: uid(), kind, ...clone(Scene.KINDS[kind].defaults) };
        if (Scene.KINDS[kind].positioned) { l.x = Math.round((e.clientX - r.left) / r.width * 1000) / 10; l.y = Math.round((e.clientY - r.top) / r.height * 1000) / 10; }
        scene.layers.push(l); selected = l.id; push(); renderHandles(); renderLayers(); renderSide();
      });

      function renderLayers() {
        layerList.innerHTML = '';
        layerList.append(h('div', { class: 'item' + (selected === '__bg' ? ' active' : ''), onClick: () => { selected = '__bg'; renderSide(); renderLayers(); renderHandles(); } }, h('span', {}, '🎨 Hintergrund')));
        scene.layers.forEach((l) => layerList.append(h('div', { class: 'item' + (selected === l.id ? ' active' : ''), onClick: () => { selected = l.id; renderSide(); renderLayers(); renderHandles(); } },
          h('span', {}, `${Scene.KINDS[l.kind].icon}  ${Scene.KINDS[l.kind].name}${l.kind === 'text' ? ': ' + (l.text || '').slice(0, 12) : ''}`))));
      }
      function renderSide() {
        side.innerHTML = '';
        if (selected === '__bg') {
          side.append(h('h3', {}, 'Hintergrund'), form(Scene.BG_SCHEMA, scene.background, () => push()));
        } else {
          const l = scene.layers.find(x => x.id === selected);
          if (!l) { side.append(h('h3', {}, 'Eigenschaften'), h('p', { class: 'hint', style: { lineHeight: 1.6 } }, 'Ziehe Elemente aus der linken Palette auf die Vorschau. Klicke ein Element an, um es zu bearbeiten, oder verschiebe es mit der Maus.')); return; }
          const k = Scene.KINDS[l.kind];
          const idx = scene.layers.indexOf(l);
          side.append(h('h3', {}, k.name), form(k.schema, l, () => { push(); renderHandles(); }),
            h('div', { class: 'row', style: { marginTop: '14px' } },
              h('button', { class: 'btn btn-sm', disabled: idx === 0, onClick: () => { scene.layers.splice(idx, 1); scene.layers.splice(idx - 1, 0, l); push(); renderLayers(); renderSide(); } }, '↑ Nach hinten'),
              h('button', { class: 'btn btn-sm', disabled: idx === scene.layers.length - 1, onClick: () => { scene.layers.splice(idx, 1); scene.layers.splice(idx + 1, 0, l); push(); renderLayers(); renderSide(); } }, '↓ Nach vorne'),
              h('button', { class: 'btn btn-sm btn-danger', onClick: () => { scene.layers.splice(idx, 1); selected = null; push(); renderHandles(); renderLayers(); renderSide(); } }, 'Löschen')));
        }
      }
      const palette = h('div', { class: 'palette' }, Object.entries(Scene.KINDS).map(([k, d]) =>
        h('div', { class: 'pw', draggable: 'true', onDragstart: (e) => e.dataTransfer.setData('text/bw-layer', k) }, h('b', { style: { fontSize: '18px' } }, d.icon), d.name)));
      main.append(
        toolbar(h('button', { class: 'btn', onClick: async () => { if (await confirm('In Code umwandeln?', 'Das Wallpaper wird als HTML/JavaScript weiterbearbeitet. Der visuelle Editor steht danach für dieses Wallpaper nicht mehr zur Verfügung.')) { html = Scene.generate(scene, meta.name); scene = null; render(); } } }, '</> Als Code bearbeiten')),
        h('div', { class: 'ed-split' },
          h('div', { class: 'ed-col' }, h('div', { class: 'studio-stage' }, screen),
            h('div', { class: 'section', style: { borderTop: '1px solid var(--color-divider)' } }, h('h3', {}, 'Elemente – auf die Vorschau ziehen'), palette)),
          h('div', { class: 'ed-side' }, h('h3', {}, 'Ebenen'), layerList, h('hr', { style: { border: 0, borderTop: '1px solid var(--color-divider)', margin: '16px 0' } }), side)));
      renderLayers(); renderSide(); setTimeout(renderHandles, 50);
    }

    // ---------- Code-Modus
    function codeMode() {
      if (html == null) html = CODE_TEMPLATE;
      if (!src && !Object.keys(meta.properties).length) meta.properties = clone(CODE_PROPS);
      const screen = h('div', { class: 'live-preview', style: { margin: '0' } });
      let frame = null;
      const propsValues = () => Object.fromEntries(Object.entries(meta.properties || {}).map(([k, d]) => [k, d.value]));
      const refresh = debounce(() => { screen.innerHTML = ''; frame = Pages.scaledFrame(screen, wallpaperSrcdoc(html, propsValues(), baseUrl)); }, 700);
      const codeTabs = h('div', { class: 'code-tabs' });
      const wraps = { html: h('div', { class: 'code-wrap' }), props: h('div', { class: 'code-wrap', style: { display: 'none' } }) };
      const cms = {};
      const showTab = (k) => { codeTabs.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.k === k)); for (const [kk, w] of Object.entries(wraps)) w.style.display = kk === k ? '' : 'none'; cms[k] && cms[k].refresh(); };
      [['html', 'index.html'], ['props', 'Eigenschaften (JSON)']].forEach(([k, l]) => codeTabs.append(h('button', { 'data-k': k, onClick: () => showTab(k) }, l)));
      const errEl = h('div', { class: 'hint' });
      main.append(toolbar(null),
        h('div', { class: 'ed-split' },
          h('div', { class: 'ed-col' }, codeTabs, wraps.html, wraps.props),
          h('div', { class: 'ed-side', style: { width: '440px' } }, h('h3', {}, 'Live-Vorschau'), screen,
            h('p', { class: 'hint', style: { lineHeight: 1.6, marginTop: '12px' } }, 'Dein Wallpaper ist eine normale Webseite (HTML, CSS, JavaScript, Canvas, WebGL …). Eigenschaften aus dem JSON-Tab erscheinen in der App als Regler und kommen über window.bwWallpaper.props bzw. das Event „bw-props“ an.'), errEl)));
      cms.html = code(wraps.html, html, 'htmlmixed', (v) => { html = v; refresh(); });
      cms.props = code(wraps.props, JSON.stringify(meta.properties || {}, null, 2), { name: 'javascript', json: true }, (v) => {
        try { meta.properties = JSON.parse(v); errEl.textContent = ''; refresh(); } catch (e) { errEl.textContent = '⚠ JSON-Fehler: ' + e.message; }
      });
      showTab('html'); refresh();
    }
    render();
    return () => cleanupFns.forEach(f => f());
  }

  window.Editor = { mount };
})();
