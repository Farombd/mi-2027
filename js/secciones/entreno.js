// Sección Entreno: los ejercicios del día, los pesos, la técnica y la natación.
import { estado, conNombre, sinNatacion } from '../estado.js';
import { hoy, diaDeSemana, diaYMes } from '../fechas.js';
import { ENTRENO_POR_DIA } from '../datos-iniciales.js';
import { EJERCICIOS, EJERCICIOS_POR_DIA, INICIO_DEL_PLAN, etapaDe, seriesDe, enlaceYouTube } from '../ejercicios.js';
import { entrenoDe, progresoDe, ultimaVez, nadoDeLaSemana, alternarEjercicio, ponerPeso, ponerNado } from '../entreno.js';
import { el, tarjeta, numero, conAviso, avisar } from '../ui.js';
import { mascota, paisaje, momentoDelDia, casilla, sello, petalos } from '../dibujos.js';
import { COLORES, pintar } from '../estilo-habitos.js';

const abiertos = new Set(); // qué explicaciones dejaste abiertas

function mensaje(fecha, { listos, completo }) {
  if (diaDeSemana(fecha) === 0) return 'Descansar también es parte del plan. ¡Disfrutalo!';
  if (completo) return `¡Entreno completo! ${conNombre('Qué fuerza')}.`;
  if (fecha > hoy()) return 'Este día todavía no llegó. Te muestro lo que toca.';
  if (listos) return '¡Vas bien! A tu ritmo, uno por uno.';
  if (fecha < INICIO_DEL_PLAN) return 'Tu plan arranca el 4 de enero. Si te querés mover antes, andá liviano.';
  return 'Entrá en calor unos minutos y arrancamos.';
}

function escena(fecha, progreso) {
  const descanso = diaDeSemana(fecha) === 0;
  const { series, repeticiones, nota } = etapaDe(fecha);
  const animo = descanso ? 'dormida' : 'feliz';
  const accesorio = descanso ? 'gorro' : progreso.completo ? 'corona' : 'vincha';
  return el('section', { class: 'escena', 'aria-label': 'Entreno del día' },
    paisaje(fecha === hoy() ? momentoDelDia() : 'dia'),
    el('div', { class: 'globo' },
      el('h2', {}, ENTRENO_POR_DIA[diaDeSemana(fecha)]),
      el('p', {}, mensaje(fecha, progreso))),
    el('div', { class: 'brisa' }, mascota({ animo, accesorio })),
    !descanso && el('div', { class: 'tablero' },
      el('div', { class: 'numeros' },
        el('strong', {}, `${progreso.listos} de ${progreso.total}`),
        el('span', {}, `${series} de ${repeticiones}${nota ? ` ${nota}` : ''}`)),
      el('div', { class: 'rio' }, el('i', { style: `width:${(progreso.listos / progreso.total) * 100}%` }))));
}

// Campo numérico que guarda mientras escribís, sin redibujar (así no se pierde ningún toque).
function campoNumero({ valor, maximo, alCambiar, ...atributos }) {
  return el('input', {
    type: 'number',
    inputmode: 'decimal',
    step: 'any',
    min: 0,
    max: maximo,
    value: valor || '',
    oninput: ({ target }) => { if (target.validity.valid) alCambiar(Number(target.value)); },
    onchange: ({ target }) => {
      if (!target.validity.valid) avisar(`Escribí un número entre 0 y ${maximo}.`);
    },
    ...atributos,
  });
}

function anotarPeso(fecha, id, bloqueado) {
  const { nombre } = EJERCICIOS[id];
  const anterior = ultimaVez(id, fecha);
  const actual = entrenoDe(fecha).pesos[id];
  const repetir = anterior && !bloqueado && el('button', {
    type: 'button',
    class: 'boton secundario',
    hidden: actual > 0,
    onclick: () => {
      control.value = anterior.peso;
      repetir.hidden = true;
      conAviso(ponerPeso(fecha, id, anterior.peso));
    },
  }, 'Repetir');
  const control = campoNumero({
    valor: actual,
    maximo: 500,
    disabled: bloqueado,
    'aria-label': `Peso en ${nombre}, en kilos`,
    alCambiar: (peso) => {
      if (repetir) repetir.hidden = peso > 0;
      conAviso(ponerPeso(fecha, id, peso));
    },
  });
  return el('div', { class: 'peso' },
    el('label', { class: 'con-unidad' }, control, el('span', { 'aria-hidden': 'true' }, 'kg')),
    el('small', { class: 'suave' }, anterior
      ? `Última vez: ${numero(anterior.peso)} kg, el ${diaYMes(anterior.fecha, false)}`
      : 'Primera vez: probá liviano'),
    repetir);
}

function filaEjercicio({ fecha, id, lugar, bloqueado, alTildar }) {
  const ejercicio = EJERCICIOS[id];
  const hecho = Boolean(entrenoDe(fecha).hechos[id]);
  return el('li', { class: `ejercicio${hecho ? ' hecho' : ''}`, style: pintar(COLORES[lugar % COLORES.length]) },
    el('button', {
      type: 'button',
      class: 'fila',
      role: 'checkbox',
      'aria-checked': String(hecho),
      disabled: bloqueado,
      'data-foco': id,
      onclick: () => alTildar(id),
    },
    el('span', { class: 'emoji', 'aria-hidden': 'true' }, ejercicio.emoji),
    el('span', { class: 'texto' }, ejercicio.nombre, el('small', {}, seriesDe(ejercicio, fecha))),
    casilla()),
    !ejercicio.sinPeso && anotarPeso(fecha, id, bloqueado),
    el('details', {
      open: abiertos.has(id),
      ontoggle: ({ target }) => { if (target.open) abiertos.add(id); else abiertos.delete(id); },
    },
    el('summary', {}, 'Cómo se hace'),
    el('p', {}, ejercicio.como),
    el('ul', { class: 'consejos' }, ejercicio.consejos.map((c) => el('li', {}, c))),
    el('a', { class: 'boton secundario enlace', href: enlaceYouTube(ejercicio), target: '_blank', rel: 'noopener noreferrer' }, 'Buscar en YouTube')));
}

function natacion(fecha, bloqueado) {
  const total = el('p', { class: 'suave chico' });
  const poner = (minutos) => {
    conAviso(ponerNado(fecha, minutos));
    refrescar();
  };
  const control = campoNumero({ valor: entrenoDe(fecha).nado, maximo: 300, alCambiar: poner, disabled: bloqueado, 'aria-label': 'Minutos nadados' });
  const rapidos = [20, 30, 40].map((minutos) => el('button', {
    type: 'button',
    class: 'boton secundario',
    disabled: bloqueado,
    onclick: () => { control.value = minutos; poner(minutos); },
  }, `${minutos}`));
  const refrescar = () => { total.textContent = `Esta semana: ${numero(nadoDeLaSemana(fecha))} minutos en el agua.`; };
  refrescar();
  return tarjeta('🏊‍♀️ Natación',
    el('div', { class: 'nado' }, el('label', { class: 'con-unidad' }, control, el('span', { 'aria-hidden': 'true' }, 'min')), rapidos),
    total);
}

export function dibujarEntreno(contenedor, irAFecha) {
  const { fecha } = estado;
  const progreso = progresoDe(fecha);
  const bloqueado = fecha > hoy();
  const buscar = (foco) => contenedor.querySelector(`[data-foco="${CSS.escape(foco)}"]`);

  const alTildar = (id) => {
    const promesa = alternarEjercicio(fecha, id);
    dibujarEntreno(contenedor, irAFecha);
    buscar(id)?.focus({ preventScroll: true });
    buscar(id)?.closest('li').classList.add('recien');
    if (progresoDe(fecha).completo && !progreso.completo) {
      petalos();
      avisar('¡Entreno completo! 💜');
    }
    conAviso(promesa);
  };

  const ids = EJERCICIOS_POR_DIA[diaDeSemana(fecha)];
  contenedor.replaceChildren(...[
    escena(fecha, progreso),
    ids.length > 0 && !sinNatacion(fecha) && natacion(fecha, bloqueado),
    ids.length > 0 && el('section', { class: 'tarjeta' },
      el('h2', {}, 'Ejercicios'),
      el('ul', { class: 'lista' }, ids.map((id, lugar) => filaEjercicio({ fecha, id, lugar, bloqueado, alTildar }))),
      progreso.completo && sello()),
    el('p', { class: 'suave chico centrado' }, ids.length
      ? 'Si algo te duele, frená y consultá con tu profe o un profesional.'
      : 'Mañana seguimos. Hoy, mimos y una caminata tranqui si tenés ganas.'),
  ].filter(Boolean));
}
