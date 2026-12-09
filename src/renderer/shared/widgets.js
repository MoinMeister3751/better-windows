// Widget-Bibliothek für die Statusleiste (wird von Bar und Editor-Vorschau genutzt)
(function () {
  const ICONS = {
    logo: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2" opacity=".75"/><rect x="3" y="13" width="8" height="8" rx="2" opacity=".75"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>',
    cpu: '<svg viewBox="0 0 24 24"><path d="M9 2v2H7a3 3 0 0 0-3 3v2H2v2h2v2H2v2h2v2a3 3 0 0 0 3 3h2v2h2v-2h2v2h2v-2h2a3 3 0 0 0 3-3v-2h2v-2h-2v-2h2V9h-2V7a3 3 0 0 0-3-3h-2V2h-2v2h-2V2H9zm-1 6h8v8H8V8z"/></svg>',
    ram: '<svg viewBox="0 0 24 24"><path d="M2 7h20v8h-2v2h-3v-2h-2v2h-2v-2H9v2H7v-2H4v2H2V7zm3 2v4h2V9H5zm4 0v4h2V9H9zm4 0v4h2V9h-2zm4 0v4h2V9h-2z"/></svg>',
    disk: '<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5zm8 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 3.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/></svg>',
    net: '<svg viewBox="0 0 24 24"><path d="M7 3l-4 4h3v7h2V7h3L7 3zm10 18l4-4h-3v-7h-2v7h-3l4 4z"/></svg>',
    battery: '<svg viewBox="0 0 24 24"><path d="M3 7h15a2 2 0 0 1 2 2v1h1v4h-1v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zm0 2v6h15V9H3z"/></svg>',
    bolt: '<svg viewBox="0 0 24 24"><path d="M13 2L4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
    power: '<svg viewBox="0 0 24 24"><path d="M11 2h2v10h-2V2zm-4.2 3.1l1.4 1.4A6 6 0 1 0 15.8 6.5l1.4-1.4A8 8 0 1 1 6.8 5.1z"/></svg>',
    window: '<svg viewBox="0 0 24 24"><path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5zm2 4v10h14V9H5z"/></svg>',
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zM16.3 17.7l1.4-1.4 2.1 2.1-1.4 1.4zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1z"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm-1 3h2v5.6l3.7 2.2-1 1.7L11 13.7V7z"/></svg>',
    terminal: '<svg viewBox="0 0 24 24"><path d="M3 4h18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm2 4.4L8.6 12 5 15.6 6.4 17l5-5-5-5L5 8.4zM12 15v2h6v-2h-6z"/></svg>',
    code: '<svg viewBox="0 0 24 24"><path d="M8.6 16.6L4 12l4.6-4.6L7.2 6 1.2 12l6 6 1.4-1.4zm6.8 0L20 12l-4.6-4.6L16.8 6l6 6-6 6-1.4-1.4z"/></svg>',
    text: '<svg viewBox="0 0 24 24"><path d="M4 5h16v3h-2V7h-5v10h2v2H9v-2h2V7H6v1H4V5z"/></svg>',
    rocket: '<svg viewBox="0 0 24 24"><path d="M14 3c3.9-.6 6.4.1 7 1 .9.6 1.6 3.1 1 7l-5 5v4l-3 2-1-4-5-5-4-1 2-3h4l4-6zm2 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 16c-1.5 1.5-2 5-2 5s3.5-.5 5-2l-3-3z"/></svg>',
    space: '<svg viewBox="0 0 24 24"><path d="M3 11h18v2H3z" opacity=".5"/><path d="M3 7h2v10H3zM19 7h2v10h-2z"/></svg>'
  };

  const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const WEEKDAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const pad = (n) => String(n).padStart(2, '0');
  function formatDate(d, fmt) {
    return fmt.replace(/dddd|ddd|dd|MMMM|MM|yyyy|HH|mm|ss/g, (t) => ({
      dddd: WEEKDAYS_LONG[d.getDay()], ddd: WEEKDAYS[d.getDay()], dd: pad(d.getDate()), MMMM: MONTHS[d.getMonth()],
      MM: pad(d.getMonth() + 1), yyyy: d.getFullYear(), HH: pad(d.getHours()), mm: pad(d.getMinutes()), ss: pad(d.getSeconds())
    })[t]);
  }
  const fmtBytes = (b) => { const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; } return (b >= 100 ? b.toFixed(0) : b.toFixed(1)) + ' ' + u[i]; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const icon = (name) => `<span class="w-icon">${ICONS[name] || ''}</span>`;

  // --- zentraler Poller für Systemwerte
  const Poller = {
    subs: new Map(), timer: null,
    subscribe(key, cb) {
      if (!this.subs.has(key)) this.subs.set(key, new Set());
      this.subs.get(key).add(cb);
      this.start();
      return () => { const s = this.subs.get(key); if (s) { s.delete(cb); if (!s.size) this.subs.delete(key); } };
    },
    start() {
      if (this.timer) return;
      const tick = async () => {
        const keys = [...this.subs.keys()];
        if (keys.length && window.bw) {
          try {
            const data = await window.bw.sys.snapshot(keys);
            for (const k of keys) if (data[k] !== undefined) (this.subs.get(k) || []).forEach(cb => cb(data[k]));
          } catch (e) { console.error(e); }
        }
      };
      tick(); this.timer = setInterval(tick, 1500);
    }
  };

  function meter(el, iconName, label, opts) {
    el.innerHTML = `${icon(iconName)}<span class="w-label"></span>${opts.showBar ? '<span class="w-bar"><i></i></span>' : ''}`;
    const lab = el.querySelector('.w-label'), bar = el.querySelector('.w-bar i');
    return (pct, text) => {
      lab.textContent = text != null ? text : `${label ? label + ' ' : ''}${pct}%`;
      if (bar) bar.style.width = Math.min(100, pct) + '%';
      el.classList.toggle('w-warn', pct >= (opts.warnAt || 90));
    };
  }

  const DEFS = {
    start: {
      name: 'Start-Knopf', icon: 'logo', category: 'System', description: 'Öffnet das Startmenü',
      defaults: { label: '' }, schema: [{ key: 'label', label: 'Text (leer = Logo)', type: 'text' }],
      render(el, o, ctx) {
        el.innerHTML = o.label ? `<span class="w-label">${esc(o.label)}</span>` : `<span class="w-icon w-logo">${ICONS.logo}</span>`;
        el.classList.add('w-click'); el.onclick = () => !ctx.preview && window.bw.sys.startMenu();
      }
    },
    clock: {
      name: 'Uhr', icon: 'clock', category: 'Zeit', description: 'Uhrzeit mit frei wählbarem Format',
      defaults: { format: 'HH:mm', showIcon: false }, schema: [{ key: 'format', label: 'Format (HH mm ss dd MM yyyy ddd dddd MMMM)', type: 'text' }, { key: 'showIcon', label: 'Symbol zeigen', type: 'bool' }],
      render(el, o) {
        el.innerHTML = `${o.showIcon ? icon('clock') : ''}<span class="w-label"></span>`;
        const l = el.querySelector('.w-label'); const up = () => l.textContent = formatDate(new Date(), o.format || 'HH:mm');
        up(); const t = setInterval(up, 1000); return () => clearInterval(t);
      }
    },
    date: {
      name: 'Datum', icon: 'clock', category: 'Zeit', description: 'Datum, z. B. „Mi, 09.12.“',
      defaults: { format: 'ddd, dd.MM.' }, schema: [{ key: 'format', label: 'Format', type: 'text' }],
      render(el, o) { return DEFS.clock.render(el, { format: o.format, showIcon: false }); }
    },
    cpu: {
      name: 'CPU', icon: 'cpu', category: 'Leistung', description: 'Prozessorauslastung',
      defaults: { showBar: false, warnAt: 90 }, schema: [{ key: 'showBar', label: 'Balken anzeigen', type: 'bool' }, { key: 'warnAt', label: 'Warnung ab %', type: 'number' }],
      render(el, o) { const set = meter(el, 'cpu', '', o); set(0); return Poller.subscribe('cpu', v => set(v)); }
    },
    memory: {
      name: 'Arbeitsspeicher', icon: 'ram', category: 'Leistung', description: 'RAM-Auslastung',
      defaults: { showBar: false, mode: 'percent', warnAt: 90 }, schema: [{ key: 'mode', label: 'Anzeige', type: 'select', options: ['percent', 'used'] }, { key: 'showBar', label: 'Balken anzeigen', type: 'bool' }],
      render(el, o) { const set = meter(el, 'ram', '', o); set(0); return Poller.subscribe('memory', v => set(v.percent, o.mode === 'used' ? fmtBytes(v.used) : null)); }
    },
    disk: {
      name: 'Laufwerk', icon: 'disk', category: 'Leistung', description: 'Belegung eines Laufwerks',
      defaults: { drive: 'C', mode: 'percent', showBar: true }, schema: [{ key: 'drive', label: 'Laufwerksbuchstabe', type: 'text' }, { key: 'mode', label: 'Anzeige', type: 'select', options: ['percent', 'free'] }, { key: 'showBar', label: 'Balken anzeigen', type: 'bool' }],
      render(el, o) {
        const set = meter(el, 'disk', (o.drive || 'C') + ':', o); set(0);
        return Poller.subscribe('disk:' + (o.drive || 'C'), v => v && set(v.percent, o.mode === 'free' ? `${o.drive}: ${fmtBytes(v.free)} frei` : null));
      }
    },
    network: {
      name: 'Netzwerk', icon: 'net', category: 'Leistung', description: 'Download/Upload-Geschwindigkeit',
      defaults: {}, schema: [],
      render(el) {
        el.innerHTML = `${icon('net')}<span class="w-label">↓ 0 B/s  ↑ 0 B/s</span>`;
        const l = el.querySelector('.w-label');
        return Poller.subscribe('network', v => l.textContent = `↓ ${fmtBytes(v.down)}/s  ↑ ${fmtBytes(v.up)}/s`);
      }
    },
    battery: {
      name: 'Akku', icon: 'battery', category: 'System', description: 'Akkustand (wird ohne Akku ausgeblendet)',
      defaults: { hideWithoutBattery: true }, schema: [{ key: 'hideWithoutBattery', label: 'Ohne Akku ausblenden', type: 'bool' }],
      render(el, o, ctx) {
        let bat = null; const up = () => {
          if (!bat) return;
          const pct = Math.round(bat.level * 100);
          const noBattery = bat.charging && bat.level === 1 && bat.chargingTime === 0;
          el.style.display = (noBattery && o.hideWithoutBattery && !ctx.preview) ? 'none' : '';
          el.innerHTML = `${icon(bat.charging ? 'bolt' : 'battery')}<span class="w-label">${pct}%</span>`;
          el.classList.toggle('w-warn', pct <= 15 && !bat.charging);
        };
        el.innerHTML = `${icon('battery')}<span class="w-label">–</span>`;
        if (navigator.getBattery) navigator.getBattery().then(b => { bat = b; up(); ['levelchange', 'chargingchange'].forEach(e => b.addEventListener(e, up)); });
      }
    },
    activeWindow: {
      name: 'Aktives Fenster', icon: 'window', category: 'System', description: 'Titel des Fensters im Vordergrund',
      defaults: { maxLength: 48, showProcess: false }, schema: [{ key: 'maxLength', label: 'Max. Zeichen', type: 'number' }, { key: 'showProcess', label: 'Programmname statt Titel', type: 'bool' }],
      render(el, o) {
        el.innerHTML = `${icon('window')}<span class="w-label">Desktop</span>`;
        const l = el.querySelector('.w-label');
        return Poller.subscribe('activeWindow', v => {
          let t = v ? (o.showProcess ? v.process.replace(/\.exe$/i, '') : v.title) : '';
          if (!t) t = 'Desktop';
          const max = o.maxLength || 48; l.textContent = t.length > max ? t.slice(0, max - 1) + '…' : t;
        });
      }
    },
    weather: {
      name: 'Wetter', icon: 'sun', category: 'Info', description: 'Aktuelles Wetter (Open-Meteo, ohne API-Key)',
      defaults: { city: 'Berlin', interval: 15 }, schema: [{ key: 'city', label: 'Stadt', type: 'text' }, { key: 'interval', label: 'Aktualisieren (Minuten)', type: 'number' }],
      render(el, o) {
        el.innerHTML = `${icon('sun')}<span class="w-label">…</span>`;
        const l = el.querySelector('.w-label');
        const CODES = { 0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️', 51: '🌦️', 53: '🌦️', 55: '🌧️', 61: '🌧️', 63: '🌧️', 65: '🌧️', 71: '🌨️', 73: '🌨️', 75: '❄️', 80: '🌦️', 81: '🌧️', 82: '⛈️', 95: '⛈️', 96: '⛈️', 99: '⛈️' };
        const load = async () => {
          try {
            const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&language=de&name=${encodeURIComponent(o.city || 'Berlin')}`)).json();
            const p = g.results && g.results[0]; if (!p) { l.textContent = 'Ort?'; return; }
            const w = await (await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&current=temperature_2m,weather_code`)).json();
            el.querySelector('.w-icon').textContent = CODES[w.current.weather_code] || '🌡️';
            l.textContent = `${Math.round(w.current.temperature_2m)}°C`;
            el.title = p.name;
          } catch { l.textContent = 'offline'; }
        };
        load(); const t = setInterval(load, Math.max(5, o.interval || 15) * 60000); return () => clearInterval(t);
      }
    },
    launcher: {
      name: 'Schnellstart', icon: 'rocket', category: 'Aktionen', description: 'Buttons, die Programme, Ordner oder Links öffnen',
      defaults: { items: 'Explorer | explorer.exe\nEinstellungen | ms-settings:\nGitHub | https://github.com' },
      schema: [{ key: 'items', label: 'Einträge (Text | Ziel, eine Zeile pro Eintrag)', type: 'textarea' }],
      render(el, o, ctx) {
        const items = String(o.items || '').split('\n').map(s => s.split('|').map(x => x.trim())).filter(x => x[0] && x[1]);
        el.innerHTML = items.map((it, i) => `<button class="w-btn" data-i="${i}">${esc(it[0])}</button>`).join('');
        el.onclick = (e) => { const b = e.target.closest('.w-btn'); if (b && !ctx.preview) window.bw.sys.open(items[b.dataset.i][1]); };
      }
    },
    text: {
      name: 'Text', icon: 'text', category: 'Layout', description: 'Fester Text oder Emoji',
      defaults: { text: 'MoinMeister3751', gradient: true }, schema: [{ key: 'text', label: 'Text', type: 'text' }, { key: 'gradient', label: 'Farbverlauf', type: 'bool' }],
      render(el, o) { el.innerHTML = `<span class="w-label ${o.gradient ? 'w-gradient' : ''}">${esc(o.text)}</span>`; }
    },
    script: {
      name: 'Skript-Ausgabe', icon: 'terminal', category: 'Eigene', description: 'Zeigt die Ausgabe eines PowerShell-Befehls',
      defaults: { command: "(Get-Date).DayOfYear.ToString() + '. Tag'", interval: 60, prefix: '', onClick: '' },
      schema: [{ key: 'command', label: 'PowerShell-Befehl', type: 'textarea' }, { key: 'interval', label: 'Intervall (Sekunden)', type: 'number' }, { key: 'prefix', label: 'Präfix', type: 'text' }, { key: 'onClick', label: 'Beim Klick öffnen (optional)', type: 'text' }],
      render(el, o, ctx) {
        el.innerHTML = `${icon('terminal')}<span class="w-label">…</span>`;
        const l = el.querySelector('.w-label');
        const run = async () => { const r = await window.bw.sys.run(o.command || ''); l.textContent = (o.prefix || '') + ((r.stdout || r.stderr || '').split('\n')[0] || '–'); };
        if (o.onClick) { el.classList.add('w-click'); el.onclick = () => !ctx.preview && window.bw.sys.open(o.onClick); }
        run(); const t = setInterval(run, Math.max(2, o.interval || 60) * 1000); return () => clearInterval(t);
      }
    },
    power: {
      name: 'Power-Menü', icon: 'power', category: 'System', description: 'Sperren, Energiesparen, Neustart, Herunterfahren',
      defaults: {}, schema: [],
      render(el, o, ctx) {
        el.innerHTML = icon('power'); el.classList.add('w-click');
        el.onclick = () => { if (!ctx.preview) window.bw.sys.power('menu'); };
      }
    },
    separator: {
      name: 'Trenner', icon: 'space', category: 'Layout', description: 'Senkrechte Trennlinie', defaults: {}, schema: [],
      render(el) { el.classList.add('w-sep'); }
    },
    custom: {
      name: 'Eigenes Widget', icon: 'code', category: 'Eigene', description: 'Ein im Editor selbst programmiertes Widget',
      defaults: { widgetId: '' }, schema: [{ key: 'widgetId', label: 'Widget', type: 'customWidget' }],
      render(el, o, ctx) {
        const def = (ctx.customWidgets || []).find(w => w.id === o.widgetId);
        if (!def) { el.innerHTML = '<span class="w-label">Widget wählen</span>'; return; }
        return runCustom(el, def, ctx);
      }
    }
  };

  // Eigene Widgets: HTML + CSS + JavaScript (Funktion mit el, api, props)
  function runCustom(el, def, ctx) {
    const cleanups = [];
    el.innerHTML = def.html || '';
    if (def.css) { const s = document.createElement('style'); s.textContent = def.css; el.appendChild(s); }
    const api = {
      preview: !!ctx.preview,
      every(ms, fn) { fn(); const t = setInterval(fn, Math.max(250, ms)); cleanups.push(() => clearInterval(t)); },
      on(key, cb) { cleanups.push(Poller.subscribe(key, cb)); },
      run: (script) => window.bw.sys.run(script),
      open: (target) => !ctx.preview && window.bw.sys.open(target),
      formatDate, formatBytes: fmtBytes, $: (sel) => el.querySelector(sel)
    };
    try {
      const fn = new Function('el', 'api', 'props', def.js || '');
      const r = fn(el, api, def.props || {});
      if (typeof r === 'function') cleanups.push(r);
    } catch (e) { el.innerHTML = `<span class="w-label w-error" title="${esc(e.message)}">⚠ ${esc(def.name)}</span>`; console.error(e); }
    return () => cleanups.forEach(c => { try { c(); } catch {} });
  }

  function mount(container, inst, ctx) {
    const def = DEFS[inst.type];
    const el = document.createElement('div');
    el.className = `w w-${inst.type}`;
    if (!def) { el.textContent = '?' + inst.type; container.appendChild(el); return { el, destroy() { el.remove(); } }; }
    container.appendChild(el);
    let cleanup;
    try { cleanup = def.render(el, { ...def.defaults, ...(inst.options || {}) }, ctx || {}); } catch (e) { console.error(e); el.textContent = '⚠'; }
    return { el, destroy() { if (typeof cleanup === 'function') cleanup(); el.remove(); } };
  }

  // Leiste aus einer Bar-Konfiguration aufbauen
  function buildBar(root, bar, ctx) {
    const mounted = [];
    const s = bar.style || {};
    root.innerHTML = '';
    const outer = document.createElement('div'); outer.className = 'bw-bar-outer';
    const el = document.createElement('div');
    el.className = `bw-bar ${bar.floating ? 'floating' : ''} style-${bar.widgetStyle || 'pill'}`;
    const vars = {
      '--bar-height': (bar.height || 36) + 'px', '--bar-bg': s.background || 'rgba(13,13,20,0.85)', '--bar-fg': s.foreground || '#e8e6f0',
      '--bar-accent': s.accent || '#4f8cff', '--bar-accent2': s.accent2 || '#a855f7', '--bar-radius': (s.radius != null ? s.radius : 12) + 'px',
      '--bar-border': s.border || 'rgba(79,140,255,0.25)', '--bar-font': s.fontFamily || "'Inter', 'Segoe UI', sans-serif",
      '--bar-font-size': (s.fontSize || 13) + 'px', '--widget-bg': s.widgetBackground || 'rgba(255,255,255,0.05)',
      '--bar-margin-x': ((bar.floating && bar.margin && bar.margin.x) || 0) + 'px', '--bar-margin-y': ((bar.floating && bar.margin && bar.margin.y) || 0) + 'px'
    };
    for (const [k, v] of Object.entries(vars)) outer.style.setProperty(k, v);
    for (const zone of ['left', 'center', 'right']) {
      const z = document.createElement('div'); z.className = 'bw-zone bw-zone-' + zone; z.dataset.zone = zone;
      for (const inst of bar[zone] || []) { const m = mount(z, inst, ctx); m.el.dataset.uid = inst.uid || ''; mounted.push(m); }
      el.appendChild(z);
    }
    outer.appendChild(el);
    if (bar.css) { const st = document.createElement('style'); st.textContent = bar.css; outer.appendChild(st); }
    root.appendChild(outer);
    return { destroy() { mounted.forEach(m => m.destroy()); root.innerHTML = ''; } };
  }

  window.BWWidgets = { DEFS, ICONS, mount, buildBar, formatDate, formatBytes: fmtBytes, esc, runCustom };
})();
