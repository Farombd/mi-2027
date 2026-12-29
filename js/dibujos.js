// Los dibujos de la app: Brisa (la dragona de río), los paisajes, las casillas y el sello.
// Todo es SVG hecho a mano, sin imágenes para descargar.
import { el } from './ui.js';
import { codigoMascota, flor } from './dragona.js';

function svg(codigo) {
  const caja = document.createElement('template');
  caja.innerHTML = codigo.trim();
  return caja.content.firstChild;
}

export const mascota = (opciones) => svg(codigoMascota(opciones));

/* ---------- Paisajes ---------- */

const CIELOS = {
  amanecer: { cielo: ['#a5cdec', '#d9c6ee', '#fbdbe8'], nube: '#ffffff', sombra: '#e6d3f0', cerros: ['#b9bfe8', '#a9b4e2', '#9a93cf', '#7d6fb0'] },
  dia: { cielo: ['#7fbce6', '#b5d9f2', '#e6e6fa'], nube: '#ffffff', sombra: '#d3dcf5', cerros: ['#b0bce8', '#9fb3e2', '#8a9bd3', '#7a78b8'] },
  atardecer: { cielo: ['#8765a5', '#c68adf', '#f7c6dd'], nube: '#f6dcf3', sombra: '#d9a9e0', cerros: ['#a383c4', '#8f7dc0', '#7571b0', '#5d5596'] },
  noche: { cielo: ['#231f4a', '#3f3a78', '#7a64ac'], nube: '#6a66a8', sombra: '#535092', cerros: ['#4a4585', '#403f7a', '#363567', '#2b2a55'] },
};

export function momentoDelDia(hora = new Date().getHours()) {
  if (hora < 5 || hora >= 21) return 'noche';
  if (hora < 9) return 'amanecer';
  return hora < 17 ? 'dia' : 'atardecer';
}

const nube = (x, y, escala, { nube: color, sombra }, clase) => `<g class="${clase}"><g transform="translate(${x} ${y}) scale(${escala})">
  <path d="M6 44C-8 42 -6 24 10 24C10 8 32 2 42 14C52 -4 82 0 84 20C102 14 116 42 96 44Z" fill="${color}"/>
  <path d="M6 44C0 43 -2 38 0 34C16 40 24 32 36 36C52 41 60 30 76 36C88 40 98 38 104 34C104 40 101 44 96 44Z" fill="${sombra}"/></g></g>`;

const pasto = (x, y, color) => `<path d="M${x} ${y}q-1 -9 -5 -13M${x} ${y}q0 -10 1 -16M${x} ${y}q2 -8 6 -11" stroke="${color}" stroke-width="2"/>`;

export function paisaje(hora) {
  const momento = window.tema.esOscuro() ? 'noche' : hora; // en modo nocturno, siempre luna y estrellas
  const c = CIELOS[momento];
  const [lejos, medio, cerca, frente] = c.cerros;
  const noche = momento === 'noche';
  const luces = Array.from({ length: noche ? 12 : 6 }, (_, i) =>
    `<circle class="lucecita" style="animation-delay:${(i * 0.7) % 4}s" cx="${20 + ((i * 83) % 330)}" cy="${120 + ((i * 47) % 95)}" r="2.4" fill="#ffeaa0"/>`).join('');
  const estrellas = noche ? Array.from({ length: 22 }, (_, i) =>
    `<circle cx="${(i * 67 + 14) % 360}" cy="${(i * 29 + 8) % 92}" r="${i % 4 ? 1 : 1.8}" fill="#fff8dc"/>`).join('') : '';
  const flores = ['#ffffff', '#f7a8c8', '#e3c4f2', '#f7a8c8'].map((color, i) =>
    `<circle cx="${188 + i * 45}" cy="${222 + (i % 2) * 14}" r="3.500" fill="${color}"/>`).join('');
  return svg(`<svg class="paisaje" viewBox="0 0 360 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" fill="none" stroke-linecap="round">
    <defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${c.cielo[0]}"/><stop offset=".45" stop-color="${c.cielo[1]}"/><stop offset=".72" stop-color="${c.cielo[2]}"/></linearGradient></defs>
    <rect width="360" height="260" fill="url(#cielo)"/>
    ${estrellas}
    ${noche ? '<circle cx="42" cy="38" r="17" fill="#fff3c9"/>' : `<circle cx="${momento === 'dia' ? 44 : 60}" cy="${momento === 'dia' ? 36 : 118}" r="20" fill="#fff3c9" fill-opacity=".9"/>`}
    ${nube(60, 40, 0.9, c, 'nube')}${nube(238, 82, 1.1, c, 'nube lenta')}
    <path d="M0 168L48 128L84 152L140 112L196 156L244 122L300 158L360 126V260H0Z" fill="${lejos}"/>
    <path d="M0 176Q70 138 150 170T360 158V260H0Z" fill="${medio}"/>
    <path d="M232 163C190 178 292 190 244 206C196 220 270 238 330 260H200C150 236 178 216 214 202C246 190 190 176 226 163Z" fill="${noche ? '#7d93cc' : '#c4e6f7'}"/>
    <path d="M0 200Q80 168 176 208Q212 228 206 260H0Z" fill="${cerca}"/>
    <path d="M270 260Q286 206 360 196V260Z" fill="${cerca}"/>
    <path d="M0 236Q90 212 190 242T360 240V260H0Z" fill="${frente}"/>
    ${[14, 30, 176, 196, 292, 310, 338].map((x, i) => pasto(x, 234 + (i % 3) * 5, frente)).join('')}
    ${flores}
    <path d="M360 6C330 10 306 6 282 20M330 9C322 20 312 24 304 34" stroke="#7a5a6e" stroke-width="3.500"/>
    ${flor(284, 19, 0.9)}${flor(304, 35, 0.75, 30)}${flor(316, 10, 0.8, 50)}${flor(340, 16, 1, 15)}
    ${luces}
  </svg>`);
}

/* ---------- Garabatos ---------- */

export const casilla = () => svg(`<svg class="casilla" viewBox="0 0 34 34" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M5 6Q16 3.500 29 5Q31 16 29.500 28.500Q17 30.500 5 29Q3 17 5 6Z" stroke-width="2.500"/>
  <path class="garabato" pathLength="1" d="M8 14L15 8L9 22L23 8L11 27L27 12L18 27L28 20" stroke-width="3.500"/>
</svg>`);

export const circulo = () => svg(`<svg class="circulo" viewBox="0 0 54 64" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke-linecap="round">
  <path d="M34 5C14 1 4 15 4 32C4 50 15 61 28 60C44 59 51 45 50 29C49 12 38 3 21 7"/></svg>`);

export const sello = () => svg(`<svg class="sello" viewBox="0 0 160 160" role="img" aria-label="Día perfecto">
  <defs><path id="vuelta" d="M80 80m-55 0a55 55 0 1 1 110 0a55 55 0 1 1 -110 0"/></defs>
  <circle cx="80" cy="80" r="75" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="9 5"/>
  <circle cx="80" cy="80" r="45" fill="none" stroke="currentColor" stroke-width="3"/>
  <text fill="currentColor" font-size="17" font-weight="800"><textPath href="#vuelta" textLength="338">DÍA PERFECTO ★ QUÉ ORGULLO ★</textPath></text>
  <path fill="currentColor" d="M80 52L88 71L108 73L93 86L98 106L80 95L62 106L67 86L52 73L72 71Z"/>
</svg>`);

const PETALOS = ['--flor', '--orquidea', '--flor', '--celeste', '--flor', '--lavanda'];

// Lluvia de pétalos para festejar.
export function petalos() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const lluvia = el('div', { class: 'petalos', 'aria-hidden': 'true' }, Array.from({ length: 40 }, (_, i) =>
    el('i', { style: `--c:var(${PETALOS[i % 6]});left:${Math.random() * 100}%;--giro:${Math.random() * 900 - 450}deg;animation-delay:${Math.random() * 0.8}s` })));
  document.body.append(lluvia);
  setTimeout(() => lluvia.remove(), 3800);
}
