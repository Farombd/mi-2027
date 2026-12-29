// Guarda lo que comiste, tus alimentos de siempre y tu meta.
import * as db from './db.js';
import { estado, guardarConfig } from './estado.js';
import { calcularMeta } from './nutricion.js';

export const MOMENTOS = {
  desayuno: { nombre: 'Desayuno', emoji: '🥐' },
  almuerzo: { nombre: 'Almuerzo', emoji: '🥗' },
  merienda: { nombre: 'Merienda', emoji: '🧉' },
  cena: { nombre: 'Cena', emoji: '🍲' },
  colacion: { nombre: 'Colación', emoji: '🍎' },
};

export function momentoSugerido(hora = new Date().getHours()) {
  if (hora < 11) return 'desayuno';
  if (hora < 15) return 'almuerzo';
  return hora < 19 ? 'merienda' : 'cena';
}

export const comidasDe = (fecha) =>
  [...estado.comidas.values()].filter((c) => c.fecha === fecha).sort((a, b) => a.creado - b.creado);

export function guardarComida(comida) {
  estado.comidas.set(comida.id, comida);
  return db.guardar('comidas', comida);
}

export function borrarComida(comida) {
  estado.comidas.delete(comida.id);
  return db.borrar('comidas', comida.id);
}

// Los que usaste hace menos aparecen primero.
export const misAlimentos = () => [...estado.alimentos.values()].sort((a, b) => b.usado - a.usado);

export const alimentoConCodigo = (codigo) =>
  misAlimentos().find((a) => a.codigo && a.codigo.padStart(13, '0') === codigo.padStart(13, '0'));

export function guardarAlimento(alimento) {
  estado.alimentos.set(alimento.id, alimento);
  return db.guardar('alimentos', alimento);
}

export function borrarAlimento(alimento) {
  estado.alimentos.delete(alimento.id);
  return db.borrar('alimentos', alimento.id);
}

/* Meta del día: la que te dio tu nutricionista o, si no, la calculada. */
export function metaActual() {
  const { datos, propia } = estado.perfil;
  if (propia) return propia;
  return datos ? calcularMeta(datos).meta : null;
}

export function guardarPerfil(cambios) {
  estado.perfil = { ...estado.perfil, ...cambios };
  return guardarConfig('perfil');
}
