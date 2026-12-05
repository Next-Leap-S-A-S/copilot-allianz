/* Videos de consulta: búsqueda, reproductor y enlaces directos.
   Datos en VIDEOS (videos_datos.js) y direcciones en VIDEO_FUENTES (videos_config.json). */

/* Búsqueda */
const VACIAS = new Set(('de la el los las un una unos unas y o u en con por para a al del que como donde cuando cual cuales quien quienes ' +
  'se me mi mis su sus le les lo es son esta este esto estos estas ese esa eso puedo puede pueden podemos hago hace hacer hacen ' +
  'uso usar usa utilizo utilizar si no ya tengo tiene quiero necesito sirve dentro desde sobre mas algo yo e he ha hay ser estar video videos').split(' '));
const FINALES = ['aciones', 'acion', 'ando', 'iendo', 'ados', 'adas', 'idos', 'idas', 'ado', 'ada', 'ido', 'ida', 'ar', 'er', 'ir', 'es', 'os', 'as', 's', 'o', 'a', 'e'];
const SINONIMOS = ['celular movil telefono iphone', 'acta actas minuta', 'correo email mail', 'adjuntar agregar subir cargar anadir', 'habilidad aptitud skill',
  'memoria recuerdos', 'resumen resumir resumo', 'configuracion ajustes', 'agenda calendario', 'compromisos pendientes', 'dictar voz', 'foto imagen',
  'prompt prompting', 'comprobar verificar validar revisar', 'invitacion invitar', 'compartir enviar'];

function plano(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function raiz(w) {
  for (const f of FINALES) if (w.length - f.length >= 3 && w.endsWith(f)) return w.slice(0, -f.length);
  return w;
}
function terminos(s) {
  const t = plano(s).replace(/@/g, ' arroba ').replace(/(^|\s)\/(?=\s|$)/g, ' barra inclinada ').split(/[^a-z0-9]+/);
  return Array.from(new Set(t.filter(w => w && !VACIAS.has(w)).map(raiz)));
}
const GRUPOS = SINONIMOS.map(g => g.split(' ').map(raiz));

let INDICE = null;
function indice() {
  if (INDICE) return INDICE;
  const docs = [];
  VIDEOS.forEach(v => v.capitulos.forEach(c => {
    const d = {
      v: v, c: c,
      peso: /^(introducci|cierre)/.test(plano(c.titulo)) ? 0.6 : 1,
      campos: [[3, terminos(c.titulo)], [3, terminos(c.preguntas.join(' '))], [3, terminos(c.claves.join(' '))], [0.8, terminos(v.titulo)]],
      preguntas: c.preguntas.map(q => [q, terminos(q)])
    };
    d.todos = new Set([].concat.apply([], d.campos.map(x => x[1])));
    docs.push(d);
  }));
  INDICE = docs;
  return docs;
}
/* 1 si es la misma raíz, 0.75 si es un sinónimo, 0.6 si una empieza como la otra. */
function parecido(q, lista) {
  if (lista.indexOf(q) >= 0) return 1;
  if (GRUPOS.some(g => g.indexOf(q) >= 0 && g.some(s => lista.indexOf(s) >= 0))) return 0.75;
  if (q.length >= 4 && lista.some(w => w.length >= 4 && (w.startsWith(q) || (q.startsWith(w) && q.length - w.length <= 3)))) return 0.6;
  return 0;
}
function buscar(consulta, max) {
  const qs = terminos(consulta);
  if (!qs.length) return [];
  const docs = indice();
  const idf = qs.map(q => {
    const n = docs.filter(d => parecido(q, Array.from(d.todos)) >= 0.75).length;
    return Math.log(1 + docs.length / (1 + n));
  });
  const total = idf.reduce((a, b) => a + b, 0);
  const res = [];
  docs.forEach(d => {
    let puntos = 0, cubierto = 0;
    qs.forEach((q, i) => {
      let mejor = 0, otros = 0;
      d.campos.forEach(f => { const p = parecido(q, f[1]) * f[0]; if (p > mejor) { otros += mejor; mejor = p; } else otros += p; });
      if (mejor) { puntos += idf[i] * (mejor + otros * 0.2); cubierto += idf[i] * (d.campos.slice(0, 3).some(f => parecido(q, f[1])) ? 1 : 0.4); }
    });
    if (cubierto / total < 0.5) return;
    let extra = 0, pregunta = d.c.preguntas[0] || '';
    d.preguntas.forEach(par => {
      if (!par[1].length) return;
      let comun = 0; qs.forEach((q, i) => { comun += parecido(q, par[1]) * idf[i]; });
      const propio = par[1].filter(w => parecido(w, qs)).length / par[1].length;
      const valor = comun * propio * 2.5;
      if (valor > extra) { extra = valor; pregunta = par[0]; }
    });
    res.push({ v: d.v, c: d.c, pregunta: pregunta, puntos: (puntos + extra) * d.peso * Math.pow(cubierto / total, 2) });
  });
  res.sort((a, b) => b.puntos - a.puntos || a.v.n - b.v.n || a.c.inicio - b.c.inicio);
  return res.filter(r => r.puntos >= res[0].puntos * 0.4).slice(0, max || 5);
}

/* Enlaces directos: #videos, #videos&q=texto, #video=3&t=137, #video=3&cap=v3-c6 */
function leerEnlace(hash) {
  const h = String(hash).replace(/^#/, '');
  if (!/^(videos($|&)|video=)/.test(h)) return null;
  const p = new URLSearchParams(h);
  const v = VIDEOS.find(x => String(x.n) === p.get('video'));
  const r = { q: p.get('q') || '', v: v || null, t: null, falta: p.has('video') && !v };
  if (v) {
    const cap = v.capitulos.find(c => c.id === p.get('cap'));
    const t = parseInt(p.get('t'), 10);
    if (cap) r.t = cap.inicio;
    else if (t >= 0) r.t = Math.min(t, Math.max(v.duracion - 1, 0));
  }
  return r;
}
function minuto(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function capituloEn(v, t) { let r = v.capitulos[0]; v.capitulos.forEach(c => { if (c.inicio <= t) r = c; }); return r; }
function fuente(v) { return String(VIDEO_FUENTES[v.n] || '').trim(); }
/* Los subtítulos viven junto al video, con el mismo nombre y extensión .vtt. */
function subtitulosDe(url) { return /\.(mp4|m4v|mov|webm)(?=$|[?#])/i.test(url) ? url.replace(/\.(mp4|m4v|mov|webm)(?=$|[?#])/i, '.vtt') : ''; }
function enlaceDe(v, c) { return location.href.split('#')[0] + '#video=' + v.n + '&cap=' + c.id; }

/* Vista */
const vid = { n: null, t: 0, q: '', locales: {} };
const esPrueba = () => location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
function videoActual() { return VIDEOS.find(v => v.n === vid.n) || VIDEOS[0]; }
function fijarEnlace(h) { history.replaceState(null, '', location.pathname + location.search + h); }

function irVideos(r) {
  if (st.user) pintarUsuario();
  const estaba = !$('#videos').hidden;
  if (!estaba) vista('videos');
  $('#volver3').innerHTML = st.user ? '&larr; Las 4 sesiones' : '&larr; Entrar a la formación';
  vid.q = r.q; $('#vq').value = r.q;
  pintarResultados();
  const v = r.v || videoActual();
  abrirVideo(v.n, r.t == null ? 0 : r.t, false);
  if (r.falta) toast('Ese video todavía no está en la biblioteca');
  if (r.v) $('#vplayer').scrollIntoView();
}

function pintarLista() {
  const box = $('#vlista'); box.innerHTML = '';
  VIDEOS.forEach(v => {
    const b = el('button', 'vcard', '<span class="tid">VIDEO ' + v.n + (fuente(v) ? '' : ' · PENDIENTE') + '</span><b>' + esc(v.titulo) + '</b><span class="tid">' + minuto(v.duracion) + ' · ' + v.capitulos.length + ' capítulos</span>');
    b.type = 'button'; b.setAttribute('aria-pressed', v.n === vid.n ? 'true' : 'false');
    b.addEventListener('click', () => { abrirVideo(v.n, 0, false); fijarEnlace('#video=' + v.n); });
    box.appendChild(b);
  });
}

function pintarResultados() {
  const box = $('#vres'); box.innerHTML = '';
  if (!vid.q.trim()) return;
  const res = buscar(vid.q);
  if (!res.length) {
    box.appendChild(el('p', 'note', 'No encontramos un capítulo para esa pregunta. Prueba con la herramienta o la función, por ejemplo Planner, acta o memoria.'));
    return;
  }
  res.forEach((r, i) => {
    const b = el('button', 'vr' + (i ? '' : ' best'),
      '<span class="tm">' + minuto(r.c.inicio) + '</span><span class="tx"><span class="tid">' + (i ? '' : 'MEJOR RESPUESTA · ') + 'VIDEO ' + r.v.n + ' · ' + esc(r.v.titulo) + '</span><b>' + esc(r.c.titulo) + '</b><span>' + esc(r.pregunta) + '</span></span>' + svg('arrow', 18));
    b.type = 'button';
    b.addEventListener('click', () => { irCapitulo(r.v, r.c); $('#vplayer').scrollIntoView(); });
    box.appendChild(b);
  });
}

function irCapitulo(v, c) {
  abrirVideo(v.n, c.inicio, true);
  fijarEnlace('#video=' + v.n + '&cap=' + c.id);
}

function abrirVideo(n, t, reproducir) {
  const cambia = n !== vid.n || !$('#vplayer').firstChild;
  vid.n = n; vid.t = t;
  const v = videoActual();
  if (cambia) { pintarLista(); pintarReproductor(); pintarCapitulos(); }
  const m = $('#vplayer video');
  if (m) {
    const saltar = () => { m.currentTime = vid.t; if (reproducir) { const p = m.play(); if (p) p.catch(() => {}); } };
    if (m.readyState >= 1) saltar(); else m.onloadedmetadata = saltar;
  }
  marcar(t);
}

function marcar(t) {
  const v = videoActual(), c = capituloEn(v, t);
  $('#vahora').textContent = 'Minuto ' + minuto(t) + ' · ' + c.titulo;
  const e = $('#vespera'); if (e) e.textContent = 'Cuando esté publicado, tu respuesta empieza en el minuto ' + minuto(t) + '.';
  document.querySelectorAll('#vcaps .cap').forEach(x => x.classList.toggle('on', x.dataset.id === c.id));
}

function pintarReproductor() {
  const v = videoActual(), box = $('#vplayer'), local = vid.locales[v.n] || {};
  const anterior = box.querySelector('video'); if (anterior) { anterior.pause(); anterior.removeAttribute('src'); anterior.load(); }
  box.innerHTML = '<div class="path"><span>VIDEO ' + v.n + '</span><span class="s">|</span><span>' + minuto(v.duracion) + '</span></div><h2>' + esc(v.titulo) + '</h2><div class="marco-v"></div><p class="ahora" id="vahora" aria-live="polite"></p>';
  const marco = box.querySelector('.marco-v');
  const url = local.video || fuente(v);
  if (url) montarVideo(marco, v, url, local.video ? local.subs : subtitulosDe(url), !local.video);
  else marco.appendChild(el('div', 'pend', svg('clock', 22) + '<b>Video pendiente de publicación</b><span id="vespera"></span><span>Mientras tanto puedes consultar los capítulos y las preguntas que responde cada uno.</span>'));
  if (esPrueba()) {
    const d = el('details', 'local', '<summary>Probar con un archivo de este computador</summary><p class="note">El archivo no se sube a ningún lado. Corte esperado: ' + esc(v.corte) + '.</p>' +
      '<label>Video <input type="file" data-k="video" accept="video/*,.mov"></label><label>Subtítulos .vtt <input type="file" data-k="subs" accept=".vtt"></label>');
    d.open = !!(local.video || local.subs);
    d.querySelectorAll('input').forEach(i => i.addEventListener('change', () => {
      const f = i.files[0]; if (!f) return;
      const k = i.dataset.k, x = vid.locales[v.n] = vid.locales[v.n] || {};
      if (x[k]) URL.revokeObjectURL(x[k]);
      x[k] = URL.createObjectURL(k === 'subs' ? new Blob([f], { type: 'text/vtt' }) : f);
      const m = $('#vplayer video'); if (m && m.currentTime) vid.t = m.currentTime;
      pintarReproductor(); abrirVideo(v.n, vid.t, false);
    }));
    box.appendChild(d);
  }
}

function montarVideo(marco, v, url, subs, remoto) {
  const externo = remoto && new URL(url, location.href).origin !== location.origin && /^https?:/.test(location.protocol);
  const crear = conSubs => {
    marco.innerHTML = '';
    const m = document.createElement('video');
    m.controls = true; m.preload = 'metadata'; m.setAttribute('playsinline', '');
    if (conSubs && externo) m.crossOrigin = 'anonymous';
    if (conSubs && subs) {
      const tr = document.createElement('track');
      tr.kind = 'subtitles'; tr.srclang = 'es'; tr.label = 'Español'; tr.src = subs; tr.default = true;
      m.appendChild(tr);
    }
    m.addEventListener('timeupdate', () => { if (m.readyState >= 1 && !m.seeking) marcar(m.currentTime); });
    m.addEventListener('error', () => {
      /* Un servidor sin permiso CORS bloquea el video entero si se piden subtítulos. */
      if (conSubs && externo) { crear(false); abrirVideo(v.n, vid.t, false); return; }
      marco.innerHTML = '<div class="pend"><b>No se pudo cargar el video</b><span>Revisa la dirección o el formato del archivo. La respuesta empieza en el minuto ' + minuto(vid.t) + '.</span></div>';
    });
    m.src = url;
    marco.appendChild(m);
  };
  crear(true);
}

function pintarCapitulos() {
  const v = videoActual(), box = $('#vcaps'); box.innerHTML = '';
  v.capitulos.forEach(c => {
    const d = el('li', 'cap');
    d.dataset.id = c.id;
    d.innerHTML = '<button type="button" class="ir"><span class="tm">' + minuto(c.inicio) + '</span><span><b>' + esc(c.titulo) + '</b>' + c.preguntas.map(q => '<span class="pq">' + esc(q) + '</span>').join('') + '</span></button>' +
      '<button type="button" class="icb" aria-label="Copiar enlace al minuto ' + minuto(c.inicio) + '" title="Copiar enlace">' + svg('copy', 16) + '</button>';
    d.querySelector('.ir').addEventListener('click', () => { irCapitulo(v, c); $('#vplayer').scrollIntoView({ block: 'nearest' }); });
    d.querySelector('.icb').addEventListener('click', () => copiar(enlaceDe(v, c)));
    box.appendChild(d);
  });
}

function salirDeVideos() {
  const m = $('#vplayer video'); if (m) m.pause();
}

function iniciarVideos() {
  const caps = VIDEOS.reduce((a, v) => a + v.capitulos.length, 0);
  $('#vtotal').textContent = VIDEOS.length + ' VIDEOS · ' + caps + ' CAPÍTULOS';
  $('#vform').addEventListener('submit', e => {
    e.preventDefault();
    vid.q = $('#vq').value;
    pintarResultados();
    fijarEnlace(vid.q.trim() ? '#videos&q=' + encodeURIComponent(vid.q.trim()) : '#videos');
  });
  $('#vq').addEventListener('input', () => { vid.q = $('#vq').value; pintarResultados(); });
  $('#vejemplos').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { $('#vq').value = b.textContent; $('#vform').requestSubmit(); }));
  $('#volver3').addEventListener('click', () => { if (st.user) irHome(); else { vista('gate'); fijarEnlace(''); } });
  window.addEventListener('hashchange', () => {
    const r = leerEnlace(location.hash);
    if (r) { irVideos(r); return; }
    if ($('#videos').hidden) return;
    if (!st.user) vista('gate');
    else if (location.hash === '#sesion-1') irSesion1();
    else if (location.hash === '#sesion-2') irSesion2();
    else irHome();
  });
}
