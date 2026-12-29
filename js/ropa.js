// Mi ropa: ideas para cada ocasión, combinaciones con tus prendas y el bolso.
import { estado, guardarConfig } from './estado.js';
import { diaDeSemana, diasEntre } from './fechas.js';
import { mesasDe } from './estudio.js';

export const OCASIONES = {
  oficina: { nombre: 'Oficina', emoji: '💼', color: 'azul' },
  gym: { nombre: 'Gym', emoji: '💪', color: 'orquidea' },
  facultad: { nombre: 'Facultad o mesa', emoji: '🎓', color: 'violeta' },
  salida: { nombre: 'Salida', emoji: '🌸', color: 'flor' },
};

export const TIPOS = { arriba: 'Parte de arriba', abajo: 'Parte de abajo', vestido: 'Vestido o enterito', abrigo: 'Abrigo', calzado: 'Calzado' };

export const BOLSO = [
  ['ropa-gym', '👚', 'Ropa de gym y medias'], ['zapatillas', '👟', 'Zapatillas'], ['botella', '💧', 'Botella de agua'],
  ['toalla', '🧖‍♀️', 'Toalla y desodorante'], ['muda', '👜', 'Muda para después'], ['vianda', '🍱', 'Vianda y colación'],
];

const IDEAS = {
  oficina: {
    calor: [
      'Pantalón de lino beige, blusa blanca y mocasines',
      'Pantalón de vestir azul, remera blanca lisa y zapatillas blancas',
      'Jean recto oscuro, camisa celeste liviana y ballerinas',
      'Vestido camisero lavanda y sandalias cerradas',
      'Pantalón negro, musculosa ancha violeta y un saquito por el aire',
      'Pollera midi estampada, remera lisa y zapatillas blancas',
      'Pantalón verde oliva, blusa crema y mocasines marrones',
      'Jean blanco, camisa rayada celeste y sandalias bajas',
    ],
    fresco: [
      'Jean oscuro, camisa blanca, suéter lila y botitas',
      'Pantalón de vestir gris, polera negra y mocasines',
      'Pantalón negro, blusa celeste y blazer azul',
      'Jean recto, suéter crema y zapatillas blancas',
      'Pantalón marrón, polera beige y tapado',
      'Vestido tejido, medias opacas y botas',
    ],
  },
  gym: {
    calor: [
      'Calza corta negra, top violeta y musculosa suelta',
      'Short liviano, remera de secado rápido celeste',
      'Calza 7/8 azul, musculosa blanca',
      'Biker lavanda y remera negra',
      'Calza negra y remera rosa ancha',
      'Conjunto liso del mismo color y zapatillas blancas',
    ],
    fresco: [
      'Calza larga negra, remera manga larga y buzo',
      'Jogger gris, remera violeta y campera liviana',
      'Calza azul, musculosa y buzo con cierre',
      'Calza bordó, remera negra y rompeviento',
      'Jogger negro y buzo lila',
    ],
  },
  facultad: {
    calor: [
      'Pantalón de lino azul, blusa blanca y zapatos cómodos',
      'Jean oscuro, camisa liviana lisa y mocasines',
      'Pantalón negro, blusa lavanda y ballerinas',
      'Vestido liso por la rodilla y un saquito',
    ],
    fresco: [
      'Pantalón de vestir, camisa blanca y suéter fino',
      'Jean oscuro, polera y blazer',
      'Pantalón negro, blusa celeste y tapado',
      'Pantalón gris, suéter azul y botitas',
    ],
  },
  salida: {
    calor: [
      'Vestido floreado y zapatillas blancas',
      'Jean ancho, top de color y sandalias',
      'Pollera midi, remera anudada y aros grandes',
      'Short de lino, camisa abierta y musculosa',
      'Enterito liso, cinturón y sandalias',
    ],
    fresco: [
      'Jean, suéter de color y botas',
      'Pollera larga, polera y campera de cuero',
      'Vestido con medias, botitas y campera de jean',
      'Pantalón ancho, remera y tapado',
    ],
  },
};

// De octubre a marzo, ropa liviana. El resto del año, abrigo.
export const temporada = (fecha) => (/-(10|11|12|01|02|03)-/.test(fecha) ? 'calor' : 'fresco');

export const ocasionesDe = (fecha) => {
  const dia = diaDeSemana(fecha);
  return [
    mesasDe(fecha).length > 0 && 'facultad',
    dia >= 1 && dia <= 5 && 'oficina',
    dia >= 1 && 'gym',
    dia === 0 && 'salida',
  ].filter(Boolean);
};

const deTipo = (prendas, tipo) => prendas.filter((p) => p.tipo === tipo).map((p) => p.nombre);

// Combina lo que tenés: cada parte de arriba con cada parte de abajo, más los vestidos.
export function combinaciones(ocasion, fecha) {
  const prendas = estado.ropa.prendas.filter((p) => p.usos.includes(ocasion));
  const bases = deTipo(prendas, 'arriba').flatMap((a) => deTipo(prendas, 'abajo').map((b) => [b, a]))
    .concat(deTipo(prendas, 'vestido').map((v) => [v]));
  const abrigos = temporada(fecha) === 'fresco' ? deTipo(prendas, 'abrigo') : [];
  const calzado = deTipo(prendas, 'calzado');
  return bases.map((base, i) => [...base, abrigos[i % abrigos.length], calzado[i % calzado.length]].filter(Boolean).join(' + '));
}

// Cada día arranca con una idea distinta. Primero van las que se arman con tu ropa.
export function sugerencia(ocasion, fecha, vuelta = 0) {
  const propias = combinaciones(ocasion, fecha);
  const ideas = IDEAS[ocasion][temporada(fecha)];
  const inicio = Math.abs(diasEntre('2027-01-04', fecha)) % (propias.length || ideas.length);
  const lugar = (inicio + vuelta) % (propias.length + ideas.length);
  const lista = [...propias, ...ideas];
  return { texto: lista[lugar], propia: lugar < propias.length };
}

export const lookDe = (fecha) => estado.ropa.looks[fecha] ?? { elegidos: {}, bolso: [] };

export function guardarLook(fecha, look) {
  estado.ropa.looks[fecha] = look;
  return guardarConfig('ropa');
}

export const faltaElegir = (fecha) => ocasionesDe(fecha).filter((o) => !lookDe(fecha).elegidos[o]).length;
