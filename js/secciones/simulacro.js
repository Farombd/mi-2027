// Simulacro de bolillero: 2 unidades al azar y 10 minutos para explicar cada una.
import { estado, conNombre } from '../estado.js';
import { NIVELES, porRendir, sortear, marcar, marcaDeHoy, nivelDe } from '../estudio.js';
import { botonesDeNivel } from './estudio.js';
import { el, tarjeta, campo, conAviso } from '../ui.js';
import { mascota, paisaje, momentoDelDia, petalos } from '../dibujos.js';

const MINUTOS = 10;
const TOTAL = MINUTOS * 60000;

let elegida = null; // materia
let soloVistas = false;
let prueba = null; // el simulacro en curso; sigue aunque cambies de pestaña

export function prepararSimulacro(materiaId) {
  if (prueba && !prueba.terminada) return; // no pisa uno que está en marcha
  prueba = null;
  if (materiaId) elegida = materiaId;
}

/* ---------- Reloj ---------- */

// Se calcula con la hora real, así no se atrasa si se apaga la pantalla.
const queda = () => (prueba.fin ? Math.max(0, prueba.fin - Date.now()) : prueba.resto);

const comoReloj = (ms) => {
  const segundos = Math.ceil(ms / 1000);
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
};

let audio;
let pantalla;
let tictac;

function sonar() {
  if (!audio) return;
  for (const [cuando, tono] of [[0, 660], [0.35, 880]]) {
    const nota = audio.createOscillator();
    const volumen = audio.createGain();
    nota.frequency.value = tono;
    volumen.gain.setValueAtTime(0.2, audio.currentTime + cuando);
    volumen.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + cuando + 0.6);
    nota.connect(volumen).connect(audio.destination);
    nota.start(audio.currentTime + cuando);
    nota.stop(audio.currentTime + cuando + 0.6);
  }
}

function arrancar() {
  prueba.fin = Date.now() + prueba.resto;
  // El iPhone solo deja sonar si el permiso nace de un toque.
  try {
    audio ??= new AudioContext();
    audio.resume();
  } catch { audio = null; }
  // Que no se apague la pantalla mientras explicás.
  navigator.wakeLock?.request('screen').then((p) => {
    if (prueba?.fin) pantalla = p;
    else p.release();
  }).catch(() => {});
}

function frenar() {
  prueba.resto = queda();
  prueba.fin = null;
  clearInterval(tictac);
  pantalla?.release().catch(() => {});
  pantalla = null;
}

/* ---------- Pantallas ---------- */

const escena = (titulo, texto, opciones, ...tablero) => el('section', { class: 'escena' },
  paisaje(momentoDelDia()),
  el('div', { class: 'globo' }, el('h2', {}, titulo), el('p', {}, texto)),
  el('div', { class: 'brisa' }, mascota({ accesorio: 'lentes', objeto: '🎱', ...opciones })),
  tablero.length > 0 && el('div', { class: 'tablero' }, tablero));

function elegir(contenedor) {
  const opciones = porRendir().filter((m) => m.unidades.length >= 2);
  if (!opciones.length) {
    contenedor.replaceChildren(
      escena('El bolillero', 'Para sortear necesito una materia con al menos 2 unidades.', {}),
      el('button', { type: 'button', class: 'boton', onclick: () => { location.hash = 'estudio'; } }, 'Ir a mis materias'));
    return;
  }
  const materia = opciones.find((m) => m.id === elegida) ?? opciones[0];
  const vistas = materia.unidades.filter((u) => u.repasos.length);
  const selector = el('select', { onchange: ({ target }) => { elegida = target.value; dibujarSimulacro(contenedor); } },
    opciones.map((m) => el('option', { value: m.id, selected: m === materia }, m.nombre)));
  const filtro = el('input', {
    type: 'checkbox',
    checked: soloVistas && vistas.length >= 2,
    disabled: vistas.length < 2,
    onchange: ({ target }) => { soloVistas = target.checked; },
  });
  contenedor.replaceChildren(
    escena('El bolillero', 'Te tocan 2 unidades. Las que menos dominás salen más seguido.', {}),
    tarjeta('Preparar la mesa',
      campo('Materia', selector),
      el('label', { class: 'opcion' }, filtro, el('span', {}, `Solo las que ya vi (${vistas.length} de ${materia.unidades.length})`)),
      el('button', {
        type: 'button',
        class: 'boton ancho',
        onclick: () => {
          const salidas = sortear(filtro.checked ? vistas : materia.unidades);
          prueba = { materia: materia.id, unidades: salidas.map((u) => u.id), actual: 0, resto: TOTAL, fin: null };
          dibujarSimulacro(contenedor);
          window.scrollTo(0, 0);
        },
      }, 'Sacar las bolillas')),
    el('p', { class: 'suave chico centrado' }, `Tenés ${MINUTOS} minutos por unidad. Explicá en voz alta, como si el jurado estuviera enfrente.`));
}

function rendir(contenedor, materia, unidades) {
  const unidad = unidades[prueba.actual];
  const redibujar = () => dibujarSimulacro(contenedor);
  const reloj = el('strong', { class: 'reloj', role: 'timer' }, comoReloj(queda()));
  const barra = el('i', { style: `width:${(queda() / TOTAL) * 100}%` });
  const corre = Boolean(prueba.fin);
  const sinTiempo = queda() === 0;

  clearInterval(tictac);
  if (corre && !sinTiempo) {
    tictac = setInterval(() => {
      if (!prueba?.fin) { clearInterval(tictac); return; }
      reloj.textContent = comoReloj(queda());
      barra.style.width = `${(queda() / TOTAL) * 100}%`;
      if (queda() > 0) return;
      frenar();
      sonar();
      if (reloj.isConnected) redibujar();
    }, 250);
  }

  const seguir = async () => {
    if (prueba.actual + 1 < unidades.length) {
      prueba = { ...prueba, actual: prueba.actual + 1, resto: TOTAL, fin: null, explicada: false };
    } else {
      prueba.terminada = true;
      petalos();
    }
    redibujar();
    window.scrollTo(0, 0);
  };

  const texto = prueba.explicada ? 'Respirá. Ya está, lo diste todo.'
    : sinTiempo ? '¡Tiempo! Cerrá la idea y contame cómo te salió.'
      : corre ? 'Te escucho. Despacito y con tus palabras.'
        : 'Pensá un minuto por dónde empezar y arrancá cuando quieras.';

  contenedor.replaceChildren(...[
    escena(`Unidad ${prueba.actual + 1} de ${unidades.length}`, texto, {},
      el('div', { class: 'numeros' }, reloj),
      el('div', { class: 'rio' }, barra)),
    el('div', { class: `bolillas${prueba.salieron ? '' : ' salen'}` }, unidades.map((u, i) =>
      el('div', { class: `bolilla${i === prueba.actual ? ' en-juego' : ''}` },
        el('b', { 'aria-hidden': 'true' }, materia.unidades.findIndex((x) => x.id === u.id) + 1),
        el('span', {}, u.nombre)))),
    materia.practica && el('p', { class: 'mesa-hoy' }, '✏️ Esta materia tiene parte práctica: sumá un ejercicio de la unidad.'),
    prueba.explicada || sinTiempo
      ? tarjeta('¿Cómo te salió?', botonesDeNivel(marcaDeHoy(unidad), async (nivel) => {
        // Si hoy ya estaba marcada igual, no la saca: es otra vuelta con el mismo resultado.
        const promesa = marcaDeHoy(unidad) === nivel ? Promise.resolve() : marcar(materia, unidad, nivel);
        await conAviso(promesa);
        seguir();
      }))
      : el('div', { class: 'botones' },
        el('button', {
          type: 'button',
          class: `boton${corre ? ' secundario' : ''}`,
          onclick: () => { if (corre) frenar(); else arrancar(); redibujar(); },
        }, corre ? 'Pausar' : prueba.resto < TOTAL ? 'Seguir' : 'Empezar a explicar'),
        (corre || prueba.resto < TOTAL) && el('button', {
          type: 'button',
          class: `boton${corre ? '' : ' secundario'}`,
          onclick: () => { frenar(); prueba.explicada = true; redibujar(); },
        }, 'Terminé')),
    el('button', {
      type: 'button',
      class: 'boton secundario',
      onclick: () => { frenar(); prueba = null; redibujar(); },
    }, 'Salir del simulacro'),
  ].filter(Boolean));
  prueba.salieron = true; // las bolillas ruedan una sola vez
}

function cierre(contenedor, materia, unidades) {
  contenedor.replaceChildren(
    escena('¡Simulacro completo!', `Cada vuelta te deja más cerca. ${conNombre('Qué orgullo')}.`, { animo: 'feliz', accesorio: 'corona' }),
    tarjeta(materia.nombre, el('ul', { class: 'lista' }, unidades.map((u) => el('li', { class: 'fila' },
      el('span', { class: 'emoji', 'aria-hidden': 'true' }, NIVELES[nivelDe(u)]?.emoji ?? '🥚'),
      el('span', { class: 'texto' }, u.nombre, el('small', {}, NIVELES[nivelDe(u)]?.nombre ?? 'Sin marcar'))))),
    el('p', { class: 'suave chico separado' }, 'Ya quedaron reprogramadas en tus repasos.')),
    el('button', { type: 'button', class: 'boton', onclick: () => { prueba = null; dibujarSimulacro(contenedor); } }, 'Otra vuelta'));
}

export function dibujarSimulacro(contenedor) {
  const materia = prueba && estado.materias.get(prueba.materia);
  const unidades = materia ? prueba.unidades.map((id) => materia.unidades.find((u) => u.id === id)).filter(Boolean) : [];
  // Si borraste la materia o una unidad en el medio, se empieza de nuevo.
  if (!materia || unidades.length !== prueba.unidades.length) {
    if (prueba) frenar();
    prueba = null;
    elegir(contenedor);
  } else if (prueba.terminada) cierre(contenedor, materia, unidades);
  else rendir(contenedor, materia, unidades);
}
