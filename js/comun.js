// Utilidades compartidas por la tienda y la administración.
(function () {
  const U = {};

  // Escapa texto para meterlo en HTML sin riesgos.
  U.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  // Solo deja pasar direcciones seguras (http/https, imágenes locales o de ejemplo).
  U.url = function (u) {
    u = String(u || '').trim();
    if (/^https?:\/\//i.test(u) || /^data:image\//i.test(u) || /^demo\//.test(u)) return u;
    return '';
  };

  // Enlaces de descarga directa de una app. Si en vez del APK guardaron el
  // enlace de la página de la Release (…/releases/tag/v1.0.0), se arma el
  // enlace directo con los nombres de siempre: <repo>-<versión>-32bit.apk
  U.enlacesApk = function (a) {
    const rel = /^https:\/\/github\.com\/([^/]+)\/([^/#?]+)\/releases\/tag\/([^/#?]+)\/?$/i;
    const directo = (u, bits) => {
      const m = String(u || '').trim().match(rel);
      if (!m) return String(u || '').trim();
      const ver = m[3].replace(/^v/i, '');
      return `https://github.com/${m[1]}/${m[2]}/releases/download/${m[3]}/${m[2]}-${ver}-${bits}bit.apk`;
    };
    const r32 = rel.test(a.url_32 || ''), r64 = rel.test(a.url_64 || '');
    return {
      32: directo(a.url_32 || (r64 ? a.url_64 : ''), 32),
      64: directo(a.url_64 || (r32 ? a.url_32 : ''), 64),
    };
  };

  // Navegadores de dentro de apps (Instagram, Facebook…) que suelen bloquear descargas.
  U.navegadorInterno = () => /Instagram|FBAN|FBAV|FB_IAB|Messenger|Line\/|TikTok|musical_ly|Snapchat|wv\)/i.test(navigator.userAgent);

  // "28" -> "28 MB"; si ya trae unidad (MB, KB, GB) se deja igual.
  U.tamano = function (t) {
    t = String(t || '').trim();
    return /^\d+([.,]\d+)?$/.test(t) ? t + ' MB' : t.replace(/^(\d+([.,]\d+)?)\s*(mb|kb|gb)$/i, (m, n, d, u) => n + ' ' + u.toUpperCase());
  };

  U.numero = function (n) {
    n = Number(n) || 0;
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace('.', ',') + ' M';
    if (n >= 1e4) return Math.round(n / 1e3) + ' mil';
    return n.toLocaleString('es');
  };

  U.hace = function (fecha) {
    const d = (Date.now() - new Date(fecha).getTime()) / 1000;
    if (!isFinite(d)) return '';
    if (d < 60) return 'hace un momento';
    const m = Math.floor(d / 60); if (m < 60) return 'hace ' + m + (m === 1 ? ' minuto' : ' minutos');
    const h = Math.floor(m / 60); if (h < 24) return 'hace ' + h + (h === 1 ? ' hora' : ' horas');
    const dd = Math.floor(h / 24); if (dd < 30) return 'hace ' + dd + (dd === 1 ? ' día' : ' días');
    const mm = Math.floor(dd / 30); if (mm < 12) return 'hace ' + mm + (mm === 1 ? ' mes' : ' meses');
    const a = Math.floor(mm / 12); return 'hace ' + a + (a === 1 ? ' año' : ' años');
  };

  U.esNueva = function (app) {
    return Date.now() - new Date(app.creado).getTime() < 7 * 864e5;
  };

  let reloj = null;
  U.tostada = function (texto, tipo) {
    let t = document.querySelector('.tostada');
    if (!t) { t = document.createElement('div'); document.body.appendChild(t); }
    t.className = 'tostada ' + (tipo || '');
    t.textContent = texto;
    clearTimeout(reloj);
    reloj = setTimeout(() => t.remove(), 3800);
  };

  // ¿El teléfono es de 32 o 64 bits? (null = no se sabe / no es Android)
  U.detectarBits = async function () {
    const ua = navigator.userAgent || '';
    if (!/Android/i.test(ua)) return null;
    if (/aarch64|arm64|armv8/i.test(ua)) return 64;
    if (/armv7|armeabi|armv6/i.test(ua)) return 32;
    try {
      if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
        const v = await navigator.userAgentData.getHighEntropyValues(['bitness']);
        if (v.bitness === '64') return 64;
        if (v.bitness === '32') return 32;
      }
    } catch (_) {}
    return null;
  };

  // Visor de capturas a pantalla completa.
  U.visor = function (lista, i) {
    const v = document.createElement('div');
    v.className = 'visor';
    v.innerHTML = '<img alt=""><button class="cerrar" aria-label="Cerrar">✕</button>' +
      (lista.length > 1 ? '<button class="ant" aria-label="Anterior">‹</button><button class="sig" aria-label="Siguiente">›</button>' : '');
    const img = v.querySelector('img');
    const ver = () => { img.src = lista[i]; };
    const mover = (d) => { i = (i + d + lista.length) % lista.length; ver(); };
    const cerrar = () => { v.remove(); document.removeEventListener('keydown', teclas); };
    function teclas(e) {
      if (e.key === 'Escape') cerrar();
      if (e.key === 'ArrowLeft') mover(-1);
      if (e.key === 'ArrowRight') mover(1);
    }
    v.addEventListener('click', (e) => {
      if (e.target.classList.contains('ant')) mover(-1);
      else if (e.target.classList.contains('sig')) mover(1);
      else if (e.target !== img) cerrar();
    });
    let x0 = null;
    v.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    v.addEventListener('touchend', (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) mover(dx < 0 ? 1 : -1);
      x0 = null;
    });
    document.addEventListener('keydown', teclas);
    ver();
    document.body.appendChild(v);
  };

  // Iconos (trazos simples, se tiñen con el color del texto).
  const ic = (d, extra) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${d}</svg>`;
  U.icono = {
    descarga: ic('<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>', 'stroke-width="2.6" style="width:16px;height:16px"'),
    descargaG: ic('<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>', 'stroke-width="2.6"'),
    atras: ic('<path d="M15 5l-7 7 7 7"/>', 'stroke-width="2.6"'),
    flecha: ic('<path d="M5 12h14m-6-6 6 6-6 6"/>', 'stroke-width="2.4" style="width:18px;height:18px"'),
    sig: ic('<path d="M9 5l7 7-7 7"/>', 'stroke-width="2.8" style="width:18px;height:18px"'),
    buscar: ic('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 'stroke-width="2.4"'),
    inicio: ic('<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
    categorias: ic('<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>'),
    top: ic('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3m10-4h3v1a3 3 0 0 1-3 3M12 14v3m-4 4h8m-6-4h4v4h-4z"/>'),
    novedades: ic('<path d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1M5.6 18.4l2.1-2.1m8.6-8.6 2.1-2.1"/><circle cx="12" cy="12" r="3"/>'),
    biblioteca: ic('<path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z"/>'),
    nosotros: ic('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>'),
    campana: ic('<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>'),
    estrella: '<svg class="i" viewBox="0 0 24 24" fill="#f5b400"><path d="M12 2.8l2.8 5.8 6.4.8-4.7 4.4 1.2 6.3L12 17l-5.7 3.1 1.2-6.3-4.7-4.4 6.4-.8z"/></svg>',
    telegram: '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><path d="M21.5 4.3 2.9 11.5c-1.3.5-1.2 1.3-.2 1.6l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.5-1.5zM9.4 14.2l8.5-7.6-6.6 8.7-.3 3.2z"/></svg>',
    youtube: '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><path d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2 31 31 0 0 0 1.6 12 31 31 0 0 0 2 15.8a3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .4-3.8 31 31 0 0 0-.4-3.8zM10 15V9l5.2 3z"/></svg>',
    github: '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.4 1.1 2.9.8.1-.7.4-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1a9.6 9.6 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7 1 .7 1.9V21c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/></svg>',
  };

  // Icono de cada categoría (por nombre; si no se conoce, una cuadrícula).
  const CATS = [
    [/juego|game/i, '<rect x="2" y="7" width="20" height="11" rx="5.5"/><path d="M7 10.5v4M5 12.5h4"/><circle cx="16" cy="11" r=".6" fill="currentColor"/><circle cx="18" cy="13.5" r=".6" fill="currentColor"/>'],
    [/herram|util/i, '<path d="M14.7 6.3a4 4 0 0 0-5.4 5l-6 6a1.4 1.4 0 0 0 2 2l6-6a4 4 0 0 0 5-5.4l-2.6 2.6-2.2-.4-.4-2.2z"/>'],
    [/product|oficina|trabajo/i, '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 12h18"/>'],
    [/entreten|video|pel/i, '<path d="M7 4.5v15l12-7.5z"/>'],
    [/social|chat|mensaj|comunic/i, '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>'],
    [/educa|estud|escuel/i, '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>'],
    [/m[uú]sica|audio|radio/i, '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'],
    [/foto|imagen|c[aá]mara|multimedia/i, '<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M9 6l1.5-2h3L15 6"/>'],
    [/salud|deporte|fitness/i, '<path d="M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.4 8.8 11 8.8 11s8.8-5.6 8.8-11z"/>'],
    [/finanz|dinero|banco|compra/i, '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M6 15h4"/>'],
    [/mapa|viaje|transporte|gps/i, '<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'],
    [/lectura|libro|noticia/i, '<path d="M4 5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h6M8 11h6"/>'],
  ];
  U.iconoCategoria = function (nombre) {
    if (nombre === 'Todas') return ic('<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>');
    const c = CATS.find(([re]) => re.test(nombre || ''));
    return ic(c ? c[1] : '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>');
  };

  // Robot decorativo (basado en el robot de Android, licencia CC BY 3.0).
  U.robot = '<svg viewBox="0 0 160 130"><ellipse cx="80" cy="128" rx="90" ry="26" fill="#bdeedd"/>' +
    '<g fill="#7cc84a"><path d="M40 70a40 40 0 0 1 80 0z"/><rect x="40" y="76" width="80" height="60" rx="10"/>' +
    '<rect x="16" y="40" width="16" height="48" rx="8" transform="rotate(-30 24 64)"/><rect x="126" y="76" width="16" height="44" rx="8"/></g>' +
    '<g stroke="#7cc84a" stroke-width="5" stroke-linecap="round"><path d="M58 34l-9-14"/><path d="M102 34l9-14"/></g>' +
    '<circle cx="64" cy="54" r="5" fill="#fff"/><circle cx="96" cy="54" r="5" fill="#fff"/></svg>';

  window.U = U;
})();
