/* ===== Modo local: guarda tudo no navegador deste computador (localStorage) ===== */
(function () {
  if (window.claude && window.claude.use) return;
  window.__LOCAL__ = true;
  const KEY = 'pc.localdb.v1';
  let data = {}; try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { data = {}; }
  const subs = new Set(); let seq = 0;
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { const er = new Error('Sem espaço no navegador. Exporte um backup e apague registros antigos.'); er.code = 'quota_exceeded'; throw er; } };
  const notify = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  window.addEventListener('storage', ev => { if (ev.key === KEY) { try { data = JSON.parse(ev.newValue || '{}') || {}; } catch (e) { data = {}; } notify(); } });
  const newId = () => Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 7);
  const snap = (col, ord, lim) => { let docs = Object.entries(data[col] || {}).map(([id, v]) => ({ id, data: () => JSON.parse(JSON.stringify(v)) })); if (ord) docs.sort((a, b) => { const x = a.data()[ord.f], y = b.data()[ord.f]; return (x > y ? 1 : x < y ? -1 : 0) * (ord.d === 'desc' ? -1 : 1); }); if (lim) docs = docs.slice(0, lim); return { docs, size: docs.length }; };
  const query = (col, ord, lim) => ({
    orderBy: (f, d) => query(col, { f, d }, lim), limit: n => query(col, ord, n),
    onSnapshot(ok) { const run = () => ok(snap(col, ord, lim)); subs.add(run); setTimeout(run, 0); return () => subs.delete(run); }
  });
  const db = {
    collection(col) {
      const q = query(col);
      return Object.assign({}, q, {
        doc: id => ({
          id, async set(v) { (data[col] = data[col] || {})[id] = JSON.parse(JSON.stringify(v)); persist(); notify(); },
          async update(v) { if (!data[col]?.[id]) throw Object.assign(new Error('not found'), { code: 'not_found' }); Object.assign(data[col][id], JSON.parse(JSON.stringify(v))); persist(); notify(); },
          async delete() { if (data[col]) delete data[col][id]; persist(); notify(); },
          async get() { const v = data[col]?.[id]; return { exists: !!v, id, data: () => v && JSON.parse(JSON.stringify(v)) }; }
        }),
        async add(v) { const id = newId(); (data[col] = data[col] || {})[id] = JSON.parse(JSON.stringify(v)); persist(); notify(); return { id }; }
      });
    }
  };
  const user = { id: async () => 'local', canEdit: async () => true, can: async () => true };
  const downloads = { async save({ filename, data: d }) { const blob = d instanceof Blob ? d : new Blob([d], { type: /\.xlsx$/.test(filename) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : /\.json$/.test(filename) ? 'application/json' : /\.pdf$/.test(filename) ? 'application/pdf' : 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); } };
  window.claude = { use: async n => ({ db, user, downloads }[n] || null) };
})();
