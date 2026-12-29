// Emojis y colores de cada paso y hábito.
import { el } from './ui.js';

export const COLORES = ['violeta', 'celeste', 'orquidea', 'azul', 'flor', 'lavanda'];

const EMOJI_INICIAL = {
  levantarme: '⏰', salir: '🎒', natacion: '🏊‍♀️', trabajo: '💼', gym: '💪', estudio: '📚', cama: '🌙',
  repaso: '📖', plan: '📝', agua: '💧', sueno: '😴', lectura: '📕', ingles: '💬', 'skincare-manana': '🌞',
  'skincare-noche': '🧴', respiracion: '🍃', 'comidas-caseras': '🍲', 'sin-pantallas': '📵', compu: '💻',
};

const COLOR_INICIAL = { agua: 'celeste' };

const SUGERIDOS = ['⏰', '🏊‍♀️', '💪', '📚', '💧', '😴', '💬', '🧴', '🍃', '🍲', '💻', '🌙',
  '🌞', '📝', '🧉', '🚶‍♀️', '🧘‍♀️', '🎨', '🎵', '🌱', '🧹', '💜', '🐶', '✨'];

export const emojiDe = (cosa) => cosa.emoji || EMOJI_INICIAL[cosa.id] || '✨';

// Si no elegiste un color, se turnan según el lugar en la lista.
export const colorDe = (cosa, lugar) =>
  (COLORES.includes(cosa.color) ? cosa.color : COLOR_INICIAL[cosa.id] ?? COLORES[lugar % COLORES.length]);

export const pintar = (color) => `--c:var(--${color})`;

function elegir(clase, etiqueta, opciones, actual, dibujar) {
  let elegido = actual;
  const nodo = el('div', { class: clase, role: 'group', 'aria-label': etiqueta }, opciones.map((opcion) =>
    el('button', {
      type: 'button',
      'aria-pressed': String(opcion === actual),
      onclick: (evento) => {
        elegido = opcion;
        for (const b of nodo.children) b.setAttribute('aria-pressed', String(b === evento.currentTarget));
      },
      ...dibujar(opcion).atributos,
    }, dibujar(opcion).texto)));
  return { nodo, valor: () => elegido };
}

export const elegirEmoji = (actual) =>
  elegir('emojis', 'Dibujito', SUGERIDOS.includes(actual) ? SUGERIDOS : [actual, ...SUGERIDOS], actual,
    (e) => ({ atributos: {}, texto: e }));

export const elegirColor = (actual) =>
  elegir('colores', 'Color', COLORES, actual, (c) => ({ atributos: { style: pintar(c), 'aria-label': c }, texto: '' }));
