// Pestaña Semana: de lunes a domingo, con entreno, mesas, pendientes, puntaje y resumen.
import { estado, planDe, registroDe, puntajeDe, cumplido } from '../estado.js';
import { hoy, sumarDias, lunesDe, aFecha, diaDeSemana, nombreDelDia } from '../fechas.js';
import { ENTRENO_POR_DIA } from '../datos-iniciales.js';
import { mesasDe, repasosDe } from '../estudio.js';
import { pendientesDe } from '../agenda.js';
import { emojiDe, colorDe, pintar } from '../estilo-habitos.js';
import { entrenoDe, progresoDe } from '../entreno.js';
import { el, tarjeta, numero } from '../ui.js';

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

function resumen(dias) {
  // Los días anteriores a empezar a usar la app no cuentan.
  const primero = [...estado.dias.keys()].sort()[0] ?? '9999';
  const usados = dias.filter((f) => f >= primero && f <= hoy());
  const cuenta = cuentaDeHabitos(usados);
  if (!cuenta.some((c) => c.hechos)) {
    return tarjeta('Resumen de la semana', el('p', { class: 'suave' }, 'Cuando empieces a tildar, acá vas a ver qué hábitos te salen más y cuáles necesitan una ayudita.'));
  }
  const promedio = Math.round(usados.reduce((suma, f) => suma + puntajeDe(f).porcentaje, 0) / usados.length);
  const mejores = cuenta.filter((c) => c.hechos).slice(0, 3);
  const flojitos = cuenta.filter((c) => c.hechos < c.total && !mejores.includes(c)).slice(-3).reverse();
  return tarjeta('Resumen de la semana',
    el('p', {}, `Promedio: ${promedio} % en ${usados.length} ${usados.length === 1 ? 'día' : 'días'}.`),
    el('h3', {}, 'Los que mejor te salieron 🌸'), listaDeHabitos(mejores),
    flojitos.length > 0 && [el('h3', {}, 'Para darles una ayudita 🌱'), listaDeHabitos(flojitos)]);
}

export function dibujarSemana(contenedor, irAFecha) {
  const lunes = lunesDe(estado.fecha);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const abrirDia = (fecha) => {
    estado.fecha = fecha;
    location.hash = 'hoy';
  };
  contenedor.replaceChildren(
    el('div', { class: 'dias-semana' }, dias.map((fecha) => tarjetaDia(fecha, abrirDia))),
    resumen(dias));
}
