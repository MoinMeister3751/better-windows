import json, os, sys
OUT=sys.argv[1]
HEAD='''<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>%s</title>
<style>html,body{margin:0;height:100%%;overflow:hidden;background:#0d0d14}canvas{display:block;width:100vw;height:100vh}%s</style></head>
<body>%s
<script>
/* Better Windows Wallpaper – Eigenschaften kommen aus wallpaper.json und sind in der App einstellbar */
const DEF = %s;
let P = Object.assign({}, DEF, (window.bwWallpaper && window.bwWallpaper.props) || {});
window.addEventListener('bw-props', e => { P = Object.assign({}, DEF, e.detail || {}); if (typeof onProps === 'function') onProps(); });
%s
</script></body></html>
'''
CANVAS_BOOT='''const cv = document.querySelector('canvas'), ctx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;
function resize(){ DPR = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR; ctx.setTransform(DPR,0,0,DPR,0,0); if (typeof onResize === 'function') onResize(); }
addEventListener('resize', resize); resize();
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`; };
let last = performance.now();
function loop(t){ const dt = Math.min(0.05, (t - last) / 1000); last = t; frame(dt, t / 1000); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
'''
W={}
def color(l,v): return {"label":l,"type":"color","value":v}
def rng(l,v,a,b,s=1): return {"label":l,"type":"range","value":v,"min":a,"max":b,"step":s}
def boolp(l,v): return {"label":l,"type":"bool","value":v}
def text(l,v): return {"label":l,"type":"text","value":v}

W["neon-aurora"]=dict(name="Neon Aurora",description="Weiche Lichtwolken in Blau und Lila – der Look von moinmeister3751.de",
 props={"color1":color("Farbe 1","#4f8cff"),"color2":color("Farbe 2","#a855f7"),"color3":color("Farbe 3","#22d3ee"),"speed":rng("Tempo",1,0.1,3,0.1),"blobs":rng("Anzahl Wolken",7,3,14,1),"grain":boolp("Filmkorn",True)},
 css="", body="<canvas></canvas>", js=CANVAS_BOOT+'''
let blobs = [];
function onProps(){ blobs = Array.from({length: P.blobs|0}, (_, i) => ({ i, a: Math.random()*6.28, b: Math.random()*6.28, r: 0.35 + Math.random()*0.35, c: [P.color1,P.color2,P.color3][i%3] })); }
onProps();
let T = 0;
function frame(dt){
  T += dt * P.speed * 0.15;
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#0d0d14'; ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation = 'lighter';
  for (const b of blobs) {
    const x = W*(0.5 + 0.42*Math.sin(T*(0.7+b.i*0.13) + b.a)), y = H*(0.5 + 0.38*Math.cos(T*(0.5+b.i*0.11) + b.b));
    const r = Math.max(W,H) * b.r * (0.85 + 0.15*Math.sin(T*2 + b.i));
    const g = ctx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0, hexA(b.c, 0.26)); g.addColorStop(1, hexA(b.c, 0));
    ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  }
  if (P.grain) { ctx.globalCompositeOperation = 'source-over'; for (let i=0;i<400;i++){ ctx.fillStyle = `rgba(255,255,255,${Math.random()*0.035})`; ctx.fillRect(Math.random()*W, Math.random()*H, 1.5, 1.5); } }
}''')

W["particle-network"]=dict(name="Partikel-Netz",description="Leuchtende Punkte, die sich zu einem Netzwerk verbinden",
 props={"color":color("Punktfarbe","#4f8cff"),"lineColor":color("Linienfarbe","#a855f7"),"count":rng("Anzahl",120,30,300,10),"distance":rng("Verbindungsabstand",140,60,260,10),"speed":rng("Tempo",1,0.1,3,0.1)},
 css="", body="<canvas></canvas>", js=CANVAS_BOOT+'''
var pts = [];
function onProps(){ pts = Array.from({length:P.count|0}, () => ({ x: Math.random()*W, y: Math.random()*H, vx: (Math.random()-.5)*30, vy: (Math.random()-.5)*30, r: 1 + Math.random()*2 })); }
function onResize(){ if (pts && pts.length) onProps(); }
onProps();
function frame(dt){
  const bg = ctx.createLinearGradient(0,0,W,H); bg.addColorStop(0,'#0d0d14'); bg.addColorStop(1,'#15151f');
  ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);
  const D = P.distance, D2 = D*D;
  for (const p of pts) { p.x += p.vx*dt*P.speed; p.y += p.vy*dt*P.speed; if (p.x<0||p.x>W) p.vx*=-1; if (p.y<0||p.y>H) p.vy*=-1; }
  ctx.lineWidth = 1;
  for (let i=0;i<pts.length;i++) for (let j=i+1;j<pts.length;j++) {
    const a = pts[i], b = pts[j], dx = a.x-b.x, dy = a.y-b.y, d2 = dx*dx+dy*dy;
    if (d2 < D2) { ctx.strokeStyle = hexA(P.lineColor, 0.5*(1-Math.sqrt(d2)/D)); ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke(); }
  }
  ctx.shadowBlur = 12; ctx.shadowColor = P.color; ctx.fillStyle = P.color;
  for (const p of pts) { ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,6.283); ctx.fill(); }
  ctx.shadowBlur = 0;
}''')

W["synthwave-grid"]=dict(name="Retro-Horizont",description="80s-Sonnenuntergang mit endlos fahrendem Neon-Gitter",
 props={"gridColor":color("Gitterfarbe","#a855f7"),"sunTop":color("Sonne oben","#f59e0b"),"sunBottom":color("Sonne unten","#ec4899"),"sky":color("Himmel","#1a1040"),"speed":rng("Tempo",1,0,3,0.1),"stars":boolp("Sterne",True)},
 css="", body="<canvas></canvas>", js=CANVAS_BOOT+'''
var stars = [], sun = null;
function buildSun(){
  const R = Math.min(W,H)*0.22, pad = 80; sun = document.createElement('canvas'); sun.width = sun.height = (R+pad)*2;
  const c = sun.getContext('2d'), m = R+pad;
  const sg = c.createLinearGradient(0,m-R,0,m+R); sg.addColorStop(0,P.sunTop); sg.addColorStop(1,P.sunBottom);
  c.shadowBlur = 60; c.shadowColor = P.sunBottom; c.fillStyle = sg; c.beginPath(); c.arc(m,m,R,0,6.283); c.fill(); c.shadowBlur = 0;
  c.globalCompositeOperation = 'destination-out'; for (let i=0;i<7;i++){ c.fillRect(0, m + R*0.1 + i*R*0.14, sun.width, 2+i*1.6); }
}
function onResize(){ stars = Array.from({length:160}, () => [Math.random()*W, Math.random()*H*0.55, Math.random()*1.4]); buildSun(); }
function onProps(){ buildSun(); }
onResize(); let off = 0;
function frame(dt, t){
  const hz = H*0.6; off = (off + dt*P.speed) % 1;
  const sky = ctx.createLinearGradient(0,0,0,hz); sky.addColorStop(0,'#0d0d14'); sky.addColorStop(1,P.sky); ctx.fillStyle = sky; ctx.fillRect(0,0,W,hz);
  if (P.stars) for (const s of stars) { ctx.fillStyle = `rgba(255,255,255,${0.3+0.5*Math.abs(Math.sin(t+s[0]))})`; ctx.fillRect(s[0],s[1],s[2],s[2]); }
  const R = Math.min(W,H)*0.22; ctx.drawImage(sun, W/2 - sun.width/2, hz - R*0.35 - sun.height/2);
  const gr = ctx.createLinearGradient(0,hz,0,H); gr.addColorStop(0,'#0d0d14'); gr.addColorStop(1,'#140a2a'); ctx.fillStyle = gr; ctx.fillRect(0,hz,W,H-hz);
  const cx = W/2;
  for (const [lw, a] of [[6, 0.18], [1.5, 1]]) {
    ctx.strokeStyle = hexA(P.gridColor, a); ctx.lineWidth = lw; ctx.beginPath();
    for (let i=0;i<24;i++){ const z = (i + off)/24, y = hz + (H-hz)*z*z; ctx.moveTo(0,y); ctx.lineTo(W,y); }
    for (let i=-20;i<=20;i++){ ctx.moveTo(cx + i*W*0.01, hz); ctx.lineTo(cx + i*W*0.12, H); }
    ctx.stroke();
  }
  const fade = ctx.createLinearGradient(0,hz,0,hz+(H-hz)*0.35); fade.addColorStop(0,'rgba(13,13,20,1)'); fade.addColorStop(1,'rgba(13,13,20,0)'); ctx.fillStyle = fade; ctx.fillRect(0,hz,W,(H-hz)*0.35);
}''')

W["starfield"]=dict(name="Warp-Sternenfeld",description="Flug durch ein Sternenfeld mit Lichtstreifen",
 props={"color":color("Sternfarbe","#e8e6f0"),"tint":color("Tönung","#4f8cff"),"count":rng("Anzahl",600,100,1500,50),"speed":rng("Tempo",1,0.1,5,0.1),"trails":boolp("Lichtstreifen",True)},
 css="", body="<canvas></canvas>", js=CANVAS_BOOT+'''
let st = [];
function star(){ return { x: (Math.random()-.5)*2, y: (Math.random()-.5)*2, z: Math.random() }; }
function onProps(){ st = Array.from({length:P.count|0}, star); } onProps();
function frame(dt){
  ctx.fillStyle = P.trails ? 'rgba(13,13,20,0.35)' : '#0d0d14'; ctx.fillRect(0,0,W,H);
  const cx = W/2, cy = H/2, f = Math.max(W,H)*0.5;
  for (const s of st) {
    const pz = s.z; s.z -= dt*0.25*P.speed;
    if (s.z <= 0.01) { Object.assign(s, star(), { z: 1 }); continue; }
    const x = cx + s.x/s.z*f*0.5, y = cy + s.y/s.z*f*0.5, px = cx + s.x/pz*f*0.5, py = cy + s.y/pz*f*0.5;
    if (x<0||x>W||y<0||y>H) { Object.assign(s, star(), { z: 1 }); continue; }
    const a = Math.min(1, (1-s.z)*1.4);
    ctx.strokeStyle = s.x > 0 ? hexA(P.color, a) : hexA(P.tint, a); ctx.lineWidth = (1-s.z)*2.5;
    ctx.beginPath(); ctx.moveTo(px,py); ctx.lineTo(x,y); ctx.stroke();
  }
}''')

W["digital-rain"]=dict(name="Digitaler Regen",description="Fallende Zeichenkolonnen im Neon-Blau",
 props={"color":color("Farbe","#4f8cff"),"head":color("Kopf-Farbe","#e8e6f0"),"fontSize":rng("Schriftgröße",18,10,36,1),"speed":rng("Tempo",1,0.2,3,0.1),"chars":text("Zeichen","01ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ3751MOIN")},
 css="", body="<canvas></canvas>", js=CANVAS_BOOT+'''
var cols = [], acc = 0;
function onResize(){ cols = Array.from({length: Math.ceil(W / P.fontSize)}, () => Math.random()*H/P.fontSize); ctx.fillStyle='#0d0d14'; ctx.fillRect(0,0,W,H); }
function onProps(){ onResize(); } onResize();
function frame(dt){
  acc += dt*P.speed; if (acc < 0.05) return; acc = 0;
  ctx.fillStyle = 'rgba(13,13,20,0.07)'; ctx.fillRect(0,0,W,H);
  ctx.font = `${P.fontSize}px Consolas, monospace`;
  const ch = [...(P.chars || '01')];
  cols.forEach((y, i) => {
    const c = ch[(Math.random()*ch.length)|0], x = i*P.fontSize, py = y*P.fontSize;
    ctx.fillStyle = P.head; ctx.fillText(c, x, py);
    ctx.fillStyle = P.color; ctx.fillText(ch[(Math.random()*ch.length)|0], x, py - P.fontSize);
    cols[i] = (py > H && Math.random() > 0.975) ? 0 : y + 1;
  });
}''')

W["lava-lamp"]=dict(name="Lavalampe",description="Verschmelzende Farbblasen im Lavalampen-Stil",
 props={"color1":color("Farbe 1","#a855f7"),"color2":color("Farbe 2","#4f8cff"),"background":color("Hintergrund","#0d0d14"),"count":rng("Blasen",9,3,16,1),"speed":rng("Tempo",1,0.1,3,0.1)},
 css="#lamp{position:fixed;inset:0;filter:blur(28px) contrast(18);background:var(--bg)}#lamp i{position:absolute;border-radius:50%}#tint{position:fixed;inset:0;mix-blend-mode:multiply;pointer-events:none}",
 body='<div id="lamp"></div><div id="tint"></div>', js='''
const lamp = document.getElementById('lamp'), tint = document.getElementById('tint'); let bl = [];
function onProps(){
  lamp.style.setProperty('--bg', P.background); lamp.innerHTML = '';
  tint.style.background = `linear-gradient(160deg, ${P.color1}, ${P.color2})`;
  bl = Array.from({length:P.count|0}, (_, i) => { const e = document.createElement('i'); lamp.appendChild(e); return { e, s: 120 + Math.random()*220, x: Math.random(), p: Math.random()*6.28, v: 0.3 + Math.random()*0.7 }; });
}
onProps();
let T = 0, last = performance.now();
(function loop(t){ T += Math.min(0.05,(t-last)/1000)*P.speed*0.25; last = t;
  for (const b of bl) { const y = (Math.sin(T*b.v + b.p)*0.5 + 0.5); b.e.style.cssText = `width:${b.s}px;height:${b.s}px;left:${(b.x*100).toFixed(2)}%;top:calc(${(y*100).toFixed(2)}% - ${b.s/2}px);background:#fff;transform:translateX(-50%)`; }
  requestAnimationFrame(loop); })(last);''')

W["glow-clock"]=dict(name="Neon-Uhr",description="Große leuchtende Uhr mit Datum und Begrüßung",
 props={"greeting":text("Begrüßung","Moin!"),"showSeconds":boolp("Sekunden",False),"showDate":boolp("Datum",True),"color1":color("Verlauf 1","#4f8cff"),"color2":color("Verlauf 2","#a855f7")},
 css='''body{display:grid;place-items:center;font-family:'Segoe UI',sans-serif;color:#e8e6f0;background:radial-gradient(ellipse at 30% 20%,#1a2540 0%,#0d0d14 55%),#0d0d14}
#bg{position:fixed;inset:-20%;background:conic-gradient(from 0deg,var(--c1),var(--c2),var(--c1));filter:blur(140px);opacity:.18;animation:spin 40s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.wrap{position:relative;text-align:center}
#g{font-size:3vw;letter-spacing:.3em;text-transform:uppercase;color:#9896aa}
#t{font-size:15vw;font-weight:700;line-height:1;background:linear-gradient(135deg,var(--c1),var(--c2));-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 0 40px rgba(79,140,255,.35));font-variant-numeric:tabular-nums}
#d{font-size:2.2vw;color:#9896aa;margin-top:1vw}''',
 body='<div id="bg"></div><div class="wrap"><div id="g"></div><div id="t"></div><div id="d"></div></div>', js='''
const T = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'], M = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const p2 = n => String(n).padStart(2,'0');
function onProps(){ document.body.style.setProperty('--c1', P.color1); document.body.style.setProperty('--c2', P.color2); document.getElementById('g').textContent = P.greeting; tick(); }
function tick(){ const d = new Date();
  document.getElementById('t').textContent = p2(d.getHours()) + ':' + p2(d.getMinutes()) + (P.showSeconds ? ':' + p2(d.getSeconds()) : '');
  document.getElementById('d').textContent = P.showDate ? `${T[d.getDay()]}, ${d.getDate()}. ${M[d.getMonth()]} ${d.getFullYear()}` : ''; }
onProps(); setInterval(tick, 1000);''')

W["ocean-waves"]=dict(name="Neon-Wellen",description="Ruhige, übereinanderliegende Wellen mit Farbverlauf",
 props={"color1":color("Farbe vorne","#a855f7"),"color2":color("Farbe hinten","#4f8cff"),"layers":rng("Ebenen",5,2,9,1),"height":rng("Wellenhöhe",1,0.3,2.5,0.1),"speed":rng("Tempo",1,0.1,3,0.1)},
 css="", body="<canvas></canvas>", js=CANVAS_BOOT+'''
const mix = (a, b, t) => { const x = parseInt(a.slice(1),16), y = parseInt(b.slice(1),16); const c = s => Math.round(((x>>s)&255)*(1-t) + ((y>>s)&255)*t); return `rgb(${c(16)},${c(8)},${c(0)})`; };
let T = 0;
function frame(dt){
  T += dt*P.speed;
  const bg = ctx.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#0d0d14'); bg.addColorStop(1,'#11111a'); ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);
  const n = P.layers|0;
  for (let l=0;l<n;l++){
    const k = l/(n-1||1), base = H*(0.45 + 0.5*k), amp = 28*P.height*(1+k);
    ctx.beginPath(); ctx.moveTo(0,H);
    for (let x=0;x<=W;x+=12) ctx.lineTo(x, base + Math.sin(x*0.004*(1+l*0.2) + T*(0.6+l*0.15) + l) * amp + Math.sin(x*0.011 - T*0.8 + l*2)*amp*0.35);
    ctx.lineTo(W,H); ctx.closePath();
    ctx.fillStyle = mix(P.color2, P.color1, k); ctx.globalAlpha = 0.25 + 0.6*k; ctx.shadowBlur = 30; ctx.shadowColor = mix(P.color2, P.color1, k); ctx.fill();
  }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
}''')

for k,w in W.items():
    d=os.path.join(OUT,k); os.makedirs(d,exist_ok=True)
    defaults={pk:pv["value"] for pk,pv in w["props"].items()}
    open(os.path.join(d,"index.html"),"w").write(HEAD%(w["name"],w["css"],w["body"],json.dumps(defaults,ensure_ascii=False),w["js"]))
    json.dump({"name":w["name"],"description":w["description"],"author":"Better Windows","type":"html","entry":"index.html","properties":w["props"]},open(os.path.join(d,"wallpaper.json"),"w"),indent=2,ensure_ascii=False)
print("ok",len(W))
