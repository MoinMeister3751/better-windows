// Wallpaper-Studio: Szenen-Format, Laufzeit und HTML-Generator
(function () {
  const KINDS = {
    text: { name: 'Text', icon: 'T', positioned: true, defaults: { text: 'Moin!', size: 6, color: '#e8e6f0', gradient: true, font: 'Exo 2', weight: 700, glow: true },
      schema: [{ key: 'text', label: 'Text', type: 'text' }, { key: 'size', label: 'Größe', type: 'range', min: 1, max: 20, step: 0.5 }, { key: 'color', label: 'Farbe', type: 'color' }, { key: 'gradient', label: 'Farbverlauf (Blau → Lila)', type: 'bool' }, { key: 'font', label: 'Schrift', type: 'select', options: ['Exo 2', 'Inter', 'Segoe UI', 'Consolas', 'Georgia'] }, { key: 'weight', label: 'Stärke', type: 'select', options: ['300', '400', '600', '700', '900'] }, { key: 'glow', label: 'Leuchten', type: 'bool' }] },
    clock: { name: 'Uhr', icon: '🕒', positioned: true, defaults: { format: 'HH:mm', size: 10, color: '#e8e6f0', gradient: true, showDate: true },
      schema: [{ key: 'format', label: 'Format', type: 'select', options: ['HH:mm', 'HH:mm:ss'] }, { key: 'size', label: 'Größe', type: 'range', min: 2, max: 25, step: 0.5 }, { key: 'color', label: 'Farbe', type: 'color' }, { key: 'gradient', label: 'Farbverlauf', type: 'bool' }, { key: 'showDate', label: 'Datum zeigen', type: 'bool' }] },
    orb: { name: 'Leuchtkugel', icon: '◉', positioned: true, defaults: { size: 18, color: '#a855f7', pulse: true },
      schema: [{ key: 'size', label: 'Größe', type: 'range', min: 2, max: 60, step: 1 }, { key: 'color', label: 'Farbe', type: 'color' }, { key: 'pulse', label: 'Pulsieren', type: 'bool' }] },
    image: { name: 'Bild', icon: '🖼', positioned: true, defaults: { src: '', size: 20, opacity: 1, float: true },
      schema: [{ key: 'src', label: 'Bild', type: 'image' }, { key: 'size', label: 'Breite (% Bildschirm)', type: 'range', min: 2, max: 100, step: 1 }, { key: 'opacity', label: 'Deckkraft', type: 'range', min: 0.1, max: 1, step: 0.05 }, { key: 'float', label: 'Schweben', type: 'bool' }] },
    particles: { name: 'Partikel', icon: '⁘', positioned: false, defaults: { count: 90, color: '#4f8cff', links: true, speed: 1 },
      schema: [{ key: 'count', label: 'Anzahl', type: 'range', min: 10, max: 300, step: 10 }, { key: 'color', label: 'Farbe', type: 'color' }, { key: 'links', label: 'Verbindungslinien', type: 'bool' }, { key: 'speed', label: 'Tempo', type: 'range', min: 0.1, max: 3, step: 0.1 }] },
    stars: { name: 'Sterne', icon: '✦', positioned: false, defaults: { count: 250, color: '#ffffff', speed: 1 },
      schema: [{ key: 'count', label: 'Anzahl', type: 'range', min: 50, max: 800, step: 10 }, { key: 'color', label: 'Farbe', type: 'color' }, { key: 'speed', label: 'Funkeln', type: 'range', min: 0, max: 3, step: 0.1 }] },
    waves: { name: 'Wellen', icon: '≋', positioned: false, defaults: { color1: '#a855f7', color2: '#4f8cff', layers: 4, height: 1, speed: 1 },
      schema: [{ key: 'color1', label: 'Farbe vorne', type: 'color' }, { key: 'color2', label: 'Farbe hinten', type: 'color' }, { key: 'layers', label: 'Ebenen', type: 'range', min: 2, max: 8, step: 1 }, { key: 'height', label: 'Höhe', type: 'range', min: 0.3, max: 2.5, step: 0.1 }, { key: 'speed', label: 'Tempo', type: 'range', min: 0.1, max: 3, step: 0.1 }] }
  };
  const BG_SCHEMA = [{ key: 'color1', label: 'Farbe 1', type: 'color' }, { key: 'color2', label: 'Farbe 2', type: 'color' }, { key: 'color3', label: 'Farbe 3', type: 'color' }, { key: 'angle', label: 'Winkel', type: 'range', min: 0, max: 360, step: 5 }, { key: 'animate', label: 'Farben bewegen', type: 'bool' }, { key: 'speed', label: 'Tempo', type: 'range', min: 0.1, max: 3, step: 0.1 }];

  function defaultScene() {
    return {
      background: { color1: '#0d0d14', color2: '#1a2540', color3: '#2a1745', angle: 135, animate: true, speed: 1 },
      layers: [
        { id: 'l1', kind: 'particles', ...KINDS.particles.defaults },
        { id: 'l2', kind: 'orb', x: 78, y: 30, ...KINDS.orb.defaults },
        { id: 'l3', kind: 'clock', x: 50, y: 50, ...KINDS.clock.defaults }
      ]
    };
  }

  // ---- Laufzeit (wird als Text in das erzeugte Wallpaper geschrieben)
  function runtime(SCENE) {
    const p2 = (n) => String(n).padStart(2, '0');
    const DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
    const st = document.createElement('style');
    st.textContent = `html,body{margin:0;height:100%;overflow:hidden;background:#0d0d14}#bg{position:fixed;inset:0;background-size:300% 300%}canvas{position:fixed;inset:0;width:100vw;height:100vh}
      .ly{position:fixed;transform:translate(-50%,-50%);text-align:center;white-space:nowrap;line-height:1.05}
      .grad{background:linear-gradient(135deg,#4f8cff,#a855f7);-webkit-background-clip:text;background-clip:text;color:transparent!important}
      .date{font-size:.22em;font-weight:400;color:#9896aa;-webkit-text-fill-color:#9896aa;margin-top:.25em;font-family:Inter,'Segoe UI',sans-serif}
      @keyframes bgmove{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}
      @keyframes pulse{0%,100%{transform:translate(-50%,-50%) scale(1);opacity:.85}50%{transform:translate(-50%,-50%) scale(1.12);opacity:1}}
      @keyframes float{0%,100%{transform:translate(-50%,-50%)}50%{transform:translate(-50%,calc(-50% - 1.2vw))}}`;
    document.head.appendChild(st);
    const bg = document.createElement('div'); bg.id = 'bg'; document.body.appendChild(bg);
    const cv = document.createElement('canvas'); document.body.appendChild(cv);
    const ctx = cv.getContext('2d');
    let W, H, scene, state = {}, dom = [];
    const hexA = (h, a) => { const n = parseInt((h || '#ffffff').slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
    function resize() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); state = {}; }
    addEventListener('resize', resize); resize();

    function build(s) {
      scene = s; state = {};
      const b = s.background || {};
      bg.style.backgroundImage = `linear-gradient(${b.angle || 135}deg, ${b.color1}, ${b.color2}, ${b.color3 || b.color1})`;
      bg.style.animation = b.animate ? `bgmove ${20 / (b.speed || 1)}s ease infinite` : 'none';
      dom.forEach(d => d.remove()); dom = [];
      for (const l of s.layers || []) {
        if (!['text', 'clock', 'orb', 'image'].includes(l.kind)) continue;
        let el;
        if (l.kind === 'image') { el = document.createElement('img'); el.src = l.src || ''; el.style.width = l.size + 'vw'; el.style.opacity = l.opacity; if (l.float) el.style.animation = 'float 6s ease-in-out infinite'; }
        else if (l.kind === 'orb') { el = document.createElement('div'); Object.assign(el.style, { width: l.size + 'vw', height: l.size + 'vw', borderRadius: '50%', background: `radial-gradient(circle at 35% 35%, ${hexA(l.color, 1)}, ${hexA(l.color, 0.35)} 45%, ${hexA(l.color, 0)} 70%)`, filter: 'blur(2px)', boxShadow: `0 0 8vw ${hexA(l.color, .45)}`, animation: l.pulse ? 'pulse 5s ease-in-out infinite' : 'none' }); }
        else {
          el = document.createElement('div');
          Object.assign(el.style, { fontSize: l.size + 'vw', color: l.color, fontFamily: `'${l.font || 'Exo 2'}', 'Segoe UI', sans-serif`, fontWeight: l.weight || 700, filter: l.glow !== false ? `drop-shadow(0 0 1.5vw ${hexA('#4f8cff', .45)})` : 'none' });
          if (l.kind === 'text') { const s2 = document.createElement('span'); s2.textContent = l.text; if (l.gradient) s2.className = 'grad'; el.appendChild(s2); }
          else { el.innerHTML = `<div class="t ${l.gradient ? 'grad' : ''}" style="font-variant-numeric:tabular-nums"></div>${l.showDate ? '<div class="date"></div>' : ''}`; el._clock = l; }
        }
        el.className = 'ly'; el.style.left = l.x + '%'; el.style.top = l.y + '%';
        document.body.appendChild(el); dom.push(el);
      }
      tickClock();
    }
    function tickClock() {
      const d = new Date();
      for (const el of dom) if (el._clock) {
        el.querySelector('.t').textContent = p2(d.getHours()) + ':' + p2(d.getMinutes()) + (el._clock.format === 'HH:mm:ss' ? ':' + p2(d.getSeconds()) : '');
        const de = el.querySelector('.date'); if (de) de.textContent = `${DAYS[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]}`;
      }
    }
    setInterval(tickClock, 1000);

    let last = performance.now(), T = 0;
    function loop(t) {
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; T += dt;
      ctx.clearRect(0, 0, W, H);
      (scene.layers || []).forEach(l => {
        if (l.kind === 'particles') {
          let ps = state[l.id];
          if (!ps || ps.length !== (l.count | 0)) ps = state[l.id] = Array.from({ length: l.count | 0 }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * 30, vy: (Math.random() - .5) * 30 }));
          for (const p of ps) { p.x += p.vx * dt * l.speed; p.y += p.vy * dt * l.speed; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; }
          if (l.links) { ctx.lineWidth = 1; for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const dx = ps[i].x - ps[j].x, dy = ps[i].y - ps[j].y, dd = dx * dx + dy * dy; if (dd < 19600) { ctx.strokeStyle = hexA(l.color, .4 * (1 - Math.sqrt(dd) / 140)); ctx.beginPath(); ctx.moveTo(ps[i].x, ps[i].y); ctx.lineTo(ps[j].x, ps[j].y); ctx.stroke(); } } }
          ctx.fillStyle = l.color; for (const p of ps) { ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, 6.283); ctx.fill(); }
        } else if (l.kind === 'stars') {
          let ss = state[l.id];
          if (!ss || ss.length !== (l.count | 0)) ss = state[l.id] = Array.from({ length: l.count | 0 }, () => [Math.random() * W, Math.random() * H, Math.random() * 1.6 + .3, Math.random() * 6]);
          for (const s of ss) { ctx.fillStyle = hexA(l.color, .25 + .75 * Math.abs(Math.sin(T * l.speed + s[3]))); ctx.fillRect(s[0], s[1], s[2], s[2]); }
        } else if (l.kind === 'waves') {
          const n = l.layers | 0;
          for (let i = 0; i < n; i++) {
            const k = i / (n - 1 || 1), base = H * (0.62 + 0.36 * k), amp = 22 * l.height * (1 + k);
            ctx.beginPath(); ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += 14) ctx.lineTo(x, base + Math.sin(x * 0.004 * (1 + i * .2) + T * l.speed * (0.6 + i * .15) + i) * amp);
            ctx.lineTo(W, H); ctx.closePath(); ctx.globalAlpha = .25 + .55 * k; ctx.fillStyle = k > .5 ? l.color1 : l.color2; ctx.fill(); ctx.globalAlpha = 1;
          }
        }
      });
      requestAnimationFrame(loop);
    }
    build(SCENE);
    requestAnimationFrame(loop);
    addEventListener('message', (e) => { if (e.data && e.data.bwScene) build(e.data.bwScene); });
  }

  function generate(scene, title) {
    return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>${String(title || 'Wallpaper').replace(/</g, '')}</title></head>
<body>
<!-- Erstellt mit dem Better-Windows Wallpaper-Studio. Szene unten ändern oder im Studio weiterbearbeiten. -->
<script>
const SCENE = ${JSON.stringify(scene, null, 2).replace(/<\//g, '<\\/')};
(${runtime.toString()})(SCENE);
</script>
</body></html>`;
  }

  window.Scene = { KINDS, BG_SCHEMA, defaultScene, generate };
})();
