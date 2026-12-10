// Datos de ejemplo: solo se usan al abrir la página con ?demo=1
// (sirven para ver el diseño antes de subir apps de verdad).
(function () {
  function logo(c1, c2, figura) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192 192">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      <rect width="192" height="192" rx="44" fill="url(#g)"/>
      <g fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round">${figura}</g></svg>`;
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }
  function captura(c1, c2, texto) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 760">
      <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
      <rect width="360" height="760" fill="url(#g)"/>
      <rect x="30" y="90" width="300" height="70" rx="16" fill="#ffffff2e"/>
      <rect x="30" y="190" width="300" height="300" rx="24" fill="#ffffff22"/>
      <rect x="30" y="520" width="140" height="140" rx="20" fill="#ffffff2e"/>
      <rect x="190" y="520" width="140" height="140" rx="20" fill="#ffffff2e"/>
      <text x="180" y="135" font-family="Arial" font-weight="700" font-size="28"
        text-anchor="middle" fill="#fff">${texto}</text></svg>`;
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }
  const hace = (d) => new Date(Date.now() - d * 864e5).toISOString();
  const F = {
    juego: '<rect x="36" y="66" width="120" height="66" rx="33"/><path d="M68 88v22M57 99h22"/><circle cx="124" cy="92" r="3"/><circle cx="136" cy="106" r="3"/>',
    velo: '<path d="M46 128a50 50 0 1 1 100 0"/><path d="M96 128l26-30"/>',
    nota: '<rect x="54" y="40" width="84" height="112" rx="12"/><path d="M74 76h44M74 98h44M74 120h26"/>',
    musica: '<path d="M78 136V56l60-12v76"/><circle cx="64" cy="136" r="14"/><circle cx="124" cy="122" r="14"/>',
    camara: '<rect x="38" y="62" width="116" height="84" rx="16"/><circle cx="96" cy="104" r="22"/><path d="M78 62l8-14h20l8 14"/>',
    libro: '<path d="M44 52h40a12 12 0 0 1 12 12v84a10 10 0 0 0-10-10H44zM148 52h-40a12 12 0 0 0-12 12v84a10 10 0 0 1 10-10h42z"/>',
    chat: '<path d="M44 58h104v66H88l-26 22v-22H44z"/>',
    linterna: '<path d="M76 44h40l-8 34v70H84V78z"/><path d="M96 98v14"/>',
    dinero: '<rect x="34" y="62" width="124" height="72" rx="12"/><circle cx="96" cy="98" r="16"/>',
    escuela: '<path d="M30 82l66-32 66 32-66 32z"/><path d="M58 96v28c0 10 18 20 38 20s38-10 38-20V96"/>',
  };
  const caps = (c1, c2, nombre) => [captura(c1, c2, nombre), captura(c2, c1, 'Ajustes'), captura(c1, '#0b1210', 'Inicio')];
  const base = (o) => Object.assign({
    resumen: '', descripcion: '', novedades: '', android_min: 'Android 8', tamano: '20 MB',
    url_32: 'https://github.com/ejemplo/app/releases/download/v1/app-32bits.apk',
    url_64: 'https://github.com/ejemplo/app/releases/download/v1/app-64bits.apk',
    publicada: true, destacada: false, capturas: [],
  }, o);
  window.FREESTORE_DEMO = [
    base({ id: 'd1', nombre: 'Carrera Neón', resumen: 'Esquiva y salta a toda velocidad', categoria: 'Juegos', version: '1.5.0',
      descripcion: 'Un juego de reflejos con varios niveles y ranking mundial.\nFunciona sin internet.', novedades: 'Nuevo ranking mundial.',
      logo_url: logo('#8b5cf6', '#ec4899', F.juego), capturas: caps('#4c1d95', '#be185d', 'Carrera Neón'),
      descargas: 1287, destacada: true, creado: hace(20), actualizado: hace(1), tamano: '25 MB', android_min: 'Android 10' }),
    base({ id: 'd2', nombre: 'Velocímetro', resumen: 'Tu velocidad con GPS', categoria: 'Herramientas', version: '2.1.0',
      logo_url: logo('#f59e0b', '#b45309', F.velo), capturas: caps('#78350f', '#1c1917', 'Velocímetro'),
      descargas: 842, destacada: true, creado: hace(40), actualizado: hace(6), url_64: '' }),
    base({ id: 'd3', nombre: 'Mis Notas', resumen: 'Apunta todo sin internet', categoria: 'Productividad', version: '1.2.0',
      logo_url: logo('#22d3ee', '#0284c7', F.nota), capturas: caps('#0c4a6e', '#082f49', 'Mis Notas'),
      descargas: 530, destacada: true, creado: hace(60), actualizado: hace(15), url_32: '' }),
    base({ id: 'd4', nombre: 'Radio Libre', resumen: 'Escucha emisoras y música', categoria: 'Música', version: '3.0.1',
      logo_url: logo('#fb7185', '#e11d48', F.musica), descargas: 410, destacada: true, creado: hace(3), actualizado: hace(3) }),
    base({ id: 'd5', nombre: 'Foto Fácil', resumen: 'Edita tus fotos en segundos', categoria: 'Multimedia', version: '1.0.4',
      logo_url: logo('#34d399', '#059669', F.camara), descargas: 275, destacada: true, creado: hace(90), actualizado: hace(30) }),
    base({ id: 'd6', nombre: 'Lector', resumen: 'Libros y PDF sin conexión', categoria: 'Educación', version: '0.9.0',
      logo_url: logo('#60a5fa', '#4f46e5', F.libro), descargas: 198, creado: hace(5), actualizado: hace(2) }),
    base({ id: 'd7', nombre: 'Charla', resumen: 'Chatea con tus amigos', categoria: 'Redes Sociales', version: '1.1.0',
      logo_url: logo('#2dd4bf', '#0f766e', F.chat), descargas: 950, creado: hace(120), actualizado: hace(9) }),
    base({ id: 'd8', nombre: 'Linterna', resumen: 'Luz con un solo toque', categoria: 'Herramientas', version: '1.0.0',
      logo_url: logo('#facc15', '#ca8a04', F.linterna), descargas: 66, creado: hace(1), actualizado: hace(1) }),
    base({ id: 'd9', nombre: 'Mis Cuentas', resumen: 'Controla tus gastos', categoria: 'Productividad', version: '2.0.0',
      logo_url: logo('#4ade80', '#15803d', F.dinero), descargas: 133, creado: hace(200), actualizado: hace(50) }),
    base({ id: 'd10', nombre: 'Aprende+', resumen: 'Repasa para tus exámenes', categoria: 'Educación', version: '1.3.0',
      logo_url: logo('#a78bfa', '#6d28d9', F.escuela), descargas: 0, creado: hace(10), actualizado: hace(10), url_32: '', url_64: '' }),
    base({ id: 'd11', nombre: 'App en pruebas', resumen: 'Solo la ve el administrador', categoria: 'Apps', version: '0.1.0',
      logo_url: logo('#64748b', '#1e293b', F.nota), descargas: 0, publicada: false, creado: hace(2), actualizado: hace(2) }),
  ];
})();
