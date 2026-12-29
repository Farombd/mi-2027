// Pantalla provisoria para las secciones que se arman en las próximas fases.
import { el } from '../ui.js';
import { mascota, paisaje, momentoDelDia } from '../dibujos.js';

export const proxima = (fase, descripcion, dibujo) => (contenedor) =>
  contenedor.replaceChildren(el('section', { class: 'escena proxima' },
    paisaje(momentoDelDia()),
    el('div', { class: 'globo' }, el('h2', {}, `Llega en la Fase ${fase}`), el('p', {}, descripcion)),
    el('div', { class: 'brisa' }, mascota(dibujo))));
