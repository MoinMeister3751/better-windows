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
  app.go((location.hash || '').slice(1) || 'dashboard');
})();
