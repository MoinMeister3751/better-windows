// Kleine UI-Helfer (ohne Framework)
(function () {
  function h(tag, attrs, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  }

  function toast(msg, type = 'info', ms = 3200) {
    let wrap = document.getElementById('toasts');
    if (!wrap) { wrap = h('div', { id: 'toasts' }); document.body.appendChild(wrap); }
    const t = h('div', { class: 'toast toast-' + type }, msg);
    wrap.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
  }

  function toggle(checked, onChange) {
    const input = h('input', { type: 'checkbox', checked: !!checked });
    input.addEventListener('change', () => onChange(input.checked, input));
    return h('label', { class: 'switch' }, input, h('span', { class: 'slider' }));
  }

  // Formular aus einem Schema bauen: [{key,label,type,options,min,max,step}]
  function form(schema, values, onChange, extra = {}) {
    const wrap = h('div', { class: 'form' });
    for (const f of schema) {
      const v = values[f.key];
      let input;
      const set = (val) => { values[f.key] = val; onChange(f.key, val, values); };
      switch (f.type) {
        case 'bool': input = toggle(v, set); break;
        case 'number': input = h('input', { type: 'number', value: v ?? '', onInput: (e) => set(e.target.value === '' ? undefined : Number(e.target.value)) }); break;
        case 'range': {
          const out = h('span', { class: 'range-val' }, v);
          input = h('div', { class: 'range' }, h('input', { type: 'range', min: f.min, max: f.max, step: f.step || 1, value: v, onInput: (e) => { out.textContent = e.target.value; set(Number(e.target.value)); } }), out);
          break;
        }
        case 'color': input = h('div', { class: 'color' }, h('input', { type: 'color', value: /^#[0-9a-f]{6}$/i.test(v) ? v : '#4f8cff', onInput: (e) => { e.target.nextSibling.value = e.target.value; set(e.target.value); } }), h('input', { type: 'text', value: v || '', onChange: (e) => { set(e.target.value); } })); break;
        case 'select': input = h('select', { onChange: (e) => set(e.target.value) }, (f.options || []).map(o => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return h('option', { value: val, selected: String(val) === String(v) }, lab); })); break;
        case 'textarea': input = h('textarea', { rows: 4, onInput: (e) => set(e.target.value) }, v || ''); break;
        case 'image': input = h('div', { class: 'row' },
          h('input', { type: 'file', accept: 'image/*', style: { flex: 1 }, onChange: (e) => { const file = e.target.files[0]; if (!file) return; const r = new FileReader(); r.onload = () => set(r.result); r.readAsDataURL(file); } }),
          v ? h('img', { src: v, style: { width: '34px', height: '34px', objectFit: 'cover', borderRadius: '6px' } }) : null); break;
        case 'customWidget': input = h('select', { onChange: (e) => set(e.target.value) }, h('option', { value: '' }, '– wählen –'), (extra.customWidgets || []).map(w => h('option', { value: w.id, selected: w.id === v }, w.name))); break;
        default: input = h('input', { type: 'text', value: v ?? '', onInput: (e) => set(e.target.value) });
      }
      wrap.appendChild(h('label', { class: 'field field-' + f.type }, h('span', { class: 'field-label' }, f.label), input));
    }
    return wrap;
  }

  // CodeMirror 5
  function code(parent, value, mode, onChange, opts = {}) {
    const cm = CodeMirror(parent, {
      value: value || '', mode, theme: 'bw', lineNumbers: true, indentUnit: 2, tabSize: 2, lineWrapping: !!opts.wrap,
      matchBrackets: true, autoCloseBrackets: true, extraKeys: { Tab: (c) => c.execCommand(c.somethingSelected() ? 'indentMore' : 'insertSoftTab') }
    });
    if (onChange) cm.on('change', () => onChange(cm.getValue()));
    setTimeout(() => cm.refresh(), 30);
    return cm;
  }

  function modal(title, body, actions = []) {
    return new Promise((resolve) => {
      const close = (v) => { bg.remove(); resolve(v); };
      const bg = h('div', { class: 'modal-bg', onClick: (e) => { if (e.target === bg) close(null); } },
        h('div', { class: 'modal' }, h('h3', {}, title), body,
          h('div', { class: 'modal-actions' }, actions.map(a => h('button', { class: 'btn ' + (a.primary ? 'btn-primary' : ''), onClick: () => close(a.value) }, a.label)))));
      document.body.appendChild(bg);
    });
  }
  async function prompt(title, value = '') {
    const input = h('input', { type: 'text', value, class: 'full' });
    setTimeout(() => input.focus(), 20);
    const r = await modal(title, input, [{ label: 'Abbrechen', value: null }, { label: 'OK', value: 'ok', primary: true }]);
    return r ? input.value.trim() : null;
  }
  const confirm = (title, text) => modal(title, h('p', {}, text), [{ label: 'Abbrechen', value: false }, { label: 'Ja', value: true, primary: true }]);

  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const uid = () => Math.random().toString(36).slice(2, 10);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // Wallpaper-HTML für eine Vorschau im iframe vorbereiten
  function wallpaperSrcdoc(html, props, baseUrl) {
    const shim = `${baseUrl ? `<base href="${baseUrl}">` : ''}<script>window.bwWallpaper={props:${JSON.stringify(props || {})},_cb:[],onProps(cb){this._cb.push(cb)},getProps(){return this.props}};` +
      `addEventListener('message',e=>{const d=e.data||{};if(d.bwProps){bwWallpaper.props=d.bwProps;bwWallpaper._cb.forEach(c=>c(d.bwProps));dispatchEvent(new CustomEvent('bw-props',{detail:d.bwProps}))}});<\/script>`;
    if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + shim);
    return shim + html;
  }

  // Leiste in fester virtueller Breite rendern und in den Container skalieren
  function scaledBar(box, bar, ctx, vw = 1280) {
    box.innerHTML = '';
    box.style.position = 'relative';
    const bottom = bar.position === 'bottom';
    const inner = h('div', { class: 'scaled-bar', style: { width: vw + 'px', position: 'absolute', left: '0', transformOrigin: bottom ? '0 100%' : '0 0' } });
    inner.style[bottom ? 'bottom' : 'top'] = '0';
    box.appendChild(inner);
    const built = BWWidgets.buildBar(inner, bar, ctx);
    const fit = () => { inner.style.transform = `scale(${Math.min(1, (box.clientWidth || vw) / vw)})`; };
    const ro = new ResizeObserver(fit); ro.observe(box); fit();
    return { destroy() { ro.disconnect(); built.destroy(); } };
  }

  window.UI = { scaledBar, h, toast, toggle, form, code, modal, prompt, confirm, debounce, uid, clone, wallpaperSrcdoc };
})();
