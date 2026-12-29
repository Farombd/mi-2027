// Pestaña Más: el menú con el resto de las secciones, cada una con su Brisa.
import { el } from '../ui.js';
import { mascota } from '../dibujos.js';
import { pintar } from '../estilo-habitos.js';

const MENU = [
  ['entreno', 'Entreno', 'orquidea', { accesorio: 'vincha', animo: 'feliz' }],
  ['comidas', 'Comidas', 'celeste', { objeto: '🍎' }],
  ['suplementos', 'Suplementos y ayuno', 'lavanda', { objeto: '🫙' }],
  ['ropa', 'Mi ropa', 'flor', { objeto: '👗', animo: 'feliz' }],
  ['progreso', 'Progreso', 'violeta', { objeto: '📈', animo: 'feliz' }],
  ['piel', 'Piel e imagen', 'lavanda', { objeto: '🧴', animo: 'dormida' }],
  ['gastos', 'Gastos', 'azul', { objeto: '👛' }],
  ['aprender', 'Aprender IA', 'celeste', { objeto: '💡', accesorio: 'lentes' }],
  ['ajustes', 'Ajustes', 'orquidea', { objeto: '🔧' }],
];

export function dibujarMas(contenedor) {
  contenedor.replaceChildren(el('div', { class: 'menu' }, MENU.map(([ruta, nombre, color, dibujo]) =>
    el('button', { type: 'button', style: pintar(color), onclick: () => { location.hash = ruta; } },
      mascota({ ...dibujo, retrato: true }), nombre))));
}
