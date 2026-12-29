// Lo que registrás de cada entreno: ejercicios tildados, pesos y minutos de natación.
import * as db from './db.js';
import { estado, planDe, registroDe, alternarHabito } from './estado.js';
import { diaDeSemana, lunesDe, sumarDias } from './fechas.js';
import { EJERCICIOS_POR_DIA } from './ejercicios.js';

export const entrenoDe = (fecha) =>
  estado.entrenos.get(fecha) ?? { fecha, hechos: {}, pesos: {}, nado: 0 };

function guardar(registro) {
  estado.entrenos.set(registro.fecha, registro);
  return db.guardar('entrenos', registro);
}

export function progresoDe(fecha) {
  const ids = EJERCICIOS_POR_DIA[diaDeSemana(fecha)];
  const { hechos } = entrenoDe(fecha);
  const listos = ids.filter((id) => hechos[id]).length;
  return { listos, total: ids.length, completo: ids.length > 0 && listos === ids.length };
}

// El último peso anotado antes de ese día, aunque haya sido en otro entreno.
export function ultimaVez(id, fecha) {
  const anterior = [...estado.entrenos.values()]
    .filter((e) => e.fecha < fecha && e.pesos[id] > 0)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  return anterior && { fecha: anterior.fecha, peso: anterior.pesos[id] };
}

export const nadoDeLaSemana = (fecha) =>
  Array.from({ length: 7 }, (_, i) => entrenoDe(sumarDias(lunesDe(fecha), i)).nado).reduce((a, b) => a + b, 0);

// Tilda el hábito de Hoy si todavía no estaba. Nunca lo destilda.
function tildarHabito(fecha, id) {
  const habito = planDe(fecha).habitos.find((h) => h.id === id && h.tipo === 'tildar');
  return habito && !registroDe(fecha).habitos[id] ? alternarHabito(fecha, habito) : null;
}

export function alternarEjercicio(fecha, id) {
  const registro = entrenoDe(fecha);
  registro.hechos[id] = !registro.hechos[id];
  const guardado = guardar(registro);
  return Promise.all([guardado, progresoDe(fecha).completo && tildarHabito(fecha, 'gym')]);
}

export function ponerPeso(fecha, id, peso) {
  const registro = entrenoDe(fecha);
  if (peso > 0) registro.pesos[id] = peso;
  else delete registro.pesos[id];
  return guardar(registro);
}

export function ponerNado(fecha, minutos) {
  const registro = entrenoDe(fecha);
  registro.nado = minutos;
  const guardado = guardar(registro);
  return Promise.all([guardado, minutos > 0 && tildarHabito(fecha, 'natacion')]);
}
