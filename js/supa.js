// Cliente mínimo de Supabase (sin librerías: así la página carga rápido
// incluso con conexión lenta). Con ?demo=1 en la dirección usa datos de
// ejemplo guardados en el navegador, sin tocar la base de datos real.
(function () {
  const C = window.FREESTORE;
  const BASE = C.supabaseUrl.replace(/\/$/, '');
  const DEMO = new URLSearchParams(location.search).has('demo');
  const SES_KEY = DEMO ? 'freestore_sesion_demo' : 'freestore_sesion';

  // ------------------------------------------------------------ sesión
  function sesion() {
    try { return JSON.parse(localStorage.getItem(SES_KEY) || 'null'); } catch (_) { return null; }
  }
  function guardarSesion(s) {
    if (s) localStorage.setItem(SES_KEY, JSON.stringify(s));
    else localStorage.removeItem(SES_KEY);
  }
  function tomarSesion(d) {
    const s = {
      access_token: d.access_token,
      refresh_token: d.refresh_token,
      expira: Date.now() + (d.expires_in || 3600) * 1000,
      email: (d.user && d.user.email) || '',
    };
    guardarSesion(s);
    return s;
  }

  async function errorDe(r) {
    let t = '';
    try { t = await r.text(); } catch (_) {}
    let m = t;
    try {
      const j = JSON.parse(t);
      m = j.msg || j.message || j.error_description || j.error || t;
    } catch (_) {}
    const e = new Error(m || ('Error ' + r.status));
    e.status = r.status;
    return e;
  }

  async function token() {
    let s = sesion();
    if (!s) return null;
    if (Date.now() > s.expira - 60000) {
      const r = await fetch(BASE + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token }),
      });
      if (!r.ok) { guardarSesion(null); return null; }
      s = tomarSesion(await r.json());
    }
    return s.access_token;
  }

  async function cabeceras(extra) {
    const h = Object.assign({ apikey: C.supabaseKey }, extra || {});
    const t = await token();
    if (t) h.Authorization = 'Bearer ' + t;
    else if (C.supabaseKey.startsWith('eyJ')) h.Authorization = 'Bearer ' + C.supabaseKey;
    return h;
  }

  async function pedir(ruta, opciones) {
    const o = Object.assign({}, opciones || {});
    o.headers = await cabeceras(o.headers);
    const ctl = new AbortController();
    const reloj = setTimeout(() => ctl.abort(), o.timeout || 20000);
    o.signal = ctl.signal;
    try {
      const r = await fetch(BASE + ruta, o);
      if (!r.ok) throw await errorDe(r);
      const t = await r.text();
      return t ? JSON.parse(t) : null;
    } finally {
      clearTimeout(reloj);
    }
  }

  // ------------------------------------------------------------ API real
  const real = {
    demo: false,
    sesion,
    async entrar(email, clave) {
      const r = await fetch(BASE + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: { apikey: C.supabaseKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: clave }),
      });
      if (!r.ok) throw await errorDe(r);
      return tomarSesion(await r.json());
    },
    async salir() {
      const t = await token().catch(() => null);
      guardarSesion(null);
      if (t) {
        fetch(BASE + '/auth/v1/logout', {
          method: 'POST',
          headers: { apikey: C.supabaseKey, Authorization: 'Bearer ' + t },
        }).catch(() => {});
      }
    },
    esAdmin() {
      return pedir('/rest/v1/rpc/store_es_admin', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
      });
    },
    listar() {
      return pedir('/rest/v1/store_apps?select=*&order=destacada.desc,actualizado.desc');
    },
    async una(id) {
      const r = await pedir('/rest/v1/store_apps?select=*&id=eq.' + encodeURIComponent(id));
      return r && r[0] ? r[0] : null;
    },
    async crear(datos) {
      const r = await pedir('/rest/v1/store_apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify(datos),
      });
      return r[0];
    },
    async guardar(id, datos) {
      const r = await pedir('/rest/v1/store_apps?id=eq.' + encodeURIComponent(id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify(datos),
      });
      return r[0];
    },
    borrar(id) {
      return pedir('/rest/v1/store_apps?id=eq.' + encodeURIComponent(id), { method: 'DELETE' });
    },
    contarDescarga(id) {
      return pedir('/rest/v1/rpc/store_contar_descarga', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_id: id }),
      });
    },
    // Sube una imagen y devuelve su dirección pública.
    async subir(ruta, blob) {
      await pedir('/storage/v1/object/' + C.bucket + '/' + ruta, {
        method: 'POST',
        headers: { 'Content-Type': blob.type || 'image/jpeg', 'x-upsert': 'true' },
        body: blob,
        timeout: 120000,
      });
      return BASE + '/storage/v1/object/public/' + C.bucket + '/' + ruta;
    },
    // Borra imágenes (si alguna ya no existe, no pasa nada).
    async borrarImagenes(urls) {
      const pref = BASE + '/storage/v1/object/public/' + C.bucket + '/';
      const rutas = urls.filter((u) => u && u.startsWith(pref)).map((u) => u.slice(pref.length));
      if (!rutas.length) return;
      await pedir('/storage/v1/object/' + C.bucket, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prefixes: rutas }),
      }).catch(() => {});
    },
  };

  // ------------------------------------------------------------ API demo
  const DKEY = 'freestore_demo_apps';
  function dLeer() {
    try {
      const x = JSON.parse(localStorage.getItem(DKEY) || 'null');
      if (x) return x;
    } catch (_) {}
    const x = (window.FREESTORE_DEMO || []).map((a) => Object.assign({}, a));
    localStorage.setItem(DKEY, JSON.stringify(x));
    return x;
  }
  function dGuardar(x) { localStorage.setItem(DKEY, JSON.stringify(x)); }
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const demo = {
    demo: true,
    sesion,
    async entrar(email) {
      await espera(300);
      const s = { access_token: 'demo', refresh_token: 'demo', expira: Date.now() + 864e5, email };
      guardarSesion(s);
      return s;
    },
    async salir() { guardarSesion(null); },
    async esAdmin() { return !!sesion(); },
    async listar() {
      await espera(250);
      const adm = !!sesion();
      return dLeer()
        .filter((a) => adm || a.publicada)
        .sort((a, b) => (b.destacada - a.destacada) || (b.actualizado > a.actualizado ? 1 : -1));
    },
    async una(id) { await espera(150); return dLeer().find((a) => a.id === id) || null; },
    async crear(datos) {
      const x = dLeer();
      const a = Object.assign({
        id: 'demo-' + Math.random().toString(16).slice(2), descargas: 0,
        creado: new Date().toISOString(), actualizado: new Date().toISOString(),
      }, datos);
      x.push(a); dGuardar(x); return a;
    },
    async guardar(id, datos) {
      const x = dLeer();
      const a = x.find((y) => y.id === id);
      Object.assign(a, datos, { actualizado: new Date().toISOString() });
      dGuardar(x); return a;
    },
    async borrar(id) { dGuardar(dLeer().filter((a) => a.id !== id)); },
    async contarDescarga(id) {
      const x = dLeer(); const a = x.find((y) => y.id === id);
      if (a) a.descargas++; dGuardar(x); return a ? a.descargas : 0;
    },
    async subir(ruta, blob) {
      return await new Promise((ok) => {
        const fr = new FileReader();
        fr.onload = () => ok(fr.result);
        fr.readAsDataURL(blob);
      });
    },
    async borrarImagenes() {},
  };

  real.configurado = !!(C.supabaseUrl && C.supabaseKey);
  demo.configurado = true;
  window.Supa = DEMO ? demo : real;
})();
