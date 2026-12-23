const DB_URL = 'https://stop-smoking-bac1f-default-rtdb.europe-west1.firebasedatabase.app/';

{
  const lokal = !DB_URL || location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
  const snap = (id, wert) => ({ id, exists: wert != null, data: () => wert, metadata: { fromCache: false } });
  const neueId = () => Date.now() + Math.random().toString(36).slice(2, 7);
  const hoerer = [];
  let daten = {};
  let geladen = false;
  const liste = name => ({ docs: Object.entries(daten[name] || {}).map(([id, w]) => snap(id, w)), metadata: { fromCache: false } });
  const melden = () => hoerer.forEach(h => h.next(liste(h.name)));

  const bauen = ({ lesen, setzen, aendern, loeschen }) => {
    const doc = pfad => ({
      get: async () => snap(pfad.split('/')[1], await lesen(pfad)),
      set: w => setzen(pfad, w),
      update: w => aendern(pfad, w),
      delete: () => loeschen(pfad)
    });
    return {
      doc,
      collection: name => ({
        doc: () => doc(name + '/' + neueId()),
        onSnapshot: (next, error) => { hoerer.push({ name, next, error }); if (geladen) next(liste(name)); }
      })
    };
  };

  if (lokal) {
    const K = 'rf-lokal-web';
    try { daten = JSON.parse(localStorage.getItem(K)) || {}; } catch {}
    geladen = true;
    const teil = p => p.split('/');
    const sichern = () => { try { localStorage.setItem(K, JSON.stringify(daten)); } catch {} melden(); };
    window.rf = {
      lokal: true,
      db: bauen({
        lesen: async p => { const [n, id] = teil(p); return daten[n]?.[id]; },
        setzen: async (p, w) => { const [n, id] = teil(p); (daten[n] ??= {})[id] = w; sichern(); },
        aendern: async (p, w) => { const [n, id] = teil(p); (daten[n] ??= {})[id] = { ...daten[n][id], ...w }; sichern(); },
        loeschen: async p => { const [n, id] = teil(p); delete daten[n]?.[id]; sichern(); }
      })
    };
  } else {
    const gueltig = c => /^[a-z0-9]{20,40}$/.test(c || '');
    let code = location.hash.slice(1), neu = false;
    if (!gueltig(code)) { try { code = localStorage.getItem('rf-code'); } catch {} }
    if (!gueltig(code)) {
      code = [...crypto.getRandomValues(new Uint8Array(24))].map(x => 'abcdefghijklmnopqrstuvwxyz234567'[x % 32]).join('');
      neu = true;
    }
    try { localStorage.setItem('rf-code', code); } catch {}
    history.replaceState(null, '', '#' + code);
    addEventListener('hashchange', () => location.reload());

    const basis = DB_URL.replace(/\/+$/, '') + '/raeume/' + code;
    const ruf = async (pfad, method, wert) => {
      const r = await fetch(basis + '/' + pfad + '.json', { method, cache: 'no-store', body: wert === undefined ? undefined : JSON.stringify(wert) });
      if (!r.ok) throw { code: 'http-' + r.status };
      return r.json();
    };
    window.rf = {
      neu,
      db: bauen({
        lesen: p => ruf(p, 'GET'),
        setzen: (p, w) => ruf(p, 'PUT', w),
        aendern: (p, w) => ruf(p, 'PATCH', w),
        loeschen: p => ruf(p, 'DELETE')
      })
    };

    const setzeBei = (pfad, wert) => {
      const teile = pfad.split('/').filter(Boolean);
      if (!teile.length) { daten = wert || {}; return; }
      let o = daten;
      for (const t of teile.slice(0, -1)) o = o[t] = { ...o[t] };
      const letzter = teile.at(-1);
      if (wert == null) delete o[letzter]; else o[letzter] = wert;
    };
    const strom = new EventSource(basis + '.json');
    strom.addEventListener('put', e => { const m = JSON.parse(e.data); setzeBei(m.path, m.data); geladen = true; melden(); });
    strom.addEventListener('patch', e => { const m = JSON.parse(e.data); for (const [k, w] of Object.entries(m.data)) setzeBei(m.path + '/' + k, w); melden(); });
    strom.addEventListener('cancel', () => { strom.close(); hoerer.forEach(h => h.error?.()); });
  }
}