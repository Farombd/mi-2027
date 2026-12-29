// Sección Suplementos y ayuno: casillas del día y ventana de ayuno. Sin dosis ni metas.
import * as db from '../db.js';
import { estado } from '../estado.js';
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

function ayuno(fecha, bloqueado) {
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
  return tarjeta('🕰️ Ventana de ayuno',
    el('div', { class: 'dos' }, campo('Inicio', hora('inicio')), campo('Fin', hora('fin'))),
    resultado);
}

export function dibujarSuplementos(contenedor, irAFecha) {
  const { fecha } = estado;
  const { tomados } = cuidadoDe(fecha);
  const bloqueado = fecha > hoy();
  const listos = SUPLEMENTOS.filter((s) => tomados[s.id]).length;
  const mensaje = bloqueado ? 'Este día todavía no llegó.'
    : listos === SUPLEMENTOS.length ? '¡Listo por hoy! Qué bien te cuidás.'
      : 'Tildá lo que tomaste. Si alguno no va hoy, no pasa nada.';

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
    ayuno(fecha, bloqueado),
    el('p', { class: 'nota-fija' }, 'Dosis y ayuno, según tu médica o nutricionista'));
}
