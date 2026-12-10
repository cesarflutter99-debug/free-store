// Administración de Free Store: entrar, ver, crear, editar y borrar apps.
(function () {
  const vista = document.getElementById('vista');
  const btnSalir = document.getElementById('salir');
  if (Supa.demo) document.getElementById('ver-tienda').href = './?demo=1';

  const CATEGORIAS = ['Juegos', 'Herramientas', 'Productividad', 'Entretenimiento', 'Redes Sociales',
    'Educación', 'Música', 'Multimedia', 'Salud', 'Finanzas', 'Viajes', 'Lectura'];
  const ANDROIDS = ['', 'Android 5', 'Android 6', 'Android 7', 'Android 8', 'Android 9', 'Android 10',
    'Android 11', 'Android 12', 'Android 13', 'Android 14', 'Android 15'];

  let apps = [];

  // ------------------------------------------------------------ arranque
  async function iniciar() {
    if (!Supa.configurado) {
      vista.innerHTML = `<div class="caja login">
        <img class="logo-grande" src="img/logo.svg" alt="">
        <h2>Falta conectar la base de datos</h2>
        <p style="color:var(--suave)">Pon la URL y la clave publicable de tu proyecto de Supabase en <code>js/config.js</code>.</p>
        <a class="boton secundario" href="?demo=1">Ver la demostración</a></div>`;
      return;
    }
    if (!Supa.sesion()) return pintarLogin();
    vista.innerHTML = '<div class="vacio">Comprobando tu acceso…</div>';
    try {
      const ok = await Supa.esAdmin();
      if (!ok) return pintarNoAdmin();
      btnSalir.classList.remove('oculto');
      ruta();
    } catch (e) {
      if (e.status === 401 || e.status === 403) { await Supa.salir(); return pintarLogin('Tu sesión caducó. Vuelve a entrar.'); }
      vista.innerHTML = `<div class="caja login"><h2>No se pudo conectar</h2>
        <p style="color:var(--suave)">${U.esc(e.message)}</p>
        <button class="boton principal" onclick="location.reload()">Reintentar</button></div>`;
    }
  }

  btnSalir.onclick = async () => {
    await Supa.salir();
    btnSalir.classList.add('oculto');
    location.hash = '';
    pintarLogin();
  };

  function pintarLogin(msg) {
    vista.innerHTML = `<div class="caja login">
      <img class="logo-grande" src="img/logo.svg" alt="">
      <h1 style="margin:0 0 4px;font-size:24px">Administración</h1>
      <p style="color:var(--suave);margin:0 0 18px">Entra con tu usuario de Supabase.</p>
      ${Supa.demo ? '<div class="aviso" style="margin:0 0 14px">Modo demostración: escribe cualquier email y contraseña.</div>' : ''}
      ${msg ? `<div class="aviso" style="margin:0 0 14px">${U.esc(msg)}</div>` : ''}
      <form id="f-login">
        <label class="campo"><span>Email</span><input type="email" name="email" required autocomplete="username"></label>
        <label class="campo"><span>Contraseña</span><input type="password" name="clave" required autocomplete="current-password"></label>
        <button class="boton principal ancho grande" type="submit">Entrar</button>
      </form>
    </div>`;
    document.getElementById('f-login').onsubmit = async (e) => {
      e.preventDefault();
      const f = e.target;
      const b = f.querySelector('button');
      b.disabled = true; b.textContent = 'Entrando…';
      try {
        await Supa.entrar(f.email.value.trim(), f.clave.value);
        iniciar();
      } catch (err) {
        b.disabled = false; b.textContent = 'Entrar';
        const m = /invalid/i.test(err.message) ? 'Email o contraseña incorrectos.' : err.message;
        U.tostada(m, 'error');
      }
    };
  }

  function pintarNoAdmin() {
    btnSalir.classList.remove('oculto');
    const s = Supa.sesion();
    vista.innerHTML = `<div class="caja login">
      <h2>Este usuario no es administrador</h2>
      <p style="color:var(--suave)">Entraste como <b>${U.esc(s && s.email)}</b>, pero ese email no está en la lista de administradores
      (tabla <code>store_admins</code> en Supabase).</p>
    </div>`;
  }

  // ------------------------------------------------------------ rutas
  function ruta() {
    const h = location.hash;
    if (h === '#/nueva') return pintarFormulario(null);
    const m = h.match(/^#\/editar\/(.+)$/);
    if (m) return pintarFormulario(decodeURIComponent(m[1]));
    pintarLista();
  }
  window.addEventListener('hashchange', () => { if (Supa.sesion()) ruta(); });

  // ------------------------------------------------------------ lista
  async function pintarLista() {
    vista.innerHTML = '<div class="vacio">Cargando apps…</div>';
    try {
      apps = await Supa.listar();
    } catch (e) {
      vista.innerHTML = `<div class="caja" style="margin-top:22px"><h2>No se pudieron cargar las apps</h2>
        <p style="color:var(--suave)">${U.esc(e.message)}</p>
        <p style="color:var(--suave)">Si es la primera vez, revisa que pegaste el SQL de Free Store en Supabase.</p></div>`;
      return;
    }
    const total = apps.reduce((s, a) => s + (a.descargas || 0), 0);
    const pub = apps.filter((a) => a.publicada).length;
    vista.innerHTML = `
      <div class="admin-cab"><h1>Tus apps</h1>
        <a class="boton principal" href="#/nueva">＋ Nueva app</a></div>
      <div class="cifras-admin">
        <div class="caja"><b>${apps.length}</b><span>apps en total</span></div>
        <div class="caja"><b>${pub}</b><span>publicadas</span></div>
        <div class="caja"><b>${U.numero(total)}</b><span>descargas</span></div>
      </div>
      <div class="caja lista-admin">
        ${apps.length ? apps.map((a) => `
          <div class="fila-app">
            <img class="logo" src="${U.esc(U.url(a.logo_url))}" alt="" onerror="this.style.visibility='hidden'">
            <div class="info">
              <h3>${U.esc(a.nombre)}
                <span class="estado ${a.publicada ? 'pub' : 'borr'}">${a.publicada ? 'PUBLICADA' : 'OCULTA'}</span>
                ${a.destacada ? '<span class="estado dest">DESTACADA</span>' : ''}</h3>
              <div class="meta">${U.esc(a.categoria)} · v${U.esc(a.version)} · ${U.numero(a.descargas)} descargas ·
                ${a.url_32 ? '32' : ''}${a.url_32 && a.url_64 ? ' y ' : ''}${a.url_64 ? '64' : ''}${a.url_32 || a.url_64 ? ' bits' : '<b style="color:var(--rojo)">sin enlaces</b>'}</div>
            </div>
            <a class="boton secundario peq" href="#/editar/${encodeURIComponent(a.id)}">Editar</a>
          </div>`).join('') : `<div class="vacio"><div class="grande">📦</div><b>Todavía no hay apps</b>
            Pulsa “Nueva app” para subir la primera.</div>`}
      </div>`;
  }

  // ------------------------------------------------------------ imágenes
  // Reduce la imagen antes de subirla (menos datos para quien la vea).
  async function preparar(file, lado, calidad) {
    let bmp;
    try { bmp = await createImageBitmap(file); } catch (_) { return file; }
    const k = Math.min(1, lado / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise((ok) => cv.toBlob(ok, 'image/webp', calidad));
    if (blob && blob.type === 'image/webp') return blob;
    return await new Promise((ok) => cv.toBlob(ok, 'image/jpeg', calidad));
  }
  const ext = (b) => (b.type === 'image/webp' ? 'webp' : b.type === 'image/png' ? 'png' : b.type === 'image/gif' ? 'gif' : 'jpg');
  const vistaPrevia = (b) => URL.createObjectURL(b);

  // ------------------------------------------------------------ GitHub
  // Lee una Release de GitHub y devuelve sus APK.
  async function leerRelease(url) {
    const m = String(url).trim().match(/github\.com\/([^/]+)\/([^/#?]+)(?:\/releases(?:\/(tag\/([^/#?]+)|latest))?)?/i);
    if (!m) throw new Error('Eso no parece un enlace de GitHub.');
    const repo = m[1] + '/' + m[2].replace(/\.git$/, '');
    const api = 'https://api.github.com/repos/' + repo + '/releases/' + (m[4] ? 'tags/' + encodeURIComponent(m[4]) : 'latest');
    // Si GitHub no contesta (límite de 60 consultas por hora y conexión, o sin
    // red), los enlaces se arman con los nombres de siempre:
    // <repo>-<versión>-32bit.apk y <repo>-<versión>-64bit.apk
    const armar = () => {
      if (!m[4]) throw new Error('GitHub no respondió. Pega el enlace de la Release con su versión (…/releases/tag/v1.0.0).');
      const tag = m[4], ver = tag.replace(/^v/i, ''), base = 'https://github.com/' + repo + '/releases/download/' + tag + '/' + m[2].replace(/\.git$/, '') + '-' + ver;
      return { version: ver, notas: '', armado: true, apks: [
        { nombre: base.split('/').pop() + '-32bit.apk', url: base + '-32bit.apk', mb: 0, bits: 32 },
        { nombre: base.split('/').pop() + '-64bit.apk', url: base + '-64bit.apk', mb: 0, bits: 64 }] };
    };
    let r;
    try { r = await fetch(api, { headers: { Accept: 'application/vnd.github+json' } }); } catch { return armar(); }
    if (r.status === 404) throw new Error('No encontré esa Release. ¿El repositorio es público y la Release está publicada?');
    if (!r.ok) return armar();
    const d = await r.json();
    const apks = (d.assets || []).filter((x) => /\.apk$/i.test(x.name));
    return {
      version: String(d.tag_name || '').replace(/^v/i, ''),
      notas: d.body || '',
      apks: apks.map((x) => ({
        nombre: x.name, url: x.browser_download_url, mb: x.size / 1048576,
        bits: /arm64|v8a|aarch64|64/i.test(x.name) ? 64 : /armeabi|v7a|armv7|32/i.test(x.name) ? 32 : 0,
      })),
    };
  }

  // ------------------------------------------------------------ formulario
  function pintarFormulario(id) {
    const a = id ? apps.find((x) => x.id === id) : null;
    if (id && !a) {
      // Se abrió directo el enlace de edición: cargar primero.
      vista.innerHTML = '<div class="vacio">Cargando…</div>';
      Supa.listar().then((l) => { apps = l; if (apps.find((x) => x.id === id)) pintarFormulario(id); else location.hash = ''; })
        .catch((e) => U.tostada(e.message, 'error'));
      return;
    }
    const d = a || { nombre: '', resumen: '', categoria: '', version: '1.0.0', descripcion: '', novedades: '',
      android_min: '', tamano: '', url_32: '', url_64: '', logo_url: '', capturas: [], publicada: true, destacada: false };

    // Estado de las imágenes: {url} ya subida, o {blob} nueva.
    let logo = d.logo_url ? { url: d.logo_url } : null;
    let caps = (d.capturas || []).map((u) => ({ url: u }));
    const quitadas = [];

    const cats = [...new Set(CATEGORIAS.concat(apps.map((x) => x.categoria)))].filter(Boolean);

    vista.innerHTML = `
      <div class="admin-cab"><h1>${a ? 'Editar ' + U.esc(a.nombre) : 'Nueva app'}</h1>
        <a class="boton secundario" href="#/">← Volver</a></div>
      <form id="f-app" autocomplete="off">
        <div class="caja">
          <h2>📦 Archivos APK (GitHub Releases)</h2>
          <label class="campo"><span>Enlace de la Release (opcional, rellena todo solo)</span></label>
          <div class="github">
            <input type="url" id="gh" placeholder="https://github.com/usuario/repo/releases/tag/v1.0.0">
            <button class="boton secundario" type="button" id="gh-leer">Leer</button>
          </div>
          <div class="assets" id="gh-assets"></div>
          <div class="fila" style="margin-top:14px">
            <label class="campo"><span>Enlace APK de 32 bits</span>
              <input type="url" name="url_32" value="${U.esc(d.url_32)}" placeholder="https://github.com/.../app-armeabi-v7a.apk">
              <small>Para teléfonos de 32 bits (armeabi-v7a). Déjalo vacío si no hay.</small></label>
            <label class="campo"><span>Enlace APK de 64 bits</span>
              <input type="url" name="url_64" value="${U.esc(d.url_64)}" placeholder="https://github.com/.../app-arm64-v8a.apk">
              <small>Para teléfonos de 64 bits (arm64-v8a). Déjalo vacío si no hay.</small></label>
          </div>
        </div>

        <div class="caja">
          <h2>📝 Datos de la app</h2>
          <div class="fila">
            <label class="campo"><span>Nombre *</span><input type="text" name="nombre" maxlength="60" required value="${U.esc(d.nombre)}"></label>
            <label class="campo"><span>Frase corta</span><input type="text" name="resumen" maxlength="60" value="${U.esc(d.resumen)}" placeholder="Ej.: Chatea con tus amigos"></label>
          </div>
          <div class="fila3">
            <label class="campo"><span>Categoría *</span>
              <input type="text" name="categoria" list="cats" required value="${U.esc(d.categoria)}" placeholder="Elige o escribe una">
              <datalist id="cats">${cats.map((c) => `<option value="${U.esc(c)}">`).join('')}</datalist></label>
            <label class="campo"><span>Versión *</span><input type="text" name="version" required maxlength="20" value="${U.esc(d.version)}"></label>
            <label class="campo"><span>Tamaño</span><input type="text" name="tamano" maxlength="20" value="${U.esc(U.tamano(d.tamano))}" placeholder="Ej.: 25 MB"></label>
          </div>
          <label class="campo"><span>Requiere</span>
            <select name="android_min">${ANDROIDS.map((v) => `<option value="${v}" ${v === d.android_min ? 'selected' : ''}>${v ? v + ' o superior' : '—'}</option>`).join('')}</select></label>
          <label class="campo"><span>Descripción</span><textarea name="descripcion" maxlength="4000" placeholder="Qué hace la app, para quién es…">${U.esc(d.descripcion)}</textarea></label>
          <label class="campo"><span>Novedades de esta versión</span><textarea name="novedades" maxlength="2000" style="min-height:80px">${U.esc(d.novedades)}</textarea></label>
          <label class="interruptor"><input type="checkbox" name="publicada" ${d.publicada ? 'checked' : ''}> Publicada (visible en la tienda)</label>
          <label class="interruptor"><input type="checkbox" name="destacada" ${d.destacada ? 'checked' : ''}> Destacada (sale arriba en “Apps Destacadas”)</label>
        </div>

        <div class="caja">
          <h2>🖼️ Logo</h2>
          <div class="vista-logo" id="logo-vista"></div>
          <label class="subida" id="logo-subida">
            <input type="file" accept="image/*" id="logo-archivo">
            Toca para elegir el logo <small style="display:block">Cuadrado, idealmente 512×512. Se reduce solo.</small>
          </label>
        </div>

        <div class="caja">
          <h2>📱 Capturas de pantalla</h2>
          <div class="miniaturas" id="caps-vista"></div>
          <label class="subida" id="caps-subida">
            <input type="file" accept="image/*" multiple id="caps-archivo">
            Toca para añadir capturas <small style="display:block">Puedes elegir varias a la vez. Se reducen solas.</small>
          </label>
        </div>

        <div class="caja" id="guardando" style="display:none">
          <b id="guardando-txt">Guardando…</b>
          <div class="progreso"><div id="barra"></div></div>
        </div>

        <div class="botones">
          ${a ? '<button class="boton peligro" type="button" id="borrar">Borrar app</button>' : ''}
          <a class="boton secundario" href="#/">Cancelar</a>
          <button class="boton principal grande" type="submit" id="guardar">${a ? 'Guardar cambios' : 'Publicar app'}</button>
        </div>
      </form>`;

    const f = document.getElementById('f-app');

    // --- logo
    function verLogo() {
      const src = logo ? (logo.blob ? vistaPrevia(logo.blob) : U.url(logo.url)) : '';
      document.getElementById('logo-vista').innerHTML = src
        ? `<img class="logo" src="${U.esc(src)}" alt="" style="width:96px;height:96px">
           <button class="boton peligro peq" type="button" id="logo-quitar">Quitar</button>` : '';
      const q = document.getElementById('logo-quitar');
      if (q) q.onclick = () => { if (logo && logo.url) quitadas.push(logo.url); logo = null; verLogo(); };
    }
    document.getElementById('logo-archivo').onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      if (logo && logo.url) quitadas.push(logo.url);
      logo = { blob: await preparar(file, 512, 0.9) };
      verLogo();
      e.target.value = '';
    };

    // --- capturas
    function verCaps() {
      document.getElementById('caps-vista').innerHTML = caps.map((c, i) => `
        <div class="mini"><img src="${U.esc(c.blob ? vistaPrevia(c.blob) : U.url(c.url))}" alt="">
          <div class="acciones">
            <button type="button" data-mover="${i}" data-d="-1" title="Mover a la izquierda" ${i === 0 ? 'style="visibility:hidden"' : ''}>‹</button>
            <button type="button" class="quitar" data-quitar="${i}" title="Quitar">✕</button>
            <button type="button" data-mover="${i}" data-d="1" title="Mover a la derecha" ${i === caps.length - 1 ? 'style="visibility:hidden"' : ''}>›</button>
          </div></div>`).join('');
    }
    document.getElementById('caps-vista').onclick = (e) => {
      const q = e.target.closest('[data-quitar]');
      if (q) { const [c] = caps.splice(Number(q.dataset.quitar), 1); if (c.url) quitadas.push(c.url); verCaps(); return; }
      const m = e.target.closest('[data-mover]');
      if (m) {
        const i = Number(m.dataset.mover), j = i + Number(m.dataset.d);
        [caps[i], caps[j]] = [caps[j], caps[i]];
        verCaps();
      }
    };
    document.getElementById('caps-archivo').onchange = async (e) => {
      for (const file of e.target.files) caps.push({ blob: await preparar(file, 1280, 0.82) });
      verCaps();
      e.target.value = '';
    };
    // arrastrar y soltar
    [['logo-subida', 'logo-archivo'], ['caps-subida', 'caps-archivo']].forEach(([zona, input]) => {
      const z = document.getElementById(zona);
      z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('encima'); });
      z.addEventListener('dragleave', () => z.classList.remove('encima'));
      z.addEventListener('drop', (e) => {
        e.preventDefault(); z.classList.remove('encima');
        const inp = document.getElementById(input);
        const dt = new DataTransfer();
        [...e.dataTransfer.files].filter((x) => x.type.startsWith('image/')).forEach((x) => dt.items.add(x));
        inp.files = dt.files;
        inp.dispatchEvent(new Event('change'));
      });
    });

    // --- GitHub
    const gh = document.getElementById('gh');
    let leido = '';
    const leer = async () => {
      const box = document.getElementById('gh-assets');
      leido = gh.value.trim();
      box.innerHTML = '<div class="asset"><span>Leyendo la Release…</span></div>';
      try {
        const r = await leerRelease(gh.value);
        if (!r.apks.length) { box.innerHTML = '<div class="asset"><span>Esa Release no tiene archivos .apk.</span></div>'; return false; }
        let a32 = r.apks.find((x) => x.bits === 32);
        let a64 = r.apks.find((x) => x.bits === 64);
        const otro = r.apks.find((x) => x.bits === 0);
        if (!a32 && !a64 && otro) a32 = otro; // un APK universal: sirve para todos
        if (a32) f.url_32.value = a32.url;
        if (a64) f.url_64.value = a64.url;
        if (r.version && (!a || f.version.value === d.version)) f.version.value = r.version;
        const mb = Math.max(a32 ? a32.mb : 0, a64 ? a64.mb : 0);
        if (mb) f.tamano.value = Math.round(mb) + ' MB';
        if (r.notas && !f.novedades.value.trim()) f.novedades.value = r.notas.slice(0, 2000);
        box.innerHTML = r.apks.map((x) => `<div class="asset">📦 <span>${U.esc(x.nombre)}</span>
          <b>${x === a32 ? '32 bits' : x === a64 ? '64 bits' : 'sin usar'}</b>${x.mb ? ' · ' + Math.round(x.mb) + ' MB' : ''}</div>`).join('') +
          (r.armado
            ? '<div class="asset" style="background:var(--menta)">✅ Enlaces y versión rellenados (GitHub no respondió, así que el tamaño ponlo a mano).</div>'
            : '<div class="asset" style="background:var(--menta)">✅ Enlaces, versión y tamaño rellenados. Revísalos abajo.</div>');
        return true;
      } catch (err) {
        box.innerHTML = `<div class="asset" style="color:var(--rojo)"><span>${U.esc(err.message)}</span></div>`;
        return false;
      }
    };
    document.getElementById('gh-leer').onclick = leer;
    // Al pegar o escribir un enlace de GitHub, se lee solo.
    let espera;
    gh.addEventListener('input', () => {
      clearTimeout(espera);
      if (/github\.com\/[^/]+\/[^/]+/i.test(gh.value) && gh.value.trim() !== leido) espera = setTimeout(leer, 500);
    });

    // --- borrar
    const bb = document.getElementById('borrar');
    if (bb) bb.onclick = async () => {
      if (!confirm(`¿Borrar “${a.nombre}” de la tienda? Esto no se puede deshacer.`)) return;
      bb.disabled = true;
      try {
        await Supa.borrar(a.id);
        await Supa.borrarImagenes([a.logo_url].concat(a.capturas || []));
        U.tostada('App borrada');
        location.hash = '';
      } catch (err) { bb.disabled = false; U.tostada(err.message, 'error'); }
    };

    // --- guardar
    f.onsubmit = async (e) => {
      e.preventDefault();
      // Si pegaron el enlace de la Release en una casilla de APK, se usa como Release.
      for (const k of ['url_32', 'url_64']) {
        if (/github\.com\/[^/]+\/[^/]+\/releases(\/tag\/[^/]+|\/latest)?\/?$/i.test(f[k].value.trim())) {
          if (!gh.value.trim()) gh.value = f[k].value.trim();
          f[k].value = '';
        }
      }
      // Si hay enlace de GitHub pero faltan los APK, leerlo antes de guardar.
      if (gh.value.trim() && !f.url_32.value.trim() && !f.url_64.value.trim()) {
        if (!(await leer())) return U.tostada('No pude leer la Release de GitHub. Revisa el enlace.', 'error');
      }
      const enlaces = ['url_32', 'url_64'].map((k) => f[k].value.trim());
      for (const u of enlaces) {
        if (u && !/^https:\/\//i.test(u)) return U.tostada('Los enlaces deben empezar por https://', 'error');
      }
      if (!enlaces[0] && !enlaces[1] && f.publicada.checked &&
          !confirm('La app no tiene enlaces de descarga. ¿Publicarla igual (saldrá “Disponible pronto”)?')) return;

      const btn = document.getElementById('guardar');
      const caja = document.getElementById('guardando');
      const txt = document.getElementById('guardando-txt');
      const barra = document.getElementById('barra');
      btn.disabled = true; caja.style.display = '';
      const pasos = (logo && logo.blob ? 1 : 0) + caps.filter((c) => c.blob).length + 1;
      let hecho = 0;
      const avanzar = (t) => { hecho++; txt.textContent = t; barra.style.width = Math.round(hecho / pasos * 100) + '%'; };

      try {
        const appId = a ? a.id : (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
        const sello = Date.now().toString(36);
        let logoUrl = '';
        if (logo && logo.blob) {
          txt.textContent = 'Subiendo el logo…';
          logoUrl = await Supa.subir(`apps/${appId}/logo-${sello}.${ext(logo.blob)}`, logo.blob);
          avanzar('Logo subido');
        } else if (logo) logoUrl = logo.url;
        const capUrls = [];
        for (let i = 0; i < caps.length; i++) {
          const c = caps[i];
          if (c.blob) {
            txt.textContent = `Subiendo captura ${i + 1} de ${caps.length}…`;
            capUrls.push(await Supa.subir(`apps/${appId}/cap-${sello}-${i}.${ext(c.blob)}`, c.blob));
            avanzar('Captura subida');
          } else capUrls.push(c.url);
        }
        const datos = {
          nombre: f.nombre.value.trim(),
          resumen: f.resumen.value.trim(),
          categoria: f.categoria.value.trim() || 'Apps',
          version: f.version.value.trim() || '1.0.0',
          tamano: U.tamano(f.tamano.value),
          android_min: f.android_min.value,
          descripcion: f.descripcion.value.trim(),
          novedades: f.novedades.value.trim(),
          url_32: enlaces[0],
          url_64: enlaces[1],
          logo_url: logoUrl,
          capturas: capUrls,
          publicada: f.publicada.checked,
          destacada: f.destacada.checked,
        };
        txt.textContent = 'Guardando los datos…';
        if (a) await Supa.guardar(a.id, datos);
        else await Supa.crear(Object.assign({ id: appId }, datos));
        avanzar('¡Listo!');
        await Supa.borrarImagenes(quitadas);
        U.tostada(a ? 'Cambios guardados' : '¡App publicada!');
        location.hash = '';
      } catch (err) {
        btn.disabled = false;
        caja.style.display = 'none';
        U.tostada('No se pudo guardar: ' + err.message, 'error');
      }
    };

    verLogo();
    verCaps();
  }

  iniciar();
})();
