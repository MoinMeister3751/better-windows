// Router des Hauptfensters
(function () {
  const pageEl = document.getElementById('page');
  const app = {
    page: 'dashboard', params: {}, cleanup: null,
    async go(page, params = {}) {
      if (app.cleanup) { try { app.cleanup(); } catch {} app.cleanup = null; }
      app.page = Pages[page] || page === 'editor' ? page : 'dashboard';
      app.params = params;
      document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('active', a.dataset.page === app.page || (app.page === 'welcome' && a.dataset.page === 'dashboard')));
      pageEl.innerHTML = '';
      pageEl.className = app.page === 'editor' ? 'full' : '';
      try {
        if (app.page === 'editor') app.cleanup = await Editor.mount(pageEl, app, params);
        else await Pages[app.page](pageEl, app);
      } catch (e) { console.error(e); pageEl.append(UI.h('pre', { class: 'card' }, 'Fehler: ' + e.message)); }
    },
    reload() { const y = pageEl.scrollTop; return app.go(app.page, app.params).then(() => { pageEl.scrollTop = y; }); }
  };
  window.App = app;
  document.querySelectorAll('#nav a').forEach(a => a.addEventListener('click', () => app.go(a.dataset.page)));
  bw.app.version().then(v => document.getElementById('version').textContent = 'Version ' + v);
  window.addEventListener('message', () => {});
  if (window.bw.onNavigate) window.bw.onNavigate((p) => app.go(p));
  // Update-Hinweis oben rechts
  const banner = document.getElementById('update-banner');
  let dismissed = null;
  function showUpdate(st) {
    window.__updateState = st;
    const { h } = UI;
    banner.innerHTML = '';
    if (st.status === 'downloading' && st.version) {
      banner.append(h('span', {}, `⬆ Update ${st.version} wird geladen …`), h('span', { class: 'bar' }, h('i', { style: { width: (st.progress || 0) + '%' } })));
      banner.hidden = dismissed === st.version + 'dl';
    } else if (st.status === 'ready') {
      banner.append(h('span', {}, h('b', { class: 'gradient-text' }, `Update ${st.version}`), ' ist bereit.'),
        h('button', { class: 'btn btn-sm btn-primary', onClick: () => bw.update.install() }, 'Jetzt neu starten'),
        h('button', { class: 'btn btn-sm', onClick: () => { dismissed = st.version; banner.hidden = true; } }, 'Später'));
      banner.hidden = dismissed === st.version;
    } else banner.hidden = true;
  }
  bw.update.get().then(showUpdate);
  bw.update.onState(showUpdate);
  app.go((location.hash || '').slice(1) || 'dashboard');
})();
