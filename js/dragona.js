// Brisa, la dragona de río. El cuerpo se calcula siguiendo una curva:
// así las vueltas, la panza y la melena quedan parejas de la cola a la cabeza.

const TINTA = '#4b3b6b';
const BLANCO = '#fffcff';

/* ---------- Cuerpo ---------- */

// Por dónde pasa el cuerpo, de la punta de la cola al cuello.
const CAMINO = [
  [2, 200], [26, 222], [62, 222], [108, 216], [152, 206], [184, 182], [186, 150], [158, 130],
  [126, 142], [98, 166], [62, 174], [36, 154], [38, 128], [66, 110], [92, 98], [104, 78],
];
function recorrer(puntos, pasos) {
  const salida = [];
  for (let i = 0; i < puntos.length - 1; i += 1) {
    const [a, b, c, d] = [puntos[i - 1] ?? puntos[i], puntos[i], puntos[i + 1], puntos[i + 2] ?? puntos[i + 1]];
    for (let s = 0; s < pasos; s += 1) {
      const t = s / pasos;
      salida.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t +
        (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)));
    }
  }
  return salida;
}

const MELENA = [[144, 195, 234], [125, 147, 204], [135, 101, 165]]; // celeste, azul, violeta
function colorMelena(t) {
  const lugar = Math.min(t * 2, 1.999);
  const [a, b] = [MELENA[Math.floor(lugar)], MELENA[Math.floor(lugar) + 1]];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * (lugar % 1))).join()})`;
}

const n = (v) => v.toFixed(1);
const linea = (puntos) => puntos.map(([x, y]) => `${n(x)} ${n(y)}`).join('L');

function dibujarCuerpo(desde) {
  const centro = recorrer(CAMINO, 12);
  const total = centro.length - 1;
  const cortes = centro.map((p, i) => {
    const antes = centro[Math.max(0, i - 1)];
    const despues = centro[Math.min(total, i + 1)];
    const largo = Math.hypot(despues[0] - antes[0], despues[1] - antes[1]) || 1;
    const dir = [(despues[0] - antes[0]) / largo, (despues[1] - antes[1]) / largo];
    const t = i / total;
    const suave = Math.min(1, t / 0.75);
    const ancho = 1.2 + 10.5 * suave * (2 - suave) - 1.5 * Math.max(0, (t - 0.85) / 0.15);
    const en = (k) => [p[0] - dir[1] * ancho * k, p[1] + dir[0] * ancho * k];
    return { p, dir, t, ancho, en };
  });

  let dibujo = '';
  const paso = 4;
  for (let i = Math.floor(total * desde / paso) * paso; i < total; i += paso) {
    const tramo = cortes.slice(Math.max(0, i - 1), i + paso + 1);
    const fin = tramo.at(-1);
    // Mechón de melena sobre el lomo, peinado hacia la cola.
    const base = tramo[0].en(-0.7);
    const punta = fin.en(-0.7);
    const largo = 9 + fin.ancho * 1.1;
    const [dx, dy] = fin.dir;
    const pico = [base[0] + dy * largo * 0.75 - dx * largo * 1.25, base[1] - dx * largo * 0.75 - dy * largo * 1.25];
    const panza = [base[0] + dy * largo * 0.1 - dx * largo * 0.7, base[1] - dx * largo * 0.1 - dy * largo * 0.7];
    const curva = [punta[0] + dy * largo * 1.05 - dx * 2, punta[1] - dx * largo * 1.05 - dy * 2];
    dibujo += `<path d="M${linea([base])}Q${linea([panza])} ${linea([pico])}Q${linea([curva])} ${linea([punta])}Z" fill="${colorMelena(fin.t)}" stroke="${TINTA}" stroke-width="1.1"/>`;
    // Lomo blanco, sombra y panza rosada con escamas.
    const franja = (a, b) => `M${linea(tramo.map((c) => c.en(a)))}L${linea(tramo.map((c) => c.en(b)).reverse())}Z`;
    dibujo += `<path d="${franja(-1, 1)}" fill="${BLANCO}"/><path d="${franja(0.1, 1)}" fill="#e6def5"/><path d="${franja(0.32, 1)}" fill="#f4c4e4"/>`;
    const medio = tramo[Math.floor(tramo.length / 2)];
    const [e1, e2, e3] = [medio.en(0.34), [medio.en(0.7)[0] + dx * 3, medio.en(0.7)[1] + dy * 3], medio.en(1)];
    dibujo += `<path d="M${linea([e1])}Q${linea([e2])} ${linea([e3])}" stroke="#c68adf" stroke-width="1.3"/>`;
    dibujo += `<path d="M${linea(tramo.map((c) => c.en(-1)))}M${linea(tramo.map((c) => c.en(1)))}" stroke="${TINTA}" stroke-width="2"/>`;
  }
  return dibujo;
}

// Plumón de la punta de la cola.
const COLA = [[-34, 1], [-8, 1.15], [20, 1]].map(([giro, escala], i) =>
  `<path transform="translate(3 202) rotate(${giro - 28}) scale(${escala})" d="M-4 2C-14 -12 -8 -26 2 -36C4 -24 12 -14 5 2Z" fill="${['#90c3ea', '#b0bce8', '#90c3ea'][i]}" stroke="${TINTA}" stroke-width="1.8"/>`).join('');

let cuerpoEntero;
let cuello;

/* ---------- Flores ---------- */

export function flor(x, y, tamano = 1, giro = 0) {
  const petalo = '<path d="M0 0C-7 -4 -7 -12 -2 -13L0 -11L2 -13C7 -12 7 -4 0 0Z" fill="#f7a8c8" stroke="#a84f7f" stroke-width="1"/>';
  return `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${tamano})">${[0, 72, 144, 216, 288]
    .map((g) => `<g transform="rotate(${g})">${petalo}</g>`).join('')}<circle r="2.6" fill="#ffe1a8" stroke="#c2577f" stroke-width="1"/></g>`;
}

/* ---------- Cara (de perfil, mirando a la derecha) ---------- */

const SOMBRA = '<path d="M59 57C65 43 83 42 91 54" stroke="#c68adf" stroke-width="4"/>';

const OJOS = {
  tranqui: `${SOMBRA}<g class="ojo">
    <path d="M60 64C63 50 80 46 89 58C90 70 82 77 73 76C66 75 61 71 60 64Z" fill="#fff"/>
    <ellipse cx="76" cy="63" rx="8.500" ry="11.500" fill="#8765a5"/><ellipse cx="76" cy="68" rx="6" ry="5.500" fill="#c68adf"/>
    <ellipse cx="76.500" cy="62" rx="3.600" ry="5.500" fill="#33254f"/><circle cx="80" cy="57" r="3.200" fill="#fff"/><circle cx="73" cy="69" r="1.700" fill="#fff"/>
    <path d="M56 62C61 45 83 42 92 59C82 50 68 51 61 65Z" fill="${TINTA}"/>
    <path d="M61 58C56 57 52 54 50 49M65 52C61 50 59 46 58 42M58 63C53 63 49 61 46 57M66 74C71 78 79 78 84 73" stroke="${TINTA}" stroke-width="1.800"/></g>`,
  feliz: `${SOMBRA}<path d="M59 68C64 53 82 52 90 65C82 58 68 58 59 68Z" fill="${TINTA}" stroke="${TINTA}" stroke-width="1.500"/>
    <path d="M62 62C57 61 53 58 51 54M66 57C62 55 60 51 59 47M60 67C55 67 51 65 48 62" stroke="${TINTA}" stroke-width="1.800"/>`,
  dormida: `<path d="M60 61C66 71 82 72 90 62C83 76 66 76 60 61Z" fill="${TINTA}" stroke="${TINTA}" stroke-width="1.500"/>
    <path d="M62 66C58 68 54 68 51 66M66 70C63 74 60 75 56 75M72 73C71 77 69 80 66 81" stroke="${TINTA}" stroke-width="1.800"/>`,
};

const BOCAS = {
  tranqui: `<path d="M111 77C106 80 100 79 96 75" stroke="${TINTA}" stroke-width="1.800"/>`,
  feliz: `<path d="M110 78C105 79 99 78 94 74C95 83 102 87 108 83Z" fill="#d9688f" stroke="${TINTA}" stroke-width="1.800"/>`,
  dormida: `<path d="M110 78C106 79 102 79 99 77" stroke="${TINTA}" stroke-width="1.800"/>`,
};

const ACCESORIOS = {
  antiparras: `<path d="M61 63C50 60 42 62 34 68" stroke="#7d93cc" stroke-width="5"/><ellipse cx="76" cy="63" rx="17" ry="16" fill="#90c3ea" fill-opacity=".45" stroke="${TINTA}" stroke-width="2.800"/><path d="M65 57Q69 51 76 50" stroke="#fff" stroke-width="2.500"/>`,
  vincha: `<path d="M38 56C44 34 72 22 91 45L93 53C74 34 52 42 43 63Z" fill="#90c3ea" stroke="${TINTA}" stroke-width="2"/>`,
  lentes: `<path d="M60 63L42 60M92 60L97 60" stroke="${TINTA}" stroke-width="2.500"/><circle cx="76" cy="63" r="16.500" fill="#fff" fill-opacity=".22" stroke="${TINTA}" stroke-width="2.600"/>`,
  gorro: `<path d="M36 50C32 18 8 10 -14 24C18 -10 76 -4 93 46C74 32 54 34 36 50Z" fill="#d49be8" stroke="${TINTA}" stroke-width="2.200"/><path d="M37 51C54 34 76 33 92 47" stroke="#fff" stroke-width="7"/><circle cx="-15" cy="26" r="7" fill="#fff" stroke="${TINTA}" stroke-width="2"/>`,
  corona: `<path d="M50 34L44 14L57 22L66 4L74 21L88 12L85 36C74 26 60 26 50 34Z" fill="#ffdf94" stroke="${TINTA}" stroke-width="2"/><circle cx="67" cy="22" r="3" fill="#c68adf"/>`,
};

const cara = (animo, accesorio) => `
  <path d="M58 30C34 12 4 22 -8 44C-16 58 -30 60 -42 52C-34 74 -12 76 0 66C-6 84 -18 94 -36 92C-20 108 4 102 14 88C12 106 2 118 -14 122C12 132 38 116 46 92L64 58Z" fill="url(#melena)" stroke="${TINTA}" stroke-width="2"/>
  <path d="M46 34C22 28 8 40 2 54M36 50C22 56 18 68 14 78M40 66C32 80 32 94 20 108" stroke="#d6cdf5" stroke-width="1.800"/>
  <path d="M57 32C51 12 37 0 14 -4C40 -10 62 5 68 28Z" fill="#e7e4fd" stroke="${TINTA}" stroke-width="1.800"/>
  <path d="M43 7C38 -4 42 -14 51 -20C49 -9 51 0 57 10Z" fill="#e7e4fd" stroke="${TINTA}" stroke-width="1.800"/>
  <path d="M104 64C116 54 124 62 140 42" stroke="#8765a5" stroke-width="1.800"/>
  <path d="M40 88C28 68 32 42 52 34C68 28 84 34 90 47C93 54 99 59 107 63C114 66 117 71 113 76C109 82 101 84 93 86C84 89 76 95 64 97C54 98 45 96 40 88Z" fill="${BLANCO}" stroke="${TINTA}" stroke-width="2.200"/>
  <path d="M43 88C54 94 66 90 76 86C86 82 94 84 102 82C92 88 82 88 72 94C58 98 47 96 43 88Z" fill="#e6def5"/>
  <ellipse cx="85" cy="78" rx="6.500" ry="3.500" fill="#f7a8c8" fill-opacity=".75"/>
  <path d="M106 69Q109 67 111 70" stroke="${TINTA}" stroke-width="1.400"/>
  <path d="M103 73C116 80 116 94 132 98" stroke="#8765a5" stroke-width="1.800"/>
  ${OJOS[animo]}${BOCAS[animo]}
  <path d="M48 56C38 40 24 34 6 36C13 42 15 47 13 53C21 53 26 57 27 64C36 68 45 67 50 62Z" fill="#dcd6f8" stroke="${TINTA}" stroke-width="1.800"/>
  <path d="M43 56L20 42M43 59L24 54M45 62L33 62" stroke="#c68adf" stroke-width="1.800"/>
  <path d="M44 50C48 20 82 18 93 49C87 43 81 42 76 47C73 38 62 38 56 48C52 47 48 50 46 56Z" fill="url(#melena)" stroke="${TINTA}" stroke-width="1.800"/>
  ${flor(47, 45, 0.9, 10)}${flor(33, 38, 0.62, 40)}
  ${accesorio ? ACCESORIOS[accesorio] : ''}`;

// La patita que sostiene cosas. Sin objeto, sostiene una ramita de cerezo.
const patita = (objeto) => `
  ${objeto ? `<text x="134" y="130" font-size="34" text-anchor="middle" fill="#000">${objeto}</text>`
    : `<path d="M112 132C126 122 136 116 152 98M134 114L150 116" stroke="#7a5a6e" stroke-width="3"/>${flor(152, 97, 0.85)}${flor(138, 110, 0.7, 30)}${flor(151, 117, 0.6, 50)}`}
  <path d="M74 112C80 130 98 134 114 126" stroke="${TINTA}" stroke-width="10.5"/><path d="M74 111C80 130 98 134 114 126" stroke="${BLANCO}" stroke-width="6.500"/>
  <path d="M113 127L123 121M113 127L125 128M113 127L120 134" stroke="${TINTA}" stroke-width="6.500"/><path d="M113 127L122 121.500M112 127L124 128M112 127L119 133.500" stroke="${BLANCO}" stroke-width="2.800"/>`;

const DEGRADE = `<defs><linearGradient id="melena" x1="1" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#8765a5"/><stop offset=".55" stop-color="#7d93cc"/><stop offset="1" stop-color="#90c3ea"/></linearGradient>
  <radialGradient id="borde" gradientUnits="userSpaceOnUse" cx="112" cy="50" r="125"><stop offset=".72" stop-color="#fff"/><stop offset=".94" stop-color="#000"/></radialGradient>
  <mask id="desvanecer" maskUnits="userSpaceOnUse" x="10" y="-20" width="190" height="160"><rect x="10" y="-20" width="190" height="160" fill="url(#borde)"/></mask></defs>`;

// Mancha de acuarela que va detrás en los menús, del color de la tarjeta.
const MANCHA = `<g fill="var(--c)"><path fill-opacity=".38" d="M52 6C78 -14 104 0 126 -6C158 -10 186 14 178 40C192 60 178 82 184 98C178 124 146 116 126 126C100 138 78 120 58 124C30 124 22 100 32 84C16 64 28 44 34 34C32 20 40 12 52 6Z"/>
  <path fill-opacity=".3" d="M70 20C100 4 150 10 160 40C170 70 160 104 120 108C80 112 50 100 50 66C48 44 54 28 70 20Z"/>
  <g fill-opacity=".5"><circle cx="190" cy="18" r="4"/><circle cx="24" cy="112" r="5"/><circle cx="186" cy="118" r="3"/><circle cx="26" cy="12" r="3"/><circle cx="36" cy="126" r="2"/></g></g>`;

// animo: tranqui, feliz o dormida. objeto: un emoji. retrato: solo la cabeza, para los menús.
export function codigoMascota({ animo = 'tranqui', accesorio, objeto, retrato } = {}) {
  cuerpoEntero ??= COLA + dibujarCuerpo(0);
  cuello ??= dibujarCuerpo(0.8);
  const cabeza = `<g transform="translate(62 4) scale(.92)">${cara(animo, accesorio)}</g>`;
  return `<svg class="mascota ${animo}" viewBox="${retrato ? '18 -18 178 152' : '-38 -18 244 262'}" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
    ${DEGRADE}${retrato ? `${MANCHA}<g mask="url(#desvanecer)">${cuello}${cabeza}</g>` : cuerpoEntero}${retrato && objeto ? `<text x="164" y="124" font-size="38" text-anchor="middle" fill="#000">${objeto}</text>` : ''}
    ${retrato ? '' : patita(objeto) + cabeza}</svg>`;
}
