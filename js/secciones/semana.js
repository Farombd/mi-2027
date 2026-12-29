// Pestaña Calendario: por semana o por mes, con entreno, mesas, pendientes, puntaje y resumen.
import { estado, planDe, registroDe, puntajeDe, cumplido } from '../estado.js';
import { hoy, sumarDias, lunesDe, aFecha, diaDeSemana, nombreDelDia, diaYMes, DIAS } from '../fechas.js';
import { mesDe, sumarMeses } from '../gastos.js';
import { ENTRENO_POR_DIA } from '../datos-iniciales.js';
import { mesasDe, repasosDe } from '../estudio.js';
import { pendientesDe } from '../agenda.js';
import { emojiDe, colorDe, pintar } from '../estilo-habitos.js';
import { entrenoDe, progresoDe } from '../entreno.js';
import { el, tarjeta, numero } from '../ui.js';

let vista = 'semana'; // semana o mes
export const vistaMes = () => vista === 'mes';

// De más claro a más intenso: 0 a 4.
const nivel = (porcentaje) => Math.min(4, Math.floor(porcentaje / 20));

const renglon = (emoji, texto, clase) =>
  el('span', { class: `renglon ${clase ?? ''}` }, el('span', { 'aria-hidden': 'true' }, emoji), el('span', {}, texto));

// Con pocos repasos los nombra; con muchos, dice cuántos son.
function renglonRepasos(fecha) {
  const repasos = repasosDe(fecha);
  if (repasos.length > 2) return renglon('🧠', `Repasar ${repasos.length} unidades`);
  return repasos.map(({ materia, unidad }) => renglon('🧠', `${unidad.nombre} (${materia.nombre})`));
}

function tarjetaDia(fecha, abrirDia) {
  const { porcentaje } = puntajeDe(fecha);
  const futuro = fecha > hoy();
  return el('button', {
    type: 'button',
    class: `dia${fecha === hoy() ? ' es-hoy' : ''}`,
    onclick: () => abrirDia(fecha),
  },
  el('span', { class: 'cuando-dia' },
    el('b', {}, nombreDelDia(fecha)),
    el('span', { class: 'numero' }, aFecha(fecha).getDate())),
  el('span', { class: 'cosas' },
    mesasDe(fecha).map((m) => renglon('🎓', `Mesa: ${m}`, 'mesa')),
    renglon(diaDeSemana(fecha) === 0 ? '🌿' : '🏋️‍♀️', `${ENTRENO_POR_DIA[diaDeSemana(fecha)]}${progresoDe(fecha).completo ? ' ✓' : ''}`),
    entrenoDe(fecha).nado > 0 && renglon('🏊‍♀️', `${numero(entrenoDe(fecha).nado)} minutos`),
    renglonRepasos(fecha),
    pendientesDe(fecha).map((p) => renglon('📌', `${p.hora ? `${p.hora.replace(/^0/, '')} ` : ''}${p.texto}`, p.hecho ? 'tachado' : ''))),
  futuro
    ? el('span', { class: 'nota-dia', 'aria-hidden': 'true' }, '·')
    : el('span', { class: `nota-dia nivel-${nivel(porcentaje)}` }, `${porcentaje} %`));
}

// Cuántas veces cumpliste cada hábito. Hoy solo cuenta si ya lo hiciste.
function cuentaDeHabitos(dias) {
  const cuenta = new Map();
  for (const fecha of dias) {
    const registro = registroDe(fecha);
    planDe(fecha).habitos.forEach((habito, lugar) => {
      const hecho = cumplido(habito, registro);
      if (fecha === hoy() && !hecho) return;
      const c = cuenta.get(habito.id) ?? { habito, lugar, hechos: 0, total: 0 };
      c.total += 1;
      if (hecho) c.hechos += 1;
      cuenta.set(habito.id, c);
    });
  }
  return [...cuenta.values()].sort((a, b) => b.hechos / b.total - a.hechos / a.total || b.hechos - a.hechos);
}

const listaDeHabitos = (lista) => el('ul', { class: 'cuenta' }, lista.map(({ habito, lugar, hechos, total }) =>
  el('li', { style: pintar(colorDe(habito, lugar)) },
    el('span', { class: 'emoji', 'aria-hidden': 'true' }, emojiDe(habito)),
    el('span', { class: 'texto' }, habito.nombre,
      el('span', { class: 'medidor' }, el('i', { style: `width:${(hechos / total) * 100}%` }))),
    el('b', {}, `${hechos} de ${total}`))));

function resumen(dias, titulo) {
  // Los días anteriores a empezar a usar la app no cuentan.
  const primero = [...estado.dias.keys()].sort()[0] ?? '9999';
  const usados = dias.filter((f) => f >= primero && f <= hoy());
  const cuenta = cuentaDeHabitos(usados);
  if (!cuenta.some((c) => c.hechos)) {
    return tarjeta(titulo, el('p', { class: 'suave' }, 'Cuando empieces a tildar, acá vas a ver qué hábitos te salen más y cuáles necesitan una ayudita.'));
  }
  const promedio = Math.round(usados.reduce((suma, f) => suma + puntajeDe(f).porcentaje, 0) / usados.length);
  const mejores = cuenta.filter((c) => c.hechos).slice(0, 3);
  const flojitos = cuenta.filter((c) => c.hechos < c.total && !mejores.includes(c)).slice(-3).reverse();
  return tarjeta(titulo,
    el('p', {}, `Promedio: ${promedio} % en ${usados.length} ${usados.length === 1 ? 'día' : 'días'}.`),
    el('h3', {}, 'Los que mejor te salieron 🌸'), listaDeHabitos(mejores),
    flojitos.length > 0 && [el('h3', {}, 'Para darles una ayudita 🌱'), listaDeHabitos(flojitos)]);
}

/* ---------- Mes ---------- */

const diasDelMes = (fecha) => {
  const primero = `${mesDe(fecha)}-01`;
  const siguiente = `${sumarMeses(mesDe(fecha), 1)}-01`;
  const dias = [];
  for (let f = primero; f < siguiente; f = sumarDias(f, 1)) dias.push(f);
  return dias;
};

function celda(fecha, irAFecha) {
  const pendientes = pendientesDe(fecha).length;
  const mesas = mesasDe(fecha).length;
  const repasos = repasosDe(fecha).length;
  const { porcentaje } = puntajeDe(fecha);
  const conPuntaje = fecha <= hoy() && estado.dias.has(fecha);
  const etiqueta = [
    `${nombreDelDia(fecha)} ${diaYMes(fecha, false)}`,
    mesas && 'mesa de examen', pendientes && `${pendientes} en la agenda`, repasos && `${repasos} para repasar`,
    conPuntaje && `${porcentaje} %`,
  ].filter(Boolean).join(', ');
  return el('button', {
    type: 'button',
    class: `celda${conPuntaje ? ` nivel-${nivel(porcentaje)}` : ''}${fecha === hoy() ? ' es-hoy' : ''}`,
    'aria-label': etiqueta,
    'aria-pressed': String(fecha === estado.fecha),
    'data-foco': fecha,
    onclick: () => irAFecha(fecha),
  },
  el('b', {}, aFecha(fecha).getDate()),
  el('span', { 'aria-hidden': 'true' }, [mesas && '🎓', pendientes && '📌', repasos && '🧠'].filter(Boolean).slice(0, 2).join('')));
}

function mes(irAFecha, abrirDia) {
  const dias = diasDelMes(estado.fecha);
  const huecos = (diaDeSemana(dias[0]) + 6) % 7;
  const cosas = dias.flatMap((f) => [
    ...mesasDe(f).map((m) => ({ f, emoji: '🎓', texto: `Mesa: ${m}` })),
    ...pendientesDe(f).map((p) => ({ f, emoji: '📌', texto: p.texto, hecho: p.hecho })),
  ]);
  return [
    el('section', { class: 'tarjeta' },
      el('div', { class: 'mes' },
        DIAS.map((d) => el('small', { 'aria-hidden': 'true' }, d.corto)),
        Array.from({ length: huecos }, () => el('i')),
        dias.map((f) => celda(f, irAFecha))),
      el('p', { class: 'suave chico' }, '🎓 mesa · 📌 agenda · 🧠 repaso. El color es tu puntaje.')),
    el('div', { class: 'dias-semana' }, tarjetaDia(estado.fecha, abrirDia)),
    tarjeta('Lo importante del mes', cosas.length
      ? el('div', { class: 'cosas' }, cosas.map((c) => renglon(c.emoji, `${aFecha(c.f).getDate()}: ${c.texto}`, c.hecho ? 'tachado' : '')))
      : el('p', { class: 'suave' }, 'Todavía no hay nada anotado este mes.')),
    resumen(dias, 'Resumen del mes'),
  ];
}

export function dibujarSemana(contenedor, irAFecha) {
  const foco = document.activeElement?.dataset.foco;
  const lunes = lunesDe(estado.fecha);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const abrirDia = (fecha) => {
    estado.fecha = fecha;
    location.hash = 'hoy';
  };
  contenedor.replaceChildren(
    el('div', { class: 'elegir', role: 'group', 'aria-label': 'Ver por' }, [['semana', 'Semana'], ['mes', 'Mes']].map(([id, nombre]) =>
      el('button', {
        type: 'button',
        'aria-pressed': String(vista === id),
        'data-foco': `vista-${id}`,
        onclick: () => { vista = id; irAFecha(estado.fecha); },
      }, nombre))),
    ...(vista === 'mes' ? mes(irAFecha, abrirDia) : [
      el('div', { class: 'dias-semana' }, dias.map((fecha) => tarjetaDia(fecha, abrirDia))),
      resumen(dias, 'Resumen de la semana'),
    ]));
  if (foco) contenedor.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}
