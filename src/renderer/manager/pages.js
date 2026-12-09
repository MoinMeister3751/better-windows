// Seiten des Hauptfensters
(function () {
  const { h, toast, toggle, form, confirm, prompt, clone, wallpaperSrcdoc } = UI;
  const Pages = {};

  // iframe in 1920x1080 rendern und in den Container skalieren
  function scaledFrame(container, srcdoc, w = 1920, hgt = 1080) {
    const f = h('iframe', { sandbox: 'allow-scripts allow-same-origin', width: w, height: hgt });
    f.style.width = w + 'px'; f.style.height = hgt + 'px';
    f.srcdoc = srcdoc;
    container.appendChild(f);
    const fit = () => { f.style.transform = `scale(${container.clientWidth / w})`; };
    new ResizeObserver(fit).observe(container); fit();
    return f;
  }
  Pages.scaledFrame = scaledFrame;

  function barPreview(bar, customWidgets) {
    const box = h('div', { class: 'bar-preview' });
    requestAnimationFrame(() => UI.scaledBar(box, bar, { preview: true, customWidgets }));
    return box;
  }

  // ------------------------------------------------------------ Willkommen / Übersicht
  Pages.dashboard = async (root, app) => {
    const cfg = await bw.config.get();
    const [barsList, wps, modsList] = await Promise.all([bw.bars.list(), bw.wallpapers.list(), bw.mods.list()]);
    const bar = barsList.find(b => b.id === cfg.bar.active);
    const wp = wps.find(w => w.id === cfg.wallpaper.active);
    root.append(
      h('div', { class: 'hero' },
        h('h1', {}, 'Moin! Willkommen bei ', h('span', { class: 'gradient-text' }, 'Better Windows')),
        h('p', { class: 'muted', style: { maxWidth: '680px', lineHeight: 1.6 } },
          'Statusleiste, System-Mods und Live-Wallpaper in einer App. Alles startet mit fertigen Vorlagen – und im Editor baust du dir per Drag & Drop oder Code eigene Leisten, Widgets, Mods und Wallpaper.'),
        h('div', { class: 'row', style: { marginTop: '18px' } },
          h('button', { class: 'btn btn-primary', onClick: () => app.go('editor') }, '✎ Editor öffnen'),
          h('button', { class: 'btn', onClick: () => app.go('wallpapers') }, 'Wallpaper wählen'),
          h('button', { class: 'btn', onClick: () => app.go('mods') }, 'Mods ansehen'))),
      h('div', { class: 'grid' },
        h('div', { class: 'card' },
          h('div', { class: 'stat' }, h('h3', {}, 'Statusleiste'), toggle(cfg.bar.enabled, (v) => bw.config.set({ bar: { enabled: v } }))),
          h('p', { class: 'muted' }, bar ? bar.name : '–'),
          bar ? barPreview(bar, []) : null,
          h('button', { class: 'btn btn-sm', onClick: () => app.go('bars') }, 'Leisten verwalten')),
        h('div', { class: 'card' },
          h('div', { class: 'stat' }, h('h3', {}, 'Live-Wallpaper'), toggle(cfg.wallpaper.enabled, (v) => bw.config.set({ wallpaper: { enabled: v } }))),
          h('p', { class: 'muted' }, wp ? wp.name : '–'),
          wp && wp.previewUrl ? h('div', { class: 'wp-thumb', style: { backgroundImage: `url("${wp.previewUrl}")`, borderRadius: '12px', marginBottom: '14px' } }) : null,
          h('button', { class: 'btn btn-sm', onClick: () => app.go('wallpapers') }, 'Wallpaper verwalten')),
        h('div', { class: 'card' },
          h('h3', {}, 'Mods'),
          h('p', { class: 'muted' }, `${modsList.length} Mods verfügbar – z. B. klassisches Kontextmenü, Taskleiste links, Sekunden in der Uhr.`),
          h('p', { class: 'faint', style: { fontSize: '12.5px' } }, 'Jede Mod ist ein offenes PowerShell-Skript und lässt sich mit einem Klick rückgängig machen.'),
          h('button', { class: 'btn btn-sm', onClick: () => app.go('mods') }, 'Mods öffnen')))
    );
    if (cfg.firstRun) {
      bw.config.set({ firstRun: false });
      toast('Tipp: Better Windows läuft im Infobereich (Tray) weiter, wenn du dieses Fenster schließt.', 'info', 7000);
    }
  };
  Pages.welcome = Pages.dashboard;

  // ------------------------------------------------------------ Statusleisten
  Pages.bars = async (root, app) => {
    const cfg = await bw.config.get();
    const list = await bw.bars.list();
    const customWidgets = await bw.widgets.list();
    root.append(
      h('div', { class: 'page-head' },
        h('div', {}, h('h1', {}, 'Statusleiste'), h('p', {}, 'Wähle eine Leiste oder baue im Editor deine eigene.')),
        h('div', { class: 'row' },
          h('button', { class: 'btn', onClick: async () => { const id = await bw.bars.importFile(); if (id) { toast('Leiste importiert', 'ok'); app.reload(); } } }, 'Importieren'),
          h('button', { class: 'btn btn-primary', onClick: () => app.go('editor', { tab: 'bar', id: null }) }, '+ Neue Leiste'))),
      h('div', { class: 'card', style: { marginBottom: '20px' } },
        h('div', { class: 'row' },
          h('div', { class: 'row grow' }, toggle(cfg.bar.enabled, (v) => bw.config.set({ bar: { enabled: v } })), h('b', {}, 'Statusleiste anzeigen')),
          h('label', { class: 'row' }, h('span', { class: 'muted' }, 'Monitore'),
            h('select', { style: { width: '170px' }, onChange: (e) => bw.config.set({ bar: { monitors: e.target.value } }) },
              h('option', { value: 'primary', selected: cfg.bar.monitors === 'primary' }, 'Nur Hauptmonitor'),
              h('option', { value: 'all', selected: cfg.bar.monitors === 'all' }, 'Alle Monitore'))),
          h('label', { class: 'row' }, toggle(cfg.bar.reserveSpace, (v) => bw.config.set({ bar: { reserveSpace: v } })), h('span', { class: 'muted' }, 'Platz reservieren (maximierte Fenster überdecken die Leiste nicht)'))),
        (() => {
          const holder = h('label', { class: 'row', style: { marginTop: '14px' } }, h('span', { class: 'muted' }, 'Windows-Taskleiste wird geprüft …'));
          bw.mods.checkAll().then(st => {
            holder.innerHTML = '';
            holder.append(toggle(!!st['preset:auto-hide-taskbar'], async (v, input) => {
              input.disabled = true; const r = await bw.mods.set('preset:auto-hide-taskbar', v); input.disabled = false;
              toast(r.code === 0 ? (v ? 'Windows-Taskleiste wird automatisch ausgeblendet' : 'Windows-Taskleiste wieder sichtbar') : 'Fehler: ' + (r.stderr || ''), r.code === 0 ? 'ok' : 'error');
            }), h('span', { class: 'muted' }, 'Windows-Taskleiste automatisch ausblenden (erscheint, wenn die Maus an den unteren Rand fährt)'));
          });
          return holder;
        })()),
      h('div', { class: 'grid grid-wide' }, list.map(b => h('div', { class: 'card' + (b.id === cfg.bar.active ? ' active' : '') },
        barPreview(b, customWidgets),
        h('div', { class: 'row' },
          h('div', { class: 'grow' }, h('h3', { style: { margin: 0 } }, b.name), h('div', { class: 'muted', style: { fontSize: '12.5px', marginTop: '4px' } }, b.description || '')),
          b.preset ? h('span', { class: 'badge' }, 'Vorlage') : h('span', { class: 'badge badge-accent' }, 'Eigene')),
        h('div', { class: 'row', style: { marginTop: '14px' } },
          b.id === cfg.bar.active ? h('span', { class: 'badge badge-primary' }, '● Aktiv') : h('button', { class: 'btn btn-sm btn-primary', onClick: async () => { await bw.bars.activate(b.id); toast(`„${b.name}“ aktiviert`, 'ok'); app.reload(); } }, 'Aktivieren'),
          h('button', { class: 'btn btn-sm', onClick: () => app.go('editor', { tab: 'bar', id: b.id }) }, b.preset ? 'Als Kopie bearbeiten' : 'Bearbeiten'),
          h('button', { class: 'btn btn-sm', onClick: () => bw.bars.exportFile(b) }, 'Exportieren'),
          b.preset ? null : h('button', { class: 'btn btn-sm btn-danger', onClick: async () => { if (await confirm('Leiste löschen?', `„${b.name}“ wird gelöscht.`)) { await bw.bars.remove(b.id); app.reload(); } } }, 'Löschen'))
      )))
    );
  };

  // ------------------------------------------------------------ Mods
  Pages.mods = async (root, app) => {
    const list = await bw.mods.list();
    let states = {};
    const status = h('span', { class: 'muted' }, 'Status wird geprüft …');
    const search = h('input', { type: 'text', class: 'search', placeholder: 'Mods durchsuchen …' });
    const container = h('div');
    root.append(
      h('div', { class: 'page-head' },
        h('div', {}, h('h1', {}, 'Mods'), h('p', {}, 'System-Tweaks für Taskleiste, Explorer, Startmenü und mehr. Jede Mod lässt sich wieder ausschalten.')),
        h('div', { class: 'row' }, search,
          h('button', { class: 'btn', onClick: async () => { await bw.mods.restartExplorer(); toast('Explorer neu gestartet', 'ok'); } }, '↻ Explorer neu starten'),
          h('button', { class: 'btn btn-primary', onClick: () => app.go('editor', { tab: 'mod', id: null }) }, '+ Eigene Mod'))),
      h('div', { class: 'row', style: { marginBottom: '6px' } }, status),
      container
    );
    const render = () => {
      const q = search.value.toLowerCase();
      container.innerHTML = '';
      const cats = {};
      for (const m of list) {
        if (q && !(m.name + ' ' + m.description + ' ' + m.category).toLowerCase().includes(q)) continue;
        (cats[m.category || 'Sonstiges'] = cats[m.category || 'Sonstiges'] || []).push(m);
      }
      for (const [cat, mods] of Object.entries(cats)) {
        container.append(h('div', { class: 'cat-title' }, cat), h('div', { class: 'grid grid-wide' }, mods.map(m => modCard(m))));
      }
      if (!container.children.length) container.append(h('p', { class: 'muted' }, 'Keine Mods gefunden.'));
    };
    const modCard = (m) => {
      const on = !!states[m.id];
      let codeBox = null;
      const card = h('div', { class: 'card mod' + (on ? ' active' : '') },
        h('div', { class: 'mod-head' },
          h('div', { class: 'grow' }, h('h3', {}, m.name), h('p', {}, m.description)),
          toggle(on, async (v, input) => {
            input.disabled = true;
            const r = await bw.mods.set(m.id, v);
            input.disabled = false;
            if (r.code === 0 && !r.stderr) { toast(`${m.name}: ${v ? 'aktiviert' : 'deaktiviert'}${r.restartExplorer ? ' (Explorer wurde neu gestartet)' : ''}`, 'ok'); }
            else if (r.simulated) toast('Mods funktionieren nur unter Windows.', 'warn');
            else toast(`${m.name}: Fehler\n${(r.stderr || '').slice(0, 300)}`, 'error', 7000);
            states = await bw.mods.checkAll(); render();
          })),
        h('div', { class: 'row' },
          on ? h('span', { class: 'badge badge-primary' }, '● Aktiv') : h('span', { class: 'badge' }, 'Aus'),
          m.restartExplorer ? h('span', { class: 'badge badge-warn', title: 'Der Explorer wird kurz neu gestartet' }, 'Explorer-Neustart') : null,
          m.admin ? h('span', { class: 'badge badge-warn' }, 'Admin') : null,
          m.preset ? null : h('span', { class: 'badge badge-accent' }, 'Eigene'),
          h('div', { class: 'grow' }),
          h('button', { class: 'btn btn-sm', onClick: () => { if (codeBox) { codeBox.remove(); codeBox = null; return; } codeBox = h('pre', {}, `# Prüfen\n${m.check}\n\n# Aktivieren\n${m.apply}\n\n# Deaktivieren\n${m.revert}`); card.appendChild(codeBox); } }, 'Code'),
          h('button', { class: 'btn btn-sm', onClick: () => app.go('editor', { tab: 'mod', id: m.id }) }, m.preset ? 'Kopieren' : 'Bearbeiten'))
      );
      return card;
    };
    search.addEventListener('input', render);
    render();
    states = await bw.mods.checkAll();
    status.textContent = bw.platform === 'win32' ? `${Object.values(states).filter(Boolean).length} von ${list.length} Mods aktiv` : 'Hinweis: Mods wirken nur unter Windows.';
    render();
  };

  // ------------------------------------------------------------ Wallpaper
  Pages.wallpapers = async (root, app) => {
    const cfg = await bw.config.get();
    const list = await bw.wallpapers.list();
    const active = list.find(w => w.id === cfg.wallpaper.active);
    const side = h('div', { class: 'panel' });
    root.append(
      h('div', { class: 'page-head' },
        h('div', {}, h('h1', {}, 'Wallpaper'), h('p', {}, 'Animierte Hintergründe hinter deinen Desktop-Symbolen. Pausiert automatisch bei Vollbild-Apps und Spielen.')),
        h('div', { class: 'row' },
          h('button', { class: 'btn', onClick: async () => { const id = await bw.wallpapers.importMedia(); if (id) { toast('Importiert', 'ok'); await bw.wallpapers.activate(id); app.reload(); } } }, '+ Video / Bild importieren'),
          h('button', { class: 'btn btn-primary', onClick: () => app.go('editor', { tab: 'wallpaper', id: null }) }, '+ Eigenes Wallpaper'))),
      h('div', { class: 'wp-layout' },
        h('div', { class: 'grid' }, list.map(w => {
          const thumb = h('div', { class: 'wp-thumb', style: w.previewUrl ? { backgroundImage: `url("${w.previewUrl}")` } : {} });
          if (!w.previewUrl && w.type === 'image') thumb.style.backgroundImage = `url("${w.dirUrl}${w.entry}")`;
          if (!w.previewUrl && w.type === 'video') thumb.appendChild(h('video', { src: w.dirUrl + w.entry, muted: true, autoplay: true, loop: true, style: { width: '100%', height: '100%', objectFit: 'cover' } }));
          if (!w.previewUrl && w.type === 'html') bw.wallpapers.readFile(w.id, w.entry || 'index.html').then(html => html && scaledFrame(thumb, wallpaperSrcdoc(html, {}, w.dirUrl), 1280, 720));
          return h('div', { class: 'card wp-card' + (w.id === cfg.wallpaper.active ? ' active' : ''), onClick: async () => { await bw.wallpapers.activate(w.id); app.reload(); } },
            thumb,
            h('div', { class: 'wp-body' },
              h('div', { class: 'grow' }, h('h3', {}, w.name), h('div', { class: 'faint', style: { fontSize: '12px' } }, { html: 'HTML', video: 'Video', image: 'Bild' }[w.type] + (w.preset ? ' · Vorlage' : ' · Eigenes'))),
              w.id === cfg.wallpaper.active ? h('span', { class: 'badge badge-primary' }, '● Aktiv') : null));
        })),
        side)
    );
    side.append(
      h('div', { class: 'card' },
        h('div', { class: 'stat', style: { marginBottom: '12px' } }, h('h3', {}, 'Live-Wallpaper'), toggle(cfg.wallpaper.enabled, (v) => bw.config.set({ wallpaper: { enabled: v } }))),
        h('label', { class: 'field-bool field', style: { marginBottom: '16px' } }, h('span', { class: 'field-label' }, 'Im Akkubetrieb pausieren'), toggle(cfg.wallpaper.pauseOnBattery, (v) => bw.config.set({ wallpaper: { pauseOnBattery: v } }))),
        active ? h('div', {},
          h('h3', {}, active.name), h('p', { class: 'muted', style: { fontSize: '13px' } }, active.description || ''),
          (() => {
            const lp = h('div', { class: 'live-preview' });
            const values = {}; for (const [k, d] of Object.entries(active.properties || {})) values[k] = d.value;
            Object.assign(values, (cfg.wallpaper.props || {})[active.id] || {});
            let frame = null;
            if (active.type === 'html') bw.wallpapers.readFile(active.id, active.entry || 'index.html').then(html => { if (html) frame = scaledFrame(lp, wallpaperSrcdoc(html, values, active.dirUrl)); });
            else lp.style.background = active.previewUrl ? `url("${active.previewUrl}") center/cover` : '#000';
            const schema = Object.entries(active.properties || {}).map(([key, d]) => ({ key, ...d }));
            const save = UI.debounce(() => bw.wallpapers.setProps(active.id, { ...values }), 250);
            return h('div', {}, lp,
              schema.length ? form(schema, values, () => { if (frame) frame.contentWindow.postMessage({ bwProps: { ...values } }, '*'); save(); }) : h('p', { class: 'faint' }, 'Keine Einstellungen.'),
              h('div', { class: 'row', style: { marginTop: '16px' } },
                h('button', { class: 'btn btn-sm', onClick: async () => { await bw.wallpapers.setProps(active.id, {}); app.reload(); } }, 'Zurücksetzen'),
                active.type === 'html' ? h('button', { class: 'btn btn-sm', onClick: () => app.go('editor', { tab: 'wallpaper', id: active.id }) }, active.preset ? 'Als Kopie bearbeiten' : 'Bearbeiten') : null,
                active.preset ? null : h('button', { class: 'btn btn-sm btn-danger', onClick: async () => { if (await confirm('Wallpaper löschen?', `„${active.name}“ wird gelöscht.`)) { await bw.wallpapers.remove(active.id); app.reload(); } } }, 'Löschen')));
          })()) : h('p', { class: 'muted' }, 'Kein Wallpaper gewählt.'))
    );
  };

  // ------------------------------------------------------------ Einstellungen
  Pages.settings = async (root) => {
    const cfg = await bw.config.get();
    const version = await bw.app.version();
    root.append(
      h('div', { class: 'page-head' }, h('div', {}, h('h1', {}, 'Einstellungen'))),
      h('div', { class: 'grid grid-wide' },
        h('div', { class: 'card form' },
          h('h3', {}, 'Allgemein'),
          h('label', { class: 'field field-bool' }, h('span', {}, 'Mit Windows starten'), toggle(cfg.autostart, (v) => bw.config.set({ autostart: v }))),
          h('label', { class: 'field field-bool' }, h('span', {}, 'Statusleiste'), toggle(cfg.bar.enabled, (v) => bw.config.set({ bar: { enabled: v } }))),
          h('label', { class: 'field field-bool' }, h('span', {}, 'Live-Wallpaper'), toggle(cfg.wallpaper.enabled, (v) => bw.config.set({ wallpaper: { enabled: v } }))),
          h('div', { class: 'row' }, h('button', { class: 'btn btn-danger', onClick: () => bw.app.quit() }, 'Better Windows beenden'))),
        (() => {
          const info = h('p', { class: 'muted' });
          const btn = h('button', { class: 'btn', onClick: () => bw.update.check() }, 'Nach Updates suchen');
          const inst = h('button', { class: 'btn btn-primary', hidden: true, onClick: () => bw.update.install() }, 'Jetzt neu starten & installieren');
          const texts = { idle: 'Noch nicht geprüft.', dev: 'Updates gibt es nur in der installierten Version.', checking: 'Suche nach Updates …', latest: 'Du hast die neueste Version.', error: 'Update-Prüfung fehlgeschlagen.' };
          const show = (st) => {
            info.textContent = st.status === 'downloading' ? `Version ${st.version} wird geladen … ${st.progress || 0} %` : st.status === 'ready' ? `Version ${st.version} ist bereit zur Installation.` : (texts[st.status] || '') + (st.status === 'error' && st.error ? ' (' + st.error.slice(0, 120) + ')' : '');
            inst.hidden = st.status !== 'ready';
          };
          bw.update.get().then(show); bw.update.onState(show);
          return h('div', { class: 'card form' }, h('h3', {}, 'Updates'),
            h('p', { class: 'faint', style: { fontSize: '12.5px', margin: 0 } }, 'Better Windows prüft alle 15 Minuten auf neue Versionen, lädt sie im Hintergrund und meldet sich mit einer Benachrichtigung.'),
            info, h('div', { class: 'row' }, btn, inst));
        })(),
        h('div', { class: 'card' },
          h('h3', {}, 'Über'),
          h('p', {}, h('b', { class: 'gradient-text' }, 'Better Windows'), ` v${version}`),
          h('p', { class: 'muted', style: { lineHeight: 1.6 } }, 'Inspiriert von YASB (Statusleiste), Windhawk (Mods) und Wallpaper Engine (Live-Wallpaper). Alle Vorlagen, Wallpaper und Mods in dieser App sind eigene Umsetzungen – es wird kein Code und kein Inhalt dieser Programme mitgeliefert.'),
          h('p', { class: 'muted' }, 'Design nach ', h('a', { href: '#', onClick: (e) => { e.preventDefault(); bw.sys.open('https://moinmeister3751.de'); } }, 'moinmeister3751.de'), '.'),
          h('p', { class: 'faint', style: { fontSize: '12.5px' } }, 'Eigene Inhalte liegen in %APPDATA%\\Better Windows\\content.')))
    );
  };

  window.Pages = Pages;
})();
