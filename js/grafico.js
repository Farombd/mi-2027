// Gráfico de línea en SVG para una sola serie. Al tocarlo muestra el valor más cercano.
import { aFecha, diaYMes } from './fechas.js';
import { el, numero } from './ui.js';

const ANCHO = 330;
const ALTO = 190;
const MARGEN = { arriba: 22, abajo: 28, izquierda: 38, derecha: 18 };

const nodo = (nombre, atributos, texto) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', nombre);
  for (const [clave, valor] of Object.entries(atributos)) n.setAttribute(clave, valor);
  if (texto) n.textContent = texto;
  return n;
};

const corto = (fecha) => {
  const mes = aFecha(fecha).toLocaleDateString('es-AR', { month: 'long' }).slice(0, 3);
  return `${aFecha(fecha).getDate()} ${mes}`;
};

export function graficoDeLinea({ nombre, unidad, serie }) {
  const tiempos = serie.map((p) => aFecha(p.fecha).getTime());
  const valores = serie.map((p) => p.valor);
  // Un rango mínimo evita que un cambio chiquito parezca enorme.
  const centro = (Math.max(...valores) + Math.min(...valores)) / 2;
  const medio = Math.max(2.5, ((Math.max(...valores) - Math.min(...valores)) / 2) * 1.15);
  const desde = Math.floor(centro - medio);
  const hasta = Math.ceil(centro + medio);

  const x = (t) => (serie.length === 1
    ? (MARGEN.izquierda + ANCHO - MARGEN.derecha) / 2
    : MARGEN.izquierda + ((t - tiempos[0]) / (tiempos.at(-1) - tiempos[0])) * (ANCHO - MARGEN.izquierda - MARGEN.derecha));
  const y = (v) => MARGEN.arriba + ((hasta - v) / (hasta - desde)) * (ALTO - MARGEN.arriba - MARGEN.abajo);
  const puntos = serie.map((p, i) => ({ ...p, x: x(tiempos[i]), y: y(p.valor) }));

  const svg = nodo('svg', {
    viewBox: `0 0 ${ANCHO} ${ALTO}`,
    class: 'grafico',
    role: 'img',
    'aria-label': `${nombre}: ${serie.length} ${serie.length === 1 ? 'registro' : 'registros'}, el último ${numero(valores.at(-1))} ${unidad}`,
  });
  for (const valor of [desde, (desde + hasta) / 2, hasta]) {
    svg.append(
      nodo('line', { x1: MARGEN.izquierda, x2: ANCHO - MARGEN.derecha, y1: y(valor), y2: y(valor), class: 'guia' }),
      nodo('text', { x: MARGEN.izquierda - 8, y: y(valor) + 4.5, 'text-anchor': 'end' }, numero(valor)));
  }
  svg.append(nodo('text', { x: puntos[0].x, y: ALTO - 6, 'text-anchor': serie.length === 1 ? 'middle' : 'start' }, corto(serie[0].fecha)));
  if (serie.length > 1) {
    svg.append(
      nodo('text', { x: puntos.at(-1).x, y: ALTO - 6, 'text-anchor': 'end' }, corto(serie.at(-1).fecha)),
      nodo('polyline', { points: puntos.map((p) => `${p.x},${p.y}`).join(' '), class: 'linea' }));
  }
  const cruz = nodo('line', { y1: MARGEN.arriba, y2: ALTO - MARGEN.abajo, class: 'cruz' });
  svg.append(cruz, ...puntos.map((p) => nodo('circle', { cx: p.x, cy: p.y, r: serie.length > 25 ? 3 : 4.5, class: 'punto' })));
  const elegido = nodo('circle', { r: 7, class: 'punto elegido' });
  svg.append(elegido);

  const lectura = el('p', { class: 'lectura', 'aria-live': 'polite' });
  const mostrar = (punto) => {
    lectura.replaceChildren(el('b', {}, `${numero(punto.valor)} ${unidad}`), ` · ${diaYMes(punto.fecha, false)}`);
    cruz.setAttribute('x1', punto.x);
    cruz.setAttribute('x2', punto.x);
    elegido.setAttribute('cx', punto.x);
    elegido.setAttribute('cy', punto.y);
  };
  mostrar(puntos.at(-1));

  const alTocar = (evento) => {
    const caja = svg.getBoundingClientRect();
    const lugar = ((evento.clientX - caja.left) / caja.width) * ANCHO;
    mostrar(puntos.reduce((a, b) => (Math.abs(b.x - lugar) < Math.abs(a.x - lugar) ? b : a)));
  };
  svg.addEventListener('pointerdown', alTocar);
  svg.addEventListener('pointermove', alTocar);
  return el('div', {}, lectura, svg);
}
