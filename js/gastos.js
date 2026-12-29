// Gastos: leer montos escritos a la argentina, totales por mes y por categoría.
import * as db from './db.js';
import { estado } from './estado.js';
import { hoy } from './fechas.js';

const CATEGORIAS = {
  Comida: '🛒', Transporte: '🚌', Facultad: '🎓', Salud: '🩺', Casa: '🏠',
  Deporte: '🏊‍♀️', Ropa: '👗', Salidas: '🧉', Regalos: '🎁', Otros: '✨',
};

export const emojiDeCategoria = (categoria) => CATEGORIAS[categoria] ?? '🏷️';

// Las de siempre más las que hayas inventado.
export const categorias = () => [...new Set([
  ...Object.keys(CATEGORIAS), ...[...estado.gastos.values()].map((g) => g.categoria),
])];

// Sin centavos si es redondo; si no, siempre con dos.
export const pesos = (monto) => `$ ${monto.toLocaleString('es-AR', { minimumFractionDigits: Number.isInteger(monto) ? 0 : 2, maximumFractionDigits: 2 })}`;

// "12.500", "$ 1.234,50" o "12,5". Devuelve null si no se entiende.
export function leerMonto(texto) {
  let limpio = texto.replace(/[\s$]/g, '');
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(limpio)) limpio = limpio.replaceAll('.', '');
  limpio = limpio.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(limpio)) return null;
  const monto = Number(limpio);
  return monto > 0 && monto < 1e12 ? monto : null;
}

export function guardarGasto(gasto) {
  estado.gastos.set(gasto.id, gasto);
  return db.guardar('gastos', gasto);
}

export function borrarGasto(id) {
  estado.gastos.delete(id);
  return db.borrar('gastos', id);
}

/* ---------- Meses: se escriben "2027-01" ---------- */

export const mesDe = (fecha) => fecha.slice(0, 7);

export function sumarMeses(mes, cantidad) {
  const [anio, m] = mes.split('-').map(Number);
  const total = anio * 12 + (m - 1) + cantidad;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

export const nombreDelMes = (mes, conAnio = true) =>
  new Date(Number(mes.slice(0, 4)), Number(mes.slice(5)) - 1, 1)
    .toLocaleDateString('es-AR', { month: 'long', year: conAnio ? 'numeric' : undefined });

export const gastosDelMes = (mes) => [...estado.gastos.values()]
  .filter((g) => mesDe(g.fecha) === mes)
  .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);

export const sumar = (lista) => Math.round(lista.reduce((suma, g) => suma + g.monto, 0) * 100) / 100;

// Categorías de mayor a menor, con lo que fue el mes anterior.
export function porCategoria(mes) {
  const totalPor = (lista) => {
    const totales = new Map();
    for (const g of lista) totales.set(g.categoria, (totales.get(g.categoria) ?? 0) + g.monto);
    return totales;
  };
  const antes = totalPor(gastosDelMes(sumarMeses(mes, -1)));
  return [...totalPor(gastosDelMes(mes))]
    .map(([categoria, total]) => ({ categoria, total, antes: antes.get(categoria) ?? 0 }))
    .sort((a, b) => b.total - a.total);
}

// El mes en curso se compara con el anterior hasta el mismo día, para que sea parejo.
export function comparacion(mes) {
  const anterior = sumarMeses(mes, -1);
  const enCurso = mes === mesDe(hoy());
  const dia = hoy().slice(8);
  const lista = gastosDelMes(anterior);
  return {
    anterior,
    enCurso,
    hayDatos: lista.length > 0,
    antes: sumar(enCurso ? lista.filter((g) => g.fecha.slice(8) <= dia) : lista),
    antesCompleto: sumar(lista),
  };
}
