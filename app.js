'use strict';

const $ = (id) => document.getElementById(id);
const ALMACEN = 'ruletita:v1';
const TAU = Math.PI * 2;
const ROJO = '#b3121b', NEGRO = '#15151a', VERDE = '#0a7a3a', ORO = '#e6c15a';
const EJEMPLO = ['Pizza', 'Empanadas', 'Sushi', 'Hamburguesa', 'Milanesas', 'Asado'];

const cv = $('cv');
const ctx = cv.getContext('2d');
const menosMov = matchMedia('(prefers-reduced-motion: reduce)');

let st = cargar();
let rot = -Math.PI / 2 - Math.PI / Math.max(st.ops.length, 1);
let girando = false;
let ganadora = null;
let audio = null;

function cargar() {
  try {
    const s = JSON.parse(localStorage.getItem(ALMACEN));
    if (s && Array.isArray(s.ops) && Array.isArray(s.fuera)) {
      return { ops: s.ops.map(String), fuera: s.fuera.map(String), sonido: s.sonido !== false };
    }
  } catch { /* estado corrupto o storage bloqueado: arrancamos de cero */ }
  return { ops: [...EJEMPLO], fuera: [], sonido: true };
}

function guardar() {
  try { localStorage.setItem(ALMACEN, JSON.stringify(st)); } catch { /* modo privado */ }
}

function color(i, n) {
  if (n === 1 || (n % 2 === 1 && i === n - 1)) return VERDE; // el "cero": evita dos vecinos iguales
  return i % 2 ? NEGRO : ROJO;
}

function dibujar() {
  const n = st.ops.length;
  const R = 445;
  ctx.clearRect(0, 0, 1000, 1000);
  ctx.save();
  ctx.translate(500, 500);
  ctx.rotate(rot);

  // aro dorado
  const aro = ctx.createLinearGradient(-500, -500, 500, 500);
  aro.addColorStop(0, '#fff3c4'); aro.addColorStop(.3, ORO);
  aro.addColorStop(.6, '#8a6516'); aro.addColorStop(1, ORO);
  ctx.beginPath(); ctx.arc(0, 0, 496, 0, TAU); ctx.fillStyle = aro; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, R + 6, 0, TAU); ctx.fillStyle = '#2b1a08'; ctx.fill();
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * TAU;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 473, Math.sin(a) * 473, 7, 0, TAU);
    ctx.fillStyle = '#fff8dc'; ctx.fill();
    ctx.strokeStyle = '#7a5a12'; ctx.lineWidth = 2; ctx.stroke();
  }

  if (!n) {
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fillStyle = '#0d3b20'; ctx.fill();
    ctx.restore();
    return;
  }

  const a = TAU / n;
  for (let i = 0; i < n; i++) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, i * a, (i + 1) * a); ctx.closePath();
    ctx.fillStyle = color(i, n); ctx.fill();
    ctx.strokeStyle = ORO; ctx.lineWidth = n > 40 ? 1 : 3; ctx.stroke();
  }
  // sombreado para dar volumen
  const luz = ctx.createRadialGradient(0, 0, 100, 0, 0, R);
  luz.addColorStop(0, 'rgba(0,0,0,.35)'); luz.addColorStop(.35, 'rgba(0,0,0,0)');
  luz.addColorStop(.85, 'rgba(0,0,0,0)'); luz.addColorStop(1, 'rgba(0,0,0,.4)');
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fillStyle = luz; ctx.fill();

  // textos
  const maxAncho = R - 30 - 135;
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fdf6dc';
  ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 4;
  for (let i = 0; i < n; i++) {
    let px = Math.max(13, Math.min(46, a * 300 * 0.55));
    let txt = st.ops[i];
    const fuente = () => { ctx.font = `bold ${px}px Georgia, serif`; };
    fuente();
    while (px > 14 && ctx.measureText(txt).width > maxAncho) { px -= 2; fuente(); }
    while (txt.length > 2 && ctx.measureText(txt).width > maxAncho) txt = txt.slice(0, -2).trimEnd() + '…';
    ctx.save(); ctx.rotate((i + 0.5) * a); ctx.fillText(txt, R - 30, 0); ctx.restore();
  }
  ctx.shadowBlur = 0;

  // cubo central
  ctx.beginPath(); ctx.arc(0, 0, 128, 0, TAU); ctx.fillStyle = '#2b1a08'; ctx.fill();
  ctx.strokeStyle = ORO; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
}

function fila(texto, i, n, etiqueta, simbolo, accion) {
  const li = document.createElement('li');
  const punto = document.createElement('i');
  punto.style.background = n ? color(i, n) : 'transparent';
  const sp = document.createElement('span');
  sp.textContent = texto;
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = simbolo;
  b.setAttribute('aria-label', `${etiqueta} ${texto}`); b.title = etiqueta;
  b.onclick = accion;
  li.append(punto, sp, b);
  return li;
}

function pintar() {
  const n = st.ops.length;
  const lista = $('lista');
  lista.replaceChildren(...st.ops.map((t, i) => fila(t, i, n, 'Quitar', '✕', () => {
    if (girando) return;
    st.ops.splice(i, 1); cambio();
  })));
  if (!n) {
    const li = document.createElement('li');
    li.className = 'vacio'; li.textContent = 'Todavía no hay opciones.';
    lista.append(li);
  }
  $('salieron').replaceChildren(...st.fuera.map((t, i) => fila(t, 0, 0, 'Devolver a la ruleta', '↩', () => {
    if (girando) return;
    st.fuera.splice(i, 1); st.ops.push(t); cambio();
  })));
  $('fuera').hidden = !st.fuera.length;
  $('cuenta').textContent = n ? `(${n})` : '';
  $('girar').disabled = girando || n < 2;
  $('aviso').textContent = girando ? '' : n === 0 ? 'Agregá opciones para empezar.' : n === 1 ? 'Hacen falta al menos dos opciones para girar.' : '';
  $('sonido').textContent = `Sonido: ${st.sonido ? 'sí' : 'no'}`;
  $('sonido').setAttribute('aria-pressed', String(st.sonido));
  dibujar();
}

function cambio() { guardar(); pintar(); }

function azar(n) {
  const buf = new Uint32Array(1);
  const tope = Math.floor(0x100000000 / n) * n; // sin sesgo de módulo
  do crypto.getRandomValues(buf); while (buf[0] >= tope);
  return buf[0] % n;
}

function tic() {
  if (!st.sonido) return;
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = 'triangle'; o.frequency.value = 1100;
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.05);
  } catch { /* sin audio, seguimos */ }
}

function fanfarria() {
  if (!st.sonido || !audio) return;
  [660, 880, 1320].forEach((f, k) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + k * 0.11;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.32);
  });
}

function girar() {
  const n = st.ops.length;
  if (girando || n < 2) return;
  girando = true; pintar();

  const a = TAU / n;
  const i = azar(n);
  const dentro = 0.12 + Math.random() * 0.76; // dónde cae dentro del casillero
  // el puntero está arriba (-90°): el casillero i tiene que quedar ahí
  let destino = -Math.PI / 2 - (i + dentro) * a;
  destino += Math.ceil((rot - destino) / TAU) * TAU + (menosMov.matches ? 1 : 6) * TAU;

  const desde = rot;
  const dur = menosMov.matches ? 900 : 5200 + Math.random() * 900;
  const t0 = performance.now();
  let casillero = Math.floor((rot + Math.PI / 2) / a);

  const paso = (ahora) => {
    const t = Math.min(1, Math.max(0, (ahora - t0) / dur));
    rot = desde + (destino - desde) * (1 - Math.pow(1 - t, 4));
    const c = Math.floor((rot + Math.PI / 2) / a);
    if (c !== casillero) { casillero = c; tic(); }
    dibujar();
    if (t < 1) return requestAnimationFrame(paso);
    rot %= TAU;
    girando = false;
    pintar();
    mostrar(i);
  };
  requestAnimationFrame(paso);
}

function mostrar(i) {
  ganadora = i;
  $('gano').textContent = st.ops[i];
  $('sacarGirar').hidden = st.ops.length - 1 < 2;
  fanfarria();
  $('modal').showModal();
  ($('sacarGirar').hidden ? $('sacar') : $('sacarGirar')).focus();
}

function sacar() {
  if (ganadora === null) return;
  st.fuera.push(...st.ops.splice(ganadora, 1));
  ganadora = null;
  cambio();
}

$('girar').onclick = girar;
$('sacarGirar').onclick = () => { sacar(); $('modal').close(); girar(); };
$('sacar').onclick = () => { sacar(); $('modal').close(); };
$('dejar').onclick = () => $('modal').close();
$('modal').addEventListener('close', () => { ganadora = null; });

$('alta').onsubmit = (e) => {
  e.preventDefault();
  if (girando) return;
  const t = $('nueva').value.trim().replace(/\s+/g, ' ');
  if (!t) return;
  st.ops.push(t);
  $('nueva').value = '';
  cambio();
  $('lista').scrollTop = $('lista').scrollHeight;
};

$('volver').onclick = () => {
  if (girando) return;
  st.ops.push(...st.fuera); st.fuera = []; cambio();
};
$('vaciar').onclick = () => {
  if (girando || !(st.ops.length + st.fuera.length)) return;
  if (confirm('¿Borrar todas las opciones?')) { st.ops = []; st.fuera = []; cambio(); }
};
$('sonido').onclick = () => { st.sonido = !st.sonido; cambio(); };

document.addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || $('modal').open) return;
  if (/^(INPUT|BUTTON|TEXTAREA)$/.test(document.activeElement?.tagName || '')) return;
  e.preventDefault(); girar();
});

pintar();
