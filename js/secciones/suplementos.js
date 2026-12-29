// Sección Suplementos y ayuno: casillas del día y ventana de ayuno. Sin dosis ni metas.
import * as db from '../db.js';
import { estado, guardarConfig } from '../estado.js';
import { PLANES, OBJETIVOS, ventanaElegida, comoVas, buscarAlimento, corta } from '../ayuno.js';
import { hoy } from '../fechas.js';
import { el, tarjeta, campo, conAviso } from '../ui.js';
import { mascota, paisaje, momentoDelDia, casilla } from '../dibujos.js';
import { pintar } from '../estilo-habitos.js';

const SUPLEMENTOS = [
  { id: 'creatina', nombre: 'Creatina', emoji: '🥄', color: 'celeste' },
  { id: 'colageno', nombre: 'Colágeno', emoji: '✨', color: 'orquidea' },
  { id: 'magnesio', nombre: 'Citrato de magnesio', emoji: '🌙', color: 'violeta' },
];

const cuidadoDe = (fecha) => estado.cuidados.get(fecha) ?? { fecha, tomados: {}, inicio: '', fin: '' };

function guardar(cuidado) {
  estado.cuidados.set(cuidado.fecha, cuidado);
  return db.guardar('cuidados', cuidado);
}

const enMinutos = (hora) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));

// Si empezó más tarde de lo que terminó, es que arrancó la noche anterior.
export function duracionAyuno({ inicio, fin }) {
  if (!inicio || !fin) return null;
  return (enMinutos(fin) - enMinutos(inicio) + 1440) % 1440;
}

function textoAyuno(cuidado) {
  const minutos = duracionAyuno(cuidado);
  if (minutos === null) return cuidado.inicio || cuidado.fin ? 'Completá las dos horas y te digo cuánto fue.' : 'Si no hiciste, dejalo vacío.';
  const resto = minutos % 60;
  return `Fueron ${Math.floor(minutos / 60)} horas${resto ? ` y ${resto} minutos` : ''}${cuidado.inicio > cuidado.fin ? ', desde la noche anterior' : ''}.`;
}

function ayuno(fecha, bloqueado, redibujar) {
  const resultado = el('p', { class: 'vista-previa', 'aria-live': 'polite' }, textoAyuno(cuidadoDe(fecha)));
  const hora = (cual) => el('input', {
    type: 'time',
    value: cuidadoDe(fecha)[cual],
    disabled: bloqueado,
    oninput: ({ target }) => {
      const cuidado = { ...cuidadoDe(fecha), [cual]: target.value };
      conAviso(guardar(cuidado));
      resultado.textContent = textoAyuno(cuidado);
    },
  });
  const elegida = ventanaElegida();
  return tarjeta('📝 El ayuno que hice',
    el('div', { class: 'dos' }, campo('Inicio', hora('inicio')), campo('Fin', hora('fin'))),
    elegida && !bloqueado && el('button', {
      type: 'button',
      class: 'boton secundario',
      onclick: () => {
        conAviso(guardar({ ...cuidadoDe(fecha), inicio: elegida.hasta, fin: elegida.desde }), 'Anotado 💜');
        redibujar();
      },
    }, `Hice el ${elegida.plan.id}`),
    resultado);
}

// El horario elegido y cómo vas ahora.
function plan(redibujar) {
  const elegida = ventanaElegida();
  const elegir = (id, desde) => {
    estado.ajustes.ayuno = id ? { plan: id, desde } : null;
    conAviso(guardarConfig('ajustes'));
    redibujar();
  };
  const vas = elegida && comoVas(elegida);
  return tarjeta('🕰️ Mi horario de ayuno',
    el('div', { class: 'elegir', role: 'group', 'aria-label': 'Horario de ayuno' },
      [...PLANES, null].map((p) => el('button', {
        type: 'button',
        'data-foco': `plan-${p?.id ?? 'no'}`,
        'aria-pressed': String((elegida?.plan.id ?? null) === (p?.id ?? null)),
        onclick: () => elegir(p?.id, p?.desde),
      }, p?.id ?? 'No hago'))),
    elegida
      ? [
        el('p', { class: 'suave' }, `${elegida.plan.ayuna} horas de ayuno y ${elegida.plan.come} para comer. ${elegida.plan.para}`),
        campo('Mi primera comida es a las', el('input', {
          type: 'time',
          value: elegida.desde,
          onchange: ({ target }) => { if (target.value) elegir(elegida.plan.id, target.value); },
        })),
        el('div', { class: 'ayuno-ahora', style: pintar(vas.comiendo ? 'celeste' : 'violeta') },
          el('b', {}, `${vas.comiendo ? '🍽️' : '🌙'} ${vas.titulo}`),
          el('span', { class: 'medidor' }, el('i', { style: `width:${vas.avance}%` })),
          el('small', {}, `Faltan ${vas.falta}. Comés de ${corta(elegida.desde)} a ${corta(elegida.hasta)}.`)),
      ]
      : el('p', { class: 'suave' }, 'El primer número son las horas de ayuno y el segundo, las horas para comer.'));
}

const RESPUESTA = { si: ['✅', 'No lo corta'], depende: ['🤏', 'Depende'], no: ['🍽️', 'Lo corta'] };

function buscador() {
  const resultados = el('ul', { class: 'corta-ayuno', 'aria-live': 'polite' });
  const mostrar = (texto) => {
    const lista = buscarAlimento(texto);
    const ver = texto.trim() ? lista : lista.filter((a) => a.v === 'si');
    resultados.replaceChildren(...(ver.length
      ? ver.map((a) => el('li', {}, el('span', { 'aria-hidden': 'true' }, RESPUESTA[a.v][0]),
        el('span', {}, el('b', {}, a.nombre), el('small', {}, `${RESPUESTA[a.v][1]}. ${a.nota}`))))
      : [el('li', {}, el('span', { 'aria-hidden': 'true' }, '🤔'), el('span', {}, 'No lo tengo en la lista. Regla fácil: si tiene calorías, lo corta.'))]));
  };
  mostrar('');
  return tarjeta('☕ ¿Qué puedo tomar o comer?',
    campo('Buscá algo', el('input', { type: 'search', autocomplete: 'off', placeholder: 'mate, colágeno, leche…', oninput: ({ target }) => mostrar(target.value) })),
    resultados);
}

const segunObjetivo = () => tarjeta('🌱 Según lo que busques',
  OBJETIVOS.map((o) => el('details', {}, el('summary', {}, `${o.titulo} (${o.plan})`), el('p', {}, o.texto))));

const cuidados = () => tarjeta('💜 Para cuidarte',
  el('ul', { class: 'consejos' }, [
    'Cortalo sin culpa si te mareás, temblás o te sentís mal. Comer es lo primero.',
    'Tomá agua durante el ayuno y no te saltees comidas para compensar.',
    'No lo hagas sin hablarlo antes con tu médica si estás embarazada o amamantando, tenés diabetes, tomás medicación o tuviste un trastorno alimentario.',
  ].map((c) => el('li', {}, c))));

export function dibujarSuplementos(contenedor, irAFecha) {
  const { fecha } = estado;
  const { tomados } = cuidadoDe(fecha);
  const bloqueado = fecha > hoy();
  const listos = SUPLEMENTOS.filter((s) => tomados[s.id]).length;
  const mensaje = bloqueado ? 'Este día todavía no llegó.'
    : listos === SUPLEMENTOS.length ? '¡Listo por hoy! Qué bien te cuidás.'
      : 'Tildá lo que tomaste. Si alguno no va hoy, no pasa nada.';

  const redibujar = () => {
    const foco = document.activeElement?.dataset.foco;
    dibujarSuplementos(contenedor, irAFecha);
    if (foco) contenedor.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
  };

  const tildar = (id) => {
    const cuidado = cuidadoDe(fecha);
    const promesa = guardar({ ...cuidado, tomados: { ...cuidado.tomados, [id]: !cuidado.tomados[id] } });
    dibujarSuplementos(contenedor, irAFecha);
    const boton = contenedor.querySelector(`[data-foco="${id}"]`);
    boton.focus({ preventScroll: true });
    boton.closest('li').classList.add('recien');
    conAviso(promesa);
  };

  contenedor.replaceChildren(
    el('section', { class: 'escena' },
      paisaje(fecha === hoy() ? momentoDelDia() : 'dia'),
      el('div', { class: 'globo' }, el('p', {}, mensaje)),
      el('div', { class: 'brisa' }, mascota({ animo: listos ? 'feliz' : 'tranqui', objeto: '🫙' }))),
    tarjeta('Suplementos', el('ul', { class: 'lista' }, SUPLEMENTOS.map(({ id, nombre, emoji, color }) =>
      el('li', { style: pintar(color) }, el('button', {
        type: 'button',
        class: `fila${tomados[id] ? ' hecho' : ''}`,
        role: 'checkbox',
        'aria-checked': String(Boolean(tomados[id])),
        disabled: bloqueado,
        'data-foco': id,
        onclick: () => tildar(id),
      },
      el('span', { class: 'emoji', 'aria-hidden': 'true' }, emoji),
      el('span', { class: 'texto' }, nombre),
      casilla()))))),
    plan(redibujar),
    buscador(),
    segunObjetivo(),
    ayuno(fecha, bloqueado, redibujar),
    cuidados(),
    el('p', { class: 'nota-fija' }, 'Dosis y ayuno, según tu médica o nutricionista'));
}
