// Los datos con los que arranca la app la primera vez.
// Después se cambian desde Ajustes, no hace falta tocar este archivo.

const TODOS = [1, 2, 3, 4, 5, 6, 0];
const LUNES_A_VIERNES = [1, 2, 3, 4, 5];
const LUNES_A_SABADO = [1, 2, 3, 4, 5, 6];

// "habito" une un paso de la rutina con un hábito: al tildar uno se tilda el otro.
const paso = (id, desde, hasta, texto, habito = '') => ({ id, desde, hasta, texto, habito });

// Una rutina de ejemplo, igual todos los días. Cada persona pone la suya desde Ajustes.
export const rutinaInicial = () => ({
  id: 'rutina',
  dias: Object.fromEntries(TODOS.map((dia) => [dia, [
    paso('levantarme', '07:00', '', 'Levantarme'),
    paso('estudio', '19:00', '20:00', 'Estudio', 'estudio'),
    paso('cama', '23:00', '', 'A la cama'),
  ]])),
});
const tildar = (id, nombre, dias = TODOS) => ({ id, nombre, tipo: 'tildar', dias });
const contar = (id, nombre, meta, unidad, paso = 1, dias = TODOS) =>
  ({ id, nombre, tipo: 'contar', meta, unidad, paso, dias });

export const habitosIniciales = () => ({
  id: 'habitos',
  lista: [
    tildar('natacion', 'Natación', LUNES_A_SABADO),
    tildar('gym', 'Gym', LUNES_A_SABADO),
    tildar('estudio', 'Estudio'),
    contar('agua', 'Agua', 8, 'vasos'),
    contar('sueno', 'Sueño', 7.5, 'horas', 0.5),
    tildar('lectura', 'Lectura 10 minutos'),
    tildar('ingles', 'Inglés 15 minutos'),
    tildar('skincare-manana', 'Skincare de mañana'),
    tildar('skincare-noche', 'Skincare de noche'),
    tildar('respiracion', '5 minutos de respiración'),
    contar('comidas-caseras', 'Comidas caseras', 2, 'comidas'),
    tildar('sin-pantallas', 'Sin pantallas 30 minutos antes de dormir'),
    contar('compu', 'Ratos de compu en el trabajo', 1, 'ratos', 1, LUNES_A_VIERNES),
  ],
});

const aprender = (etapa, ...textos) => textos.map((texto, i) => ({ id: `${etapa}-${i + 1}`, etapa, texto, hecho: false }));

// La ruta de Aprender IA. Los pasos se cambian desde la sección.
export const aprenderInicial = () => ({
  id: 'aprender',
  pasos: [
    ...aprender('entender', 'Qué es la IA y qué es un modelo de lenguaje', 'Qué puede hacer bien y en qué se equivoca', 'Privacidad: qué datos no conviene compartir'),
    ...aprender('usar', 'Escribir pedidos claros, con contexto y ejemplos', 'Revisar las respuestas y pedir fuentes', 'Usarla para estudiar una materia', 'Usarla en una tarea del trabajo'),
    ...aprender('python', 'Junio: variables, condiciones y bucles', 'Julio: listas, diccionarios y funciones', 'Agosto: leer y ordenar archivos con datos', 'Septiembre: gráficos y un programa propio'),
    ...aprender('proyecto', 'Octubre: elegir la idea y hacer un plan', 'Noviembre: armar la primera versión', 'Diciembre: terminarlo y mostrárselo a alguien'),
  ],
  avances: [],
});

// Nombre del entreno de cada día. Los ejercicios están en ejercicios.js.
export const ENTRENO_POR_DIA = {
  1: 'Glúteo mayor',
  2: 'Espalda y postura',
  3: 'Glúteo medio y completo',
  4: 'Pecho, hombros y brazos',
  5: 'Cardio y abdomen',
  6: 'Glúteos completo',
  0: 'Descanso',
};
