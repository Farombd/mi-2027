// La agenda: pendientes (con fecha) y notas (sin fecha). La usan Hoy, Semana y Asistente.
import * as db from './db.js';
import { estado } from './estado.js';
import { hoy, sumarDias, nombreDelDia, diaYMes } from './fechas.js';
import { el, botonIcono, campo, ventana, avisar, conAviso } from './ui.js';
import { casilla } from './dibujos.js';
import { COLORES, pintar } from './estilo-habitos.js';

const porMomento = (a, b) => (a.fecha + (a.hora || '99')).localeCompare(b.fecha + (b.hora || '99')) || a.creado - b.creado;

export const pendientes = (filtro) =>
  [...estado.agenda.values()].filter((i) => i.fecha && filtro(i)).sort(porMomento);

export const pendientesDe = (fecha) => pendientes((i) => i.fecha === fecha);
export const atrasados = () => pendientes((i) => i.fecha < hoy() && !i.hecho);
export const notas = () => [...estado.agenda.values()].filter((i) => !i.fecha).sort((a, b) => b.creado - a.creado);

function guardar(item) {
  estado.agenda.set(item.id, item);
  return db.guardar('agenda', item);
}

function borrar(item) {
  estado.agenda.delete(item.id);
  return db.borrar('agenda', item.id);
}

const horaCorta = (hora) => hora.replace(/^0/, '');

export function cuando({ fecha, hora }) {
  if (!fecha) return 'Nota';
  const cercanos = { [hoy()]: 'Hoy', [sumarDias(hoy(), 1)]: 'Mañana', [sumarDias(hoy(), -1)]: 'Ayer' };
  const dia = cercanos[fecha] ?? `${nombreDelDia(fecha)} ${diaYMes(fecha, fecha.slice(0, 4) !== hoy().slice(0, 4))}`;
  return hora ? `${dia} a las ${horaCorta(hora)}` : dia;
}

// Ventana para crear, confirmar lo que se entendió o editar.
export function editarItem(datos, alCambiar, titulo = 'Editar') {
  const texto = el('input', { type: 'text', value: datos.texto ?? '', maxlength: 200, autocomplete: 'off' });
  const fecha = el('input', { type: 'date', value: datos.fecha ?? '' });
  const hora = el('input', { type: 'time', value: datos.hora ?? '' });
  ventana({
    titulo,
    contenido: [
      campo('Qué', texto),
      el('div', { class: 'dos' }, campo('Día', fecha), campo('Hora (opcional)', hora)),
      el('p', { class: 'suave chico' }, 'Si no ponés día, queda como nota.'),
    ],
    alGuardar: async () => {
      if (!texto.value.trim()) return 'Escribí qué querés anotar.';
      if (hora.value && !fecha.value) return 'Para poner una hora, elegí también el día.';
      const item = {
        id: datos.id ?? crypto.randomUUID(),
        texto: texto.value.trim(),
        fecha: fecha.value,
        hora: hora.value,
        hecho: datos.hecho ?? false,
        creado: datos.creado ?? Date.now(),
      };
      await conAviso(guardar(item), item.fecha ? `Anotado: ${cuando(item)} 💜` : 'Nota guardada 💜');
      alCambiar();
    },
    borrar: datos.id && {
      texto: 'Borrar',
      hacer: async () => {
        await conAviso(borrar(datos));
        alCambiar();
        avisar('Borrado');
      },
    },
  });
}

export const alternarPendiente = (item) => guardar({ ...item, hecho: !item.hecho });

// Lista para tildar. "conDia" muestra también la fecha de cada uno.
export function listaDePendientes(items, alCambiar, conDia) {
  return el('ul', { class: 'lista' }, items.map((item, i) => {
    const detalle = conDia ? cuando(item) : item.hora && horaCorta(item.hora);
    return el('li', { class: `fila${item.hecho ? ' hecho' : ''}`, style: pintar(COLORES[i % COLORES.length]) },
      el('button', {
        type: 'button',
        class: 'fila',
        role: 'checkbox',
        'aria-checked': String(item.hecho),
        'data-foco': `agenda-${item.id}`,
        onclick: () => {
          const promesa = alternarPendiente(item);
          alCambiar(`agenda-${item.id}`);
          conAviso(promesa);
        },
      },
      casilla(),
      el('span', { class: 'texto' }, detalle && el('small', { class: 'cuando' }, detalle), el('span', { class: 'tachable' }, item.texto))),
      botonIcono('editar', `Editar ${item.texto}`, () => editarItem(item, alCambiar)));
  }));
}

export function listaDeNotas(items, alCambiar) {
  return el('ul', { class: 'notas' }, items.map((item, i) =>
    el('li', {}, el('button', {
      type: 'button',
      style: pintar(COLORES[(i + 1) % COLORES.length]),
      'aria-label': `Editar nota: ${item.texto}`,
      onclick: () => editarItem(item, alCambiar, 'Editar nota'),
    }, item.texto))));
}
