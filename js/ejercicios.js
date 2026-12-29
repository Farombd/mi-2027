// Los ejercicios: cómo se hacen y tres consejos de técnica para cada uno.
// Opciones: lado (se hace de cada lado), segundos (se sostiene), sinPeso, medida (texto fijo).
const ejercicio = (nombre, emoji, como, consejos, opciones = {}) => ({ nombre, emoji, como, consejos, ...opciones });

export const EJERCICIOS = {
  'hip-thrust': ejercicio('Hip thrust', '🌉',
    'Apoyá la parte alta de la espalda en un banco y la barra, con protector, sobre la cadera. Empujá con los talones hasta que el tronco y los muslos queden en línea, y bajá despacio.',
    ['Arriba, las canillas quedan verticales.', 'Mentón apenas hacia el pecho y costillas abajo, sin arquear la cintura.', 'Hacé una pausa de un segundo arriba, apretando glúteos.']),
  'peso-muerto-rumano': ejercicio('Peso muerto rumano', '🏋️‍♀️',
    'De pie, con el peso cerca de los muslos y las rodillas apenas flexionadas, llevá la cadera hacia atrás. Bajá hasta sentir que se estira la parte de atrás de las piernas y volvé empujando la cadera hacia adelante.',
    ['La espalda va larga y firme todo el recorrido.', 'El peso baja pegado a las piernas.', 'Es un movimiento de cadera: las rodillas casi no se mueven.']),
  'sentadilla-goblet': ejercicio('Sentadilla goblet', '🏆',
    'Sostené una mancuerna vertical contra el pecho, con los pies al ancho de los hombros. Bajá como si te sentaras entre las piernas y subí empujando el piso.',
    ['Las rodillas siguen la dirección de los pies.', 'Talones apoyados todo el tiempo.', 'Pecho abierto y codos cerca del cuerpo.']),
  'patada-polea': ejercicio('Patada de glúteo en polea', '🦋',
    'Con la tobillera en la polea baja, agarrate de la máquina e inclinate un poquito. Llevá la pierna hacia atrás sin mover la espalda y volvé controlando.',
    ['El movimiento sale de la cadera, no de la cintura.', 'Más vale recorrido corto y controlado que alto y con impulso.', 'Mantené el abdomen firme y la cadera mirando al frente.'], { lado: true }),
  plancha: ejercicio('Plancha', '🌿',
    'Apoyá los antebrazos y las puntas de los pies. Sostené el cuerpo en una línea desde la cabeza hasta los talones, respirando tranqui.',
    ['Los codos van debajo de los hombros.', 'Apretá abdomen y glúteos para que la cintura no se hunda.', 'Si cuesta, apoyá las rodillas y mantené la misma línea.'], { segundos: true, sinPeso: true }),

  'jalon-pecho': ejercicio('Jalón al pecho', '🪂',
    'Sentada en la polea alta, agarrá la barra un poco más abierta que los hombros. Llevala hacia la parte alta del pecho y dejala subir despacio.',
    ['Primero bajá los hombros, después tirá con los codos.', 'Pecho arriba, sin hamacarte.', 'La barra baja por delante, nunca detrás de la nuca.']),
  'remo-sentado': ejercicio('Remo sentado', '🚣‍♀️',
    'Sentada en la polea baja, con las rodillas apenas flexionadas, tirá del agarre hacia el ombligo y volvé estirando los brazos sin soltar la espalda.',
    ['Juntá los omóplatos al final del tirón.', 'El tronco se queda casi quieto.', 'Hombros lejos de las orejas.']),
  'remo-una-mano': ejercicio('Remo a una mano', '🛶',
    'Apoyá una mano y una rodilla en el banco, con la espalda larga. Subí la mancuerna hacia la cadera y bajala hasta estirar el brazo.',
    ['El codo va hacia atrás, cerca del cuerpo.', 'La cadera y los hombros miran al piso, sin rotar.', 'Bajá más lento de lo que subís.'], { lado: true }),
  'face-pull': ejercicio('Face pull', '🎀',
    'Con la soga en la polea a la altura de la cara, tirá hacia la frente separando las manos y volvé despacio.',
    ['Los codos van altos y abiertos.', 'Al final, las manos quedan al costado de las orejas.', 'Usá un peso liviano: importa la calidad.']),
  'vuelos-posteriores': ejercicio('Vuelos posteriores', '🕊️',
    'Inclinate desde la cadera con la espalda larga y mancuernas livianas. Abrí los brazos hacia los costados y bajá controlando.',
    ['Codos apenas flexionados todo el recorrido.', 'Pensá en separar las manos, no en subirlas.', 'El cuello queda relajado, mirando al piso.']),
  'estiramiento-pecho-cuello': ejercicio('Estiramiento de pecho y cuello', '🌸',
    'Pecho: apoyá el antebrazo en el marco de una puerta y girá el cuerpo hacia el otro lado. Cuello: llevá la oreja hacia el hombro, sin tirar con fuerza.',
    ['Buscá una tensión suave, nunca dolor.', 'Respirá lento y soltá los hombros al exhalar.', 'Quedate quieta en la posición, sin rebotes.'], { segundos: true, lado: true, sinPeso: true }),

  'puente-una-pierna': ejercicio('Puente de glúteo a una pierna', '🌈',
    'Acostada boca arriba, apoyá un pie y dejá la otra pierna en el aire. Subí la cadera empujando con el talón y bajá despacio.',
    ['La cadera sube pareja, sin caerse de un lado.', 'El pie apoyado va cerca del cuerpo.', 'Si cuesta, empezá con los dos pies apoyados.'], { lado: true }),
  'sentadilla-bulgara': ejercicio('Sentadilla búlgara', '🩰',
    'Apoyá el empeine de atrás en un banco y dejá el otro pie adelante. Bajá recto flexionando la pierna de adelante y subí empujando con todo el pie.',
    ['Buscá una distancia que te deje bajar cómoda y estable.', 'La rodilla de adelante sigue la dirección del pie.', 'Primero practicá el equilibrio sin peso.'], { lado: true }),
  abduccion: ejercicio('Abducción en máquina', '🪭',
    'Sentada en la máquina, con la espalda apoyada, abrí las piernas empujando las almohadillas y cerralas despacio.',
    ['Hacé una pausa de un segundo cuando estás abierta.', 'No dejes que el peso golpee al cerrar.', 'La cadera queda quieta en el asiento.']),
  'patada-lateral': ejercicio('Patada lateral en polea', '💃',
    'De costado a la polea baja, con la tobillera en la pierna de afuera, separala del cuerpo y volvé controlando.',
    ['El tronco queda derecho, sin inclinarse.', 'La punta del pie mira al frente.', 'Alcanza con un recorrido corto y sin impulso.'], { lado: true }),
  'subida-cajon': ejercicio('Subida al cajón', '⛰️',
    'Apoyá todo el pie en un cajón firme, subí empujando con esa pierna y bajá despacio con control.',
    ['Que trabaje la pierna de arriba, sin impulso de la de abajo.', 'Elegí una altura en la que la rodilla quede cómoda.', 'La bajada también cuenta: hacela lenta.'], { lado: true }),
  'caminata-banda': ejercicio('Caminata lateral con banda', '🦀',
    'Con la banda arriba de las rodillas o en los tobillos, flexioná un poco las piernas y dá pasos cortos hacia el costado.',
    ['Mantené la banda siempre tensa.', 'Las rodillas no se van hacia adentro.', 'Quedate a la misma altura, sin subir y bajar.'], { lado: true, sinPeso: true }),

  'press-pecho': ejercicio('Press de pecho', '🌻',
    'Acostada en el banco, con las mancuernas o la barra sobre el pecho, empujá hacia arriba y bajá controlando.',
    ['Omóplatos juntos y apoyados en el banco.', 'Los codos van en diagonal, no abiertos del todo.', 'Los pies quedan firmes en el piso.']),
  aperturas: ejercicio('Aperturas', '🦢',
    'Acostada, con mancuernas livianas arriba del pecho, abrí los brazos como en un abrazo grande y volvé a juntarlos.',
    ['Codos apenas flexionados, siempre igual.', 'Bajá hasta donde estés cómoda, sin forzar el hombro.', 'Cerrá despacio, sin chocar las mancuernas.']),
  'press-hombros': ejercicio('Press de hombros', '☁️',
    'Sentada o de pie, con las mancuernas a la altura de los hombros, empujá hacia arriba y bajá con control.',
    ['Abdomen firme para no arquear la cintura.', 'Los codos van apenas adelante del cuerpo.', 'Subí sin llevar los hombros a las orejas.']),
  'elevaciones-laterales': ejercicio('Elevaciones laterales', '🪽',
    'De pie, con mancuernas livianas, subí los brazos hacia los costados hasta la altura de los hombros y bajá lento.',
    ['Codos apenas flexionados.', 'Sin hamacar el cuerpo: si hace falta, bajá el peso.', 'Los hombros quedan lejos de las orejas.']),
  'triceps-soga': ejercicio('Tríceps en polea con soga', '🎐',
    'Frente a la polea alta, con los codos pegados al cuerpo, bajá la soga hasta estirar los brazos y volvé despacio.',
    ['Los codos no se mueven de lugar.', 'Abajo, separá un poquito las puntas de la soga.', 'Muñecas firmes, en línea con el antebrazo.']),
  'curl-biceps': ejercicio('Curl de bíceps', '💪',
    'De pie, con las palmas hacia adelante, subí las mancuernas flexionando los codos y bajá hasta estirar.',
    ['Codos quietos al costado del cuerpo.', 'Sin impulso de espalda.', 'Bajá contando dos o tres segundos.']),

  cardio: ejercicio('Cinta inclinada o bici', '🚲',
    'Elegí la cinta con inclinación o la bici y mantené un ritmo parejo. Arrancá y terminá con unos minutos suaves.',
    ['Buscá un ritmo en el que puedas hablar en frases cortas.', 'En la cinta, caminá sin colgarte de las barandas.', 'En la bici, la rodilla queda apenas flexionada abajo.'], { medida: '25 a 30 minutos', sinPeso: true }),
  'dead-bug': ejercicio('Dead bug', '🐞',
    'Boca arriba, con los brazos al techo y las rodillas a 90 grados, estirá a la vez un brazo y la pierna contraria. Volvé y cambiá.',
    ['La cintura queda apoyada en el piso.', 'Exhalá mientras estirás.', 'Movete lento; si se despega la cintura, hacé menos recorrido.'], { lado: true, sinPeso: true }),
  'plancha-lateral': ejercicio('Plancha lateral', '🌙',
    'De costado, apoyá el antebrazo y los pies, y subí la cadera hasta formar una línea recta.',
    ['El codo va debajo del hombro.', 'La cadera queda arriba, sin rotar hacia adelante.', 'Si cuesta, apoyá la rodilla de abajo.'], { segundos: true, lado: true, sinPeso: true }),
  'elevacion-piernas': ejercicio('Elevaciones de piernas', '🧜‍♀️',
    'Boca arriba, con las manos al costado, subí las piernas juntas y bajalas lento sin tocar el piso.',
    ['La cintura queda apoyada: bajá solo hasta donde puedas sostenerla.', 'Flexioná las rodillas si lo necesitás.', 'Sin impulso: que trabaje el abdomen.'], { sinPeso: true }),
  'press-pallof': ejercicio('Press Pallof', '🧭',
    'De costado a la polea, con el agarre en el pecho, estirá los brazos al frente sin dejar que el cuerpo gire y volvé.',
    ['Rodillas apenas flexionadas y pies firmes.', 'Hacé una pausa con los brazos estirados.', 'El trabajo es no rotar: usá un peso que puedas controlar.'], { lado: true }),

  'sentadilla-sumo': ejercicio('Sentadilla sumo', '🌺',
    'Separá los pies más que los hombros, con las puntas hacia afuera, y sostené el peso al centro. Bajá recto y subí empujando el piso.',
    ['Las rodillas se abren hacia donde miran los pies.', 'Espalda larga y pecho abierto.', 'Todo el pie queda apoyado, sobre todo el talón.']),
};

// Qué ejercicios tocan cada día (1 es lunes, 0 es domingo).
export const EJERCICIOS_POR_DIA = {
  1: ['hip-thrust', 'peso-muerto-rumano', 'sentadilla-goblet', 'patada-polea', 'plancha'],
  2: ['jalon-pecho', 'remo-sentado', 'remo-una-mano', 'face-pull', 'vuelos-posteriores', 'estiramiento-pecho-cuello'],
  3: ['puente-una-pierna', 'sentadilla-bulgara', 'abduccion', 'patada-lateral', 'subida-cajon', 'caminata-banda'],
  4: ['press-pecho', 'aperturas', 'press-hombros', 'elevaciones-laterales', 'triceps-soga', 'curl-biceps'],
  5: ['cardio', 'dead-bug', 'plancha-lateral', 'elevacion-piernas', 'press-pallof'],
  6: ['hip-thrust', 'sentadilla-sumo', 'peso-muerto-rumano', 'abduccion', 'patada-polea'],
  0: [],
};

export const INICIO_DEL_PLAN = '2027-01-04';

// Las series cambian según la fecha.
export function etapaDe(fecha) {
  if (fecha < '2027-01-18') return { series: '2 series', repeticiones: '12', nota: 'livianas' };
  if (fecha < '2027-02-01') return { series: '3 series', repeticiones: '10 a 12' };
  return { series: '3 o 4 series', repeticiones: '8 a 12' };
}

export function seriesDe(ejercicio, fecha) {
  if (ejercicio.medida) return ejercicio.medida;
  const { series, repeticiones, nota } = etapaDe(fecha);
  const cuanto = ejercicio.segundos ? '20 a 30 segundos' : repeticiones;
  return `${series} de ${cuanto}${ejercicio.lado ? ' por lado' : ''}${nota && !ejercicio.sinPeso ? `, ${nota}` : ''}`;
}

export const enlaceYouTube = (ejercicio) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(`cómo hacer ${ejercicio.nombre} técnica`)}`;
