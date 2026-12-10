// Página pública de Free Store.
(function () {
  const C = window.FREESTORE;
  const vista = document.getElementById('vista');
  const buscar = document.getElementById('buscar');
  const SUF = Supa.demo ? '_demo' : '';
  const CACHE = 'freestore_cache' + SUF;
  const BIBLIO = 'freestore_biblioteca' + SUF;
  const VISTO = 'freestore_visto' + SUF;

  const estado = { apps: [], cargando: true, sinConexion: false, texto: '' };
  const ultimaVisita = Number(localStorage.getItem(VISTO) || 0);

  // ------------------------------------------------------------ datos
  function leerCache() {
    try {
      const c = JSON.parse(localStorage.getItem(CACHE) || 'null');
      if (c && Array.isArray(c.apps)) return c.apps;
    } catch (_) {}
    return null;
  }

  async function cargar() {
    if (!Supa.configurado) { estado.cargando = false; pintar(); return; } // aún sin base de datos
    const c = leerCache();
    if (c) { estado.apps = c; estado.cargando = false; pintar(); }
    try {
      const apps = (await Supa.listar()).filter((a) => a.publicada);
      estado.apps = apps;
      estado.sinConexion = false;
      localStorage.setItem(CACHE, JSON.stringify({ apps, fecha: Date.now() }));
    } catch (e) {
      console.warn(e);
      estado.sinConexion = true;
    }
    estado.cargando = false;
    pintar();
    setTimeout(() => localStorage.setItem(VISTO, String(Date.now())), 4000);
  }

  // Apps descargadas desde este teléfono (para "Mi Biblioteca").
  function biblioteca() {
    try { return JSON.parse(localStorage.getItem(BIBLIO) || '{}'); } catch (_) { return {}; }
  }
  function anotarDescarga(a, bits) {
    const b = biblioteca();
    b[a.id] = { version: a.version, bits, fecha: Date.now() };
    localStorage.setItem(BIBLIO, JSON.stringify(b));
  }

  const porFecha = (l) => l.slice().sort((a, b) => new Date(b.actualizado) - new Date(a.actualizado));
  const porDescargas = (l) => l.slice().sort((a, b) => (b.descargas - a.descargas) || (new Date(b.actualizado) - new Date(a.actualizado)));
  const porNombre = (l) => l.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

  function categorias() {
    const m = new Map();
    estado.apps.forEach((a) => m.set(a.categoria, (m.get(a.categoria) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
  }

  function populares() {
    return new Set(porDescargas(estado.apps).filter((a) => a.descargas > 0).slice(0, 3).map((a) => a.id));
  }

  function buscarEn(l, t) {
    const n = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const q = n(t.trim());
    return l.filter((a) => [a.nombre, a.categoria, a.resumen, a.descripcion].some((x) => n(x).includes(q)));
  }

  // ------------------------------------------------------------ piezas
  function carta(a, puesto, pop) {
    const clase = puesto === 1 ? 'oro' : puesto === 2 ? 'plata' : puesto === 3 ? 'bronce' : '';
    const insignia = U.esNueva(a) ? '<span class="insignia nuevo">Nuevo</span>'
      : (pop && pop.has(a.id)) ? '<span class="insignia popular">Popular</span>' : '';
    const hay = a.url_32 || a.url_64;
    return `<article class="carta" data-app="${U.esc(a.id)}">
      ${insignia}
      ${puesto ? `<span class="puesto ${clase}">#${puesto}</span>` : ''}
      <img class="logo" src="${U.esc(U.url(a.logo_url))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
      <h3>${U.esc(a.nombre)}</h3>
      <div class="resumen">${U.esc(a.resumen || a.categoria)}</div>
      <div class="stats">
        <span title="Descargas">${U.icono.descarga} ${U.numero(a.descargas)}</span>
        <span title="Versión">v${U.esc(a.version)}</span>
      </div>
      <button class="boton principal ancho" data-bajar="${U.esc(a.id)}" ${hay ? '' : 'disabled'}>
        ${U.icono.descarga} ${hay ? 'Descargar' : 'Pronto'}
      </button>
    </article>`;
  }

  function rejilla(lista, opciones) {
    const o = opciones || {};
    if (!lista.length) {
      return `<div class="vacio"><div class="grande">${o.emoji || '📦'}</div><b>${o.vacio || 'Todavía no hay apps aquí'}</b>${o.vacio2 || 'Vuelve pronto: se publican apps nuevas a menudo.'}</div>`;
    }
    const pop = populares();
    return `<div class="rejilla">${lista.map((a, i) => carta(a, o.puestos ? i + 1 : 0, pop)).join('')}</div>`;
  }

  function seccion(icono, titulo, html, enlace) {
    return `<section class="seccion">
      <div class="seccion-titulo"><h2>${icono} ${titulo}</h2>
        ${enlace ? `<a class="ver" href="${enlace}">Ver todas ${U.icono.flecha}</a>` : ''}
      </div>${html}</section>`;
  }

  function chips(activa) {
    const cats = categorias();
    if (!cats.length) return '';
    return `<div class="chips">
      <a class="chip ${activa ? '' : 'activa'}" href="#/">${U.iconoCategoria('Todas')} Todas</a>
      ${cats.map(([c, n]) => `<a class="chip ${activa === c ? 'activa' : ''}" href="#/categoria/${encodeURIComponent(c)}">
        ${U.iconoCategoria(c)} ${U.esc(c)} <span class="n">${n}</span></a>`).join('')}
    </div>`;
  }

  function avisoConexion() {
    return estado.sinConexion
      ? `<div class="aviso">📡 Sin conexión: estás viendo la última copia guardada. Para descargar necesitas internet.</div>` : '';
  }

  function cargando() {
    return `<div class="rejilla" style="margin-top:26px">${'<div class="esqueleto"></div>'.repeat(5)}</div>`;
  }

  // ------------------------------------------------------------ páginas
  function pagInicio() {
    const apps = estado.apps;
    const dest = porFecha(apps.filter((a) => a.destacada));
    let cuerpo;
    if (estado.cargando && !apps.length) cuerpo = cargando();
    else if (!apps.length) {
      cuerpo = `<div class="vacio"><div class="grande">🛍️</div><b>La tienda está casi lista</b>Muy pronto vas a encontrar aquí apps y juegos para descargar.</div>`;
    } else if (apps.length < 6) {
      // Con pocas apps, las secciones repetirían las mismas: una sola lista.
      const orden = dest.concat(porFecha(apps.filter((a) => !a.destacada)));
      cuerpo = seccion('📱', 'Apps disponibles', rejilla(orden));
    } else {
      cuerpo =
        (dest.length ? seccion(U.icono.estrella, 'Apps Destacadas', rejilla(dest.slice(0, 10))) : '') +
        seccion('🆕', 'Novedades', rejilla(porFecha(apps).slice(0, 5)), apps.length > 5 ? '#/novedades' : '') +
        seccion('🏆', 'Top Apps', rejilla(porDescargas(apps).slice(0, 5), { puestos: true }), apps.length > 5 ? '#/top' : '') +
        `<div class="franja"><div class="trofeo">🏆</div>
          <div class="txt"><b>La mejor selección de apps</b><span>Todo en un solo lugar, sin complicaciones.</span></div>
          <div class="cohete">🚀</div></div>` +
        seccion('📱', 'Todas las apps', rejilla(porNombre(apps)));
    }
    return `
      <section class="hero">
        <div class="texto">
          <h1>Free <span class="s">Store</span></h1>
          <h2>Tu tienda de APK <span>favorita</span></h2>
          <p>Descarga las mejores aplicaciones de forma rápida, segura y totalmente <b>gratis</b>.</p>
          <a class="boton-hero" href="#/categorias">${U.icono.descargaG} Explorar Apps ${U.icono.sig}</a>
        </div>
        <div class="dibujo"><img src="img/banner.svg" alt=""></div>
      </section>
      ${avisoConexion()}
      ${chips('')}
      ${cuerpo}`;
  }

  function pagLista(icono, titulo, sub, lista, opciones) {
    return `<h1 class="titulo-pag">${icono} ${titulo}</h1>
      <p class="sub-pag">${sub}</p>${avisoConexion()}
      ${estado.cargando && !estado.apps.length ? cargando() : `<div style="margin-top:18px">${rejilla(lista, opciones)}</div>`}`;
  }

  function pagCategorias() {
    const cats = categorias();
    return `<h1 class="titulo-pag">Categorías</h1>
      <p class="sub-pag">Explora las apps por tipo.</p>${avisoConexion()}
      ${estado.cargando && !estado.apps.length ? cargando() : cats.length ? `<div class="cats">
        ${cats.map(([c, n]) => `<a class="cat-carta" href="#/categoria/${encodeURIComponent(c)}">
          <span class="ic">${U.iconoCategoria(c)}</span>
          <span><b>${U.esc(c)}</b><span>${n} ${n === 1 ? 'app' : 'apps'}</span></span></a>`).join('')}
      </div>` : rejilla([])}`;
  }

  function pagCategoria(c) {
    return chips(c) + pagLista(U.iconoCategoria(c), U.esc(c), 'Todas las apps de esta categoría.',
      porNombre(estado.apps.filter((a) => a.categoria === c)));
  }

  function pagBiblioteca() {
    const b = biblioteca();
    const mias = estado.apps.filter((a) => b[a.id]);
    const conActualizacion = mias.filter((a) => b[a.id].version !== a.version);
    let html = `<h1 class="titulo-pag">Mi Biblioteca</h1>
      <p class="sub-pag">Las apps que descargaste desde este teléfono. Se guarda solo aquí, sin cuentas.</p>`;
    if (conActualizacion.length) {
      html += seccion('🔄', 'Actualizaciones disponibles', rejilla(conActualizacion));
    }
    html += `<div style="margin-top:18px">${rejilla(porFecha(mias), {
      emoji: '📚', vacio: 'Aún no has descargado nada', vacio2: 'Cuando descargues una app, aparecerá aquí y te avisaremos si sale una versión nueva.',
    })}</div>`;
    return html;
  }

  function pagNosotros(sub) {
    const contacto = C.contacto
      ? `Escríbenos a <a href="mailto:${U.esc(C.contacto)}">${U.esc(C.contacto)}</a>.`
      : 'Pronto pondremos aquí una forma de contactarnos.';
    setTimeout(() => {
      const el = sub && document.getElementById(sub);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 30);
    return `<div class="texto-largo">
      <h1 class="titulo-pag">Sobre Nosotros</h1>
      <div class="bloque"><p>Free Store es una tienda de aplicaciones para Android hecha para la comunidad.
Aquí publicamos nuestras propias apps y juegos para que los descargues gratis, de forma rápida y segura, sin cuentas ni complicaciones.</p></div>
      <h2 id="terminos">Términos de Uso</h2>
      <div class="bloque"><p>Las apps de Free Store son gratuitas y se ofrecen tal como están.
Puedes descargarlas e instalarlas en tus dispositivos para uso personal.
No está permitido volver a publicarlas como propias ni modificarlas para engañar a otras personas.</p></div>
      <h2 id="privacidad">Política de Privacidad</h2>
      <div class="bloque"><p>Free Store no te pide cuenta ni datos personales.
Solo contamos cuántas veces se descarga cada app, sin saber quién la descarga.
"Mi Biblioteca" se guarda únicamente en tu teléfono.</p></div>
      <h2 id="contacto">Contacto</h2>
      <div class="bloque"><p>${contacto}</p></div>
      <p class="nota">El robot de Android se reproduce o modifica a partir de un trabajo creado y compartido por Google y se usa según los términos de la licencia Creative Commons 3.0 Attribution.</p>
    </div>`;
  }

  function pagFicha(id) {
    const a = estado.apps.find((x) => x.id === id);
    if (!a) {
      return estado.cargando
        ? `<div class="ficha"><div class="esqueleto" style="height:320px"></div></div>`
        : `<div class="ficha"><button class="volver" data-volver>${U.icono.atras} Volver</button>
           <div class="vacio"><div class="grande">🔍</div><b>Esta app ya no está disponible</b>Puede que la hayan quitado de la tienda.</div></div>`;
    }
    const caps = (a.capturas || []).map(U.url).filter(Boolean);
    const hay = a.url_32 || a.url_64;
    const mia = biblioteca()[a.id];
    const actualizar = mia && mia.version !== a.version;
    document.title = a.nombre + ' · Free Store';
    return `<div class="ficha">
      <button class="volver" data-volver>${U.icono.atras} Volver</button>
      <div class="ficha-cab">
        <img class="logo" src="${U.esc(U.url(a.logo_url))}" alt="">
        <div>
          <h1>${U.esc(a.nombre)}</h1>
          ${a.resumen ? `<div class="resumen">${U.esc(a.resumen)}</div>` : ''}
          <a class="cat" href="#/categoria/${encodeURIComponent(a.categoria)}">${U.esc(a.categoria)}</a>
        </div>
      </div>
      <div class="datos">
        <div class="dato"><b>${U.numero(a.descargas)}</b><span>descargas</span></div>
        <div class="dato"><b>${U.esc(a.version)}</b><span>versión</span></div>
        <div class="dato"><b>${U.esc(U.tamano(a.tamano) || '—')}</b><span>tamaño</span></div>
        <div class="dato"><b>${U.esc(a.android_min || '—')}</b><span>requiere</span></div>
      </div>
      <button class="boton principal ancho grande" data-bajar="${U.esc(a.id)}" ${hay ? '' : 'disabled'}>
        ${U.icono.descargaG} ${!hay ? 'Disponible pronto' : actualizar ? 'Actualizar a la versión ' + U.esc(a.version) : mia ? 'Descargar de nuevo' : 'Descargar gratis'}
      </button>
      ${caps.length ? `<div class="capturas" style="margin-top:18px">${caps.map((c, i) =>
        `<img src="${U.esc(c)}" alt="Captura ${i + 1}" loading="lazy" data-cap="${i}">`).join('')}</div>` : ''}
      ${a.novedades ? `<div class="bloque"><h2>Novedades de la versión ${U.esc(a.version)}</h2><p>${U.esc(a.novedades)}</p></div>` : ''}
      ${a.descripcion ? `<div class="bloque"><h2>Acerca de esta app</h2><p>${U.esc(a.descripcion)}</p></div>` : ''}
      <p class="nota">Actualizada ${U.esc(U.hace(a.actualizado))}</p>
    </div>`;
  }

  // ------------------------------------------------------------ descargar
  async function elegirDescarga(a) {
    const opciones = [];
    const enl = U.enlacesApk(a);
    if (enl[32]) opciones.push({ bits: 32, url: enl[32] });
    if (enl[64]) opciones.push({ bits: 64, url: enl[64] });
    if (!opciones.length) return;

    const det = await U.detectarBits();
    // Si no se sabe, se recomienda 32 bits: funciona en casi todos los teléfonos.
    const rec = opciones.length === 1 ? opciones[0].bits : (det || 32);

    const velo = document.createElement('div');
    velo.className = 'velo';
    velo.innerHTML = `<div class="ventana" role="dialog" aria-modal="true">
      <div class="cab">
        <img class="logo" src="${U.esc(U.url(a.logo_url))}" alt="">
        <div><h2>Descargar ${U.esc(a.nombre)}</h2>
        <div class="sub">Versión ${U.esc(a.version)}${a.tamano ? ' · ' + U.esc(U.tamano(a.tamano)) : ''}</div></div>
      </div>
      ${opciones.map((o) => `
        <button class="opcion ${o.bits === rec ? 'recomendada' : ''}" data-bits="${o.bits}">
          <span class="bits">${o.bits}</span>
          <span><b>${o.bits} bits ${o.bits === rec ? '<span class="etiqueta">RECOMENDADA</span>' : ''}</b>
          <small>${o.bits === 32 ? 'Funciona en casi todos los teléfonos Android' : 'Para teléfonos modernos de 64 bits'}</small></span>
        </button>`).join('')}
      <div class="ayuda">
        ${det ? `Tu teléfono parece de <b>${det} bits</b>. ` : ''}
        ${opciones.length > 1 ? '¿No sabes cuál elegir? Prueba la recomendada. Si al instalar dice <b>“no compatible”</b>, descarga la otra. ' : ''}
        Cuando termine, abre el archivo descargado. Si Android lo pide, permite <b>“instalar apps de origen desconocido”</b>.
      </div>
      <button class="boton secundario ancho" style="margin-top:12px" data-cerrar>Cancelar</button>
    </div>`;
    const cerrar = () => velo.remove();
    velo.addEventListener('click', (e) => {
      if (e.target === velo || e.target.closest('[data-cerrar]')) return cerrar();
      const op = e.target.closest('.opcion');
      if (!op) return;
      const o = opciones.find((x) => x.bits === Number(op.dataset.bits));
      cuentaAtras(velo, a, o);
    });
    document.body.appendChild(velo);
  }

  // Pantalla "Tu descarga comenzará en 3, 2, 1" con barra, y luego descarga directa.
  function cuentaAtras(velo, a, o) {
    const ventana = velo.querySelector('.ventana');
    const interno = U.navegadorInterno();
    ventana.innerHTML = `
      <div class="cuenta">
        <img class="logo" src="${U.esc(U.url(a.logo_url))}" alt="">
        <h2>${U.esc(a.nombre)}</h2>
        <div class="sub">${o.bits} bits · versión ${U.esc(a.version)}${a.tamano ? ' · ' + U.esc(U.tamano(a.tamano)) : ''}</div>
        <p class="aviso-cuenta">Tu descarga comenzará en <b id="seg">3</b></p>
        <div class="barra-cuenta"><i id="relleno"></i></div>
        <div id="despues" hidden>
          <p class="listo">✅ ¡Descarga iniciada!</p>
          <ol class="pasos">
            <li>Espera a que termine en la barra de notificaciones.</li>
            <li>Toca el archivo descargado para instalarlo.</li>
            <li>Si Android lo pide, permite <b>“instalar apps desconocidas”</b>.</li>
          </ol>
          <a class="reintentar" href="${U.esc(o.url)}">¿No empezó? Toca aquí para descargar</a>
          ${interno ? `<div class="ayuda">Estás dentro de otra app (Instagram, Facebook…). Si no descarga, toca <b>⋮</b> arriba a la derecha y elige <b>“Abrir en Chrome”</b>.</div>` : ''}
        </div>
        <button class="boton secundario ancho" style="margin-top:14px" data-cerrar>Cerrar</button>
      </div>`;

    a.descargas = (a.descargas || 0) + 1;
    anotarDescarga(a, o.bits);
    Supa.contarDescarga(a.id).then((n) => { if (n) a.descargas = n; }).catch(() => {});

    const seg = ventana.querySelector('#seg');
    const relleno = ventana.querySelector('#relleno');
    // La barra avanza con el reloj, así va siempre a la par del número.
    const inicio = Date.now();
    const avanza = setInterval(() => {
      const p = Math.min(1, (Date.now() - inicio) / 3000);
      relleno.style.width = (p * 100) + '%';
      if (p >= 1 || !document.body.contains(velo)) clearInterval(avanza);
    }, 50);
    let n = 3;
    const t = setInterval(() => {
      if (!document.body.contains(velo)) return clearInterval(t); // la cerraron
      n -= 1;
      if (n > 0) { seg.textContent = n; return; }
      clearInterval(t);
      ventana.querySelector('.aviso-cuenta').innerHTML = '<b>Descargando…</b>';
      ventana.querySelector('#despues').hidden = false;
      if (Supa.demo) U.tostada('Modo demostración: en la tienda real aquí empieza la descarga.');
      else location.href = o.url; // el enlace del APK descarga directo, sin abrir GitHub
    }, 1000);
    // Al cerrar se repinta para ver el contador de descargas actualizado.
    velo.addEventListener('click', (e) => {
      if (e.target === velo || e.target.closest('[data-cerrar]')) pintar();
    });
  }

  // ------------------------------------------------------------ menú
  const MENU = [
    ['#/', 'inicio', 'Inicio'],
    ['#/categorias', 'categorias', 'Categorías'],
    ['#/top', 'top', 'Top Apps'],
    ['#/novedades', 'novedades', 'Novedades'],
    ['#/biblioteca', 'biblioteca', 'Mi Biblioteca'],
    ['#/nosotros', 'nosotros', 'Sobre Nosotros'],
  ];
  function pintarMenu(ruta) {
    const nuevas = estado.apps.filter((a) => U.esNueva(a)).length;
    const clave = ruta === '' ? 'inicio' : ruta === 'categoria' ? 'categorias' : ruta;
    document.getElementById('menu').innerHTML = MENU.map(([h, ic, t]) =>
      `<a href="${h}" class="${ic === clave ? 'activo' : ''}">${U.icono[ic]} ${t}
        ${ic === 'novedades' && nuevas ? `<span class="cuenta">${nuevas}</span>` : ''}</a>`).join('');
    document.getElementById('menu-movil').innerHTML = MENU.filter((m) => m[1] !== 'nosotros').map(([h, ic, t]) =>
      `<a href="${h}" class="${ic === clave ? 'activo' : ''}">${U.icono[ic]}<span>${t.replace('Mi ', '')}</span></a>`).join('');
    const hayNuevo = estado.apps.some((a) => new Date(a.actualizado).getTime() > ultimaVisita) && ultimaVisita > 0;
    document.getElementById('campana').innerHTML = U.icono.campana + (hayNuevo ? '<span class="punto"></span>' : '');
  }

  // ------------------------------------------------------------ navegación
  function pintar() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    const [ruta, ...resto] = h.split('/');
    const arg = resto.join('/');
    document.title = 'Free Store · Tu tienda de APK favorita';
    pintarMenu(ruta);
    let html;
    if (estado.texto.trim() && ruta !== 'app') {
      html = pagLista('🔍', `Resultados para “${U.esc(estado.texto.trim())}”`, 'Busca por nombre, categoría o descripción.',
        porDescargas(buscarEn(estado.apps, estado.texto)), { emoji: '🔍', vacio: 'No encontramos nada', vacio2: 'Prueba con otras palabras.' });
    } else if (ruta === 'app') html = pagFicha(arg);
    else if (ruta === 'categorias') html = pagCategorias();
    else if (ruta === 'categoria') html = pagCategoria(arg);
    else if (ruta === 'top') html = pagLista('🏆', 'Top Apps', 'Las más descargadas de Free Store.', porDescargas(estado.apps), { puestos: true });
    else if (ruta === 'novedades') html = pagLista('🆕', 'Novedades', 'Las apps nuevas y las actualizadas hace poco.', porFecha(estado.apps));
    else if (ruta === 'biblioteca') html = pagBiblioteca();
    else if (ruta === 'nosotros') html = pagNosotros(arg);
    else html = pagInicio();
    vista.innerHTML = html;
    vista.querySelectorAll('[data-cap]').forEach((img) => {
      const caps = [...vista.querySelectorAll('[data-cap]')].map((x) => x.src);
      img.onclick = () => U.visor(caps, Number(img.dataset.cap));
    });
  }

  vista.addEventListener('click', (e) => {
    const bajar = e.target.closest('[data-bajar]');
    if (bajar) {
      e.stopPropagation();
      const a = estado.apps.find((x) => x.id === bajar.dataset.bajar);
      if (a) elegirDescarga(a);
      return;
    }
    if (e.target.closest('[data-volver]')) {
      if (history.length > 1) history.back(); else location.hash = '#/';
      return;
    }
    const app = e.target.closest('[data-app]');
    if (app) location.hash = '#/app/' + encodeURIComponent(app.dataset.app);
  });

  let reloj = null;
  buscar.addEventListener('input', () => {
    clearTimeout(reloj);
    reloj = setTimeout(() => { estado.texto = buscar.value; pintar(); }, 150);
  });

  window.addEventListener('hashchange', () => {
    if (estado.texto && !location.hash.startsWith('#/app/')) { estado.texto = ''; buscar.value = ''; }
    pintar();
    window.scrollTo(0, 0);
  });

  // piezas fijas
  document.getElementById('ic-buscar').innerHTML = U.icono.buscar;
  document.getElementById('perfil').innerHTML = U.icono.biblioteca;
  document.getElementById('robot').innerHTML = U.robot;
  document.getElementById('redes').innerHTML = [['telegram', 'Telegram'], ['youtube', 'YouTube'], ['github', 'GitHub']]
    .filter(([k]) => U.url(C[k]))
    .map(([k, t]) => `<a href="${U.esc(U.url(C[k]))}" target="_blank" rel="noopener" title="${t}" aria-label="${t}">${U.icono[k]}</a>`).join('');

  pintar();
  cargar();
})();
