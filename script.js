/* BE-TO · lógica de navegación del prototipo */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* Escala el lienzo 440×956 a la ventana */
function fit() {
  const margin = window.innerWidth > 500 ? 24 : 0;
  const scale = Math.min((innerWidth - margin) / 440, (innerHeight - margin) / 956);
  $('#phone').style.setProperty('--scale', scale);
}
addEventListener('resize', fit);
fit();

/* ---------- Pantallas (con historial: funciona el botón Atrás) ---------- */
const SCREENS = ['home', 'metas', 'excelente', 'perfil', 'logros', 'metricas', 'timer'];

function render() {
  const [name, task, min] = location.hash.slice(1).split('/');
  const id = SCREENS.includes(name) ? name : 'home';
  closeSheet();
  stopTimer();
  if (id === 'timer') setupTimer(task, Number(min));
  $$('.screen').forEach(s => (s.hidden = s.id !== id));
}

function go(hash) {
  if (location.hash.slice(1) === hash) return closeSheet();
  const depth = (history.state?.depth || 0) + 1;
  history.pushState({ depth }, '', '#' + hash);
  render();
}

function back() {
  if (history.state?.depth) history.back();
  else go('home');
}
addEventListener('popstate', render);

/* ---------- Ventanas inferiores ---------- */
function openSheet(name) {
  closeSheet();
  $('#backdrop').hidden = false;
  const sheet = $('#sheet-' + name);
  sheet.hidden = false;
  $('button, input', sheet)?.focus({ preventScroll: true });
}
function closeSheet() {
  $('#backdrop').hidden = true;
  $$('.sheet').forEach(s => (s.hidden = true));
}

/* ---------- Temporizador ---------- */
const TASKS = {
  libro:     { name: 'Leer', msg: 'Termina el capítulo de hoy', img: 'mascota-leer', box: [-13, 283, 489], shadow: 115, min: 30 },
  ejercicio: { name: 'Ejercitarse', msg: 'Termina la rutina', img: 'mascota-ejercicio', box: [-29, 300, 498], shadow: 101, min: 40 },
  pintar:    { name: 'Pintar un cuadro', msg: 'Empieza tu obra de arte', img: 'mascota-pintar', box: [11, 337, 437], shadow: 47, min: 90 },
};
let total = 0, left = 0, endsAt = 0, tick = null;

function setupTimer(key, min) {
  const t = TASKS[key] || TASKS.libro;
  total = left = (min > 0 ? min : t.min) * 60;
  $('#t-name').textContent = t.name;
  $('#t-msg').textContent = t.msg;
  const art = $('#t-art');
  const [x, y, size] = t.box;
  art.src = `assets/${t.img}.png`;
  art.alt = t.name;
  Object.assign(art.style, { left: x + 'px', top: y + 'px', width: size + 'px', height: size + 'px' });
  $('#t-shadow').style.left = t.shadow + 'px';
  $('#menu').hidden = true;
  paint();
}

function paint() {
  const untouched = !tick && left === total;
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');
  $('#t-num').textContent = untouched ? total / 60 : `${mm}:${ss}`;
  $('#t-unit').hidden = !untouched;
  $('#btn-play').classList.toggle('playing', !!tick);
  $('#btn-play').setAttribute('aria-label', tick ? 'Pausar' : 'Iniciar');
}

function stopTimer() {
  clearInterval(tick);
  tick = null;
}

function play() {
  if (tick) { stopTimer(); return paint(); }
  endsAt = Date.now() + left * 1000;
  tick = setInterval(() => {
    left = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    if (left === 0) return go('excelente');
    paint();
  }, 250);
  paint();
}

$('#btn-play').onclick = play;
$('#btn-stop').onclick = () => { stopTimer(); left = total; paint(); };
$('#btn-restart').onclick = () => { stopTimer(); left = total; play(); };
$('#btn-menu').onclick = () => ($('#menu').hidden = !$('#menu').hidden);
$('#btn-finish').onclick = () => go('excelente');

/* ---------- Clics ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-go],[data-sheet],[data-back],[data-timer],[data-custom],[aria-pressed],[data-place],#backdrop');
  if (!el) return;
  const d = el.dataset;
  if (el.id === 'backdrop') closeSheet();
  else if (d.go) go(d.go);
  else if (d.sheet) openSheet(d.sheet);
  else if ('back' in d) back();
  else if (d.timer) go(`timer/${d.timer}/${d.min}`);
  else if (d.custom) {
    const min = parseInt(prompt('¿Cuántos minutos quieres para tu reto?', '45'), 10);
    if (min > 0 && min <= 600) go(`timer/${d.custom}/${min}`);
  }
  else if (d.place) selectPlace(el);
  else el.setAttribute('aria-pressed', el.getAttribute('aria-pressed') !== 'true');
});
addEventListener('keydown', e => e.key === 'Escape' && closeSheet());

/* ---------- Mapa ---------- */
function selectPlace(pin) {
  $$('.pin').forEach(p => p.classList.toggle('sel', p === pin));
  $('#place').textContent = pin.dataset.place;
}
$('#search').addEventListener('input', e => {
  const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const q = plain(e.target.value.trim());
  $$('.pin').forEach(p => p.classList.toggle('dim', q !== '' && !plain(p.dataset.place).includes(q)));
});

render();
