// Ayuno intermitente: horarios armados, cómo vas ahora y qué lo corta. Es una guía general, no una indicación.
import { estado } from './estado.js';

export const PLANES = [
  { id: '12:12', ayuna: 12, come: 12, desde: '08:00', para: 'El más suave: cenás, dormís y desayunás. Ideal para empezar.' },
  { id: '14:10', ayuna: 14, come: 10, desde: '09:30', para: 'Un término medio: desayuno un poco más tarde y cena temprano.' },
  { id: '16:8', ayuna: 16, come: 8, desde: '12:00', para: 'El más conocido: comés en 8 horas, por ejemplo de 12 a 20.' },
];

const enMinutos = (hora) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3));
const enHora = (minutos) => `${String(Math.floor(minutos / 60) % 24).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
export const corta = (hora) => hora.replace(/^0/, '');

// La ventana que elegiste, o null si no hacés ayuno.
export function ventanaElegida() {
  const elegido = estado.ajustes.ayuno;
  const plan = PLANES.find((p) => p.id === elegido?.plan);
  if (!plan) return null;
  const desde = /^\d\d:\d\d$/.test(elegido.desde) ? elegido.desde : plan.desde;
  return { plan, desde, hasta: enHora(enMinutos(desde) + plan.come * 60) };
}

const duracion = (minutos) => {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return [horas && `${horas} h`, resto && `${resto} min`].filter(Boolean).join(' ') || 'nada';
};

// En qué momento estás: comiendo o ayunando, y cuánto falta.
export function comoVas({ plan, desde, hasta }, ahora = new Date().toTimeString().slice(0, 5)) {
  const pasaron = (enMinutos(ahora) - enMinutos(desde) + 1440) % 1440;
  const comiendo = pasaron < plan.come * 60;
  return {
    comiendo,
    titulo: comiendo ? `Podés comer hasta las ${corta(hasta)}` : `Ayunando hasta las ${corta(desde)}`,
    falta: duracion((comiendo ? plan.come * 60 : 1440) - pasaron),
    avance: Math.round((comiendo ? pasaron / (plan.come * 60) : (pasaron - plan.come * 60) / (plan.ayuna * 60)) * 100),
  };
}

export const OBJETIVOS = [
  { titulo: 'Empezar de a poco', plan: '12:12', texto: 'Es casi todo sueño. Probalo un par de semanas antes de alargarlo.' },
  { titulo: 'Cenar temprano y dormir mejor', plan: '14:10', texto: 'Cerrá la cocina 2 o 3 horas antes de acostarte y dejá el café para la mañana.' },
  { titulo: 'Rendir en el gym', plan: '14:10', texto: 'Que el entreno caiga dentro de tus horas de comida, con una colación antes y proteína después.' },
  { titulo: 'Bajar un poco de grasa', plan: '16:8', texto: 'Lo que más cuenta es el total del día, no la hora. Si 16:8 te da mucha hambre, 12:12 sirve igual.' },
  { titulo: 'Ganar músculo', plan: '12:12', texto: 'Conviene repartir la proteína en 3 o 4 comidas, y eso es más fácil con más horas para comer.' },
];

// v: "si" lo podés tomar, "depende", "no" lo corta.
export const ALIMENTOS = [
  ['Agua', 'si', 'Toda la que quieras.'],
  ['Soda o agua con gas', 'si', 'Sin sabor ni azúcar.'],
  ['Mate amargo', 'si', 'Sin azúcar. Con la panza vacía puede dar acidez.'],
  ['Té o té de hierbas', 'si', 'Solo, sin azúcar, miel ni leche.'],
  ['Café solo', 'si', 'Sin azúcar ni leche. Mejor no después de la tarde.'],
  ['Creatina sin sabor', 'si', 'Con agua. Fijate que no tenga azúcar agregada.'],
  ['Sal', 'si', 'Una pizca en el agua no lo corta.'],
  ['Limón en el agua', 'depende', 'Unas gotas casi no suman. Un vaso de jugo de limón, sí.'],
  ['Edulcorante', 'depende', 'No suma calorías, pero a algunas personas les da más hambre.'],
  ['Gaseosa o jugo light', 'depende', 'Casi sin calorías. Igual, mejor agua o soda.'],
  ['Chicle sin azúcar', 'depende', 'Uno suma muy poquito.'],
  ['Café con un chorrito de leche', 'depende', 'En lo estricto lo corta, aunque son pocas calorías.'],
  ['Citrato de magnesio', 'depende', 'Mirá la etiqueta: algunos polvos traen azúcar.'],
  ['Vitaminas', 'depende', 'Muchas caen mejor con comida. Las gomitas tienen azúcar.'],
  ['Caldo', 'depende', 'Tiene algunas calorías: en lo estricto, lo corta.'],
  ['Remedios', 'depende', 'Tomalos como te los indicaron: el ayuno se acomoda a ellos, nunca al revés.'],
  ['Colágeno', 'no', 'Es proteína. Dejalo para tus horas de comida.'],
  ['Proteína en polvo', 'no', 'Tomala dentro de tus horas de comida.'],
  ['Leche o café con leche', 'no', 'Tiene azúcar natural, proteína y grasa.'],
  ['Leche de almendras, coco o soja', 'no', 'Tiene calorías, sobre todo si es endulzada.'],
  ['Azúcar o miel', 'no', 'También en el mate o el té.'],
  ['Jugo de fruta o licuado', 'no', 'Aunque sea natural.'],
  ['Fruta', 'no', 'Buenísima para cortar el ayuno.'],
  ['Yogur', 'no', 'Va muy bien como primera comida.'],
  ['Frutos secos', 'no', 'Un puñado ya es una colación.'],
  ['Pan, tostadas o galletitas', 'no', ''],
  ['Huevo', 'no', 'Muy buena primera comida: llena y tiene proteína.'],
  ['Gaseosa común o bebida deportiva', 'no', 'Tienen azúcar.'],
  ['Cerveza, vino o tragos', 'no', 'Tienen calorías, y con la panza vacía pegan más.'],
  ['Barrita de cereal o de proteína', 'no', ''],
].map(([nombre, v, nota]) => ({ nombre, v, nota }));

const simple = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function buscarAlimento(texto) {
  const palabras = simple(texto).split(/\s+/).filter(Boolean);
  return ALIMENTOS.filter((a) => palabras.every((p) => simple(`${a.nombre} ${a.nota}`).includes(p)))
    // Primero los que lo dicen en el nombre.
    .sort((a, b) => palabras.some((p) => simple(b.nombre).includes(p)) - palabras.some((p) => simple(a.nombre).includes(p)));
}
