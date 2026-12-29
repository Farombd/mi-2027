// La "memoria" de la app mientras está abierta, y las cuentas del puntaje y la racha.
import * as db from './db.js';
import { hoy, sumarDias, diaDeSemana } from './fechas.js';
import { rutinaInicial, habitosIniciales, aprenderInicial } from './datos-iniciales.js';

export const META_RACHA = 70;

export const estado = {
  fecha: hoy(),       // el día que estás mirando
  rutina: null,
  habitos: null,
  ajustes: null,
  dias: new Map(),    // fecha -> lo que se tildó ese día
  agenda: new Map(),  // id -> pendiente o nota
  entrenos: new Map(), // fecha -> ejercicios, pesos y natación
  comidas: new Map(),  // id -> comida
  alimentos: new Map(), // id -> alimento guardado
  cuidados: new Map(), // fecha -> suplementos y ayuno
  medidas: new Map(),  // fecha -> peso y medidas
  materias: new Map(), // id -> materia con sus unidades
  gastos: new Map(),   // id -> gasto
  aprender: null,      // pasos y avances de Aprender IA
  ropa: null,          // prendas, looks elegidos y bolso
  cofre: null,         // datos cifrados con PIN (ver cofre.js)
  perfil: null,        // datos de la calculadora y meta propia
};

export async function cargar() {
  const config = new Map((await db.leerTodo('config')).map((c) => [c.id, c]));
  estado.dias = new Map((await db.leerTodo('dias')).map((d) => [d.fecha, d]));
  estado.agenda = new Map((await db.leerTodo('agenda')).map((i) => [i.id, i]));
  for (const almacen of ['entrenos', 'comidas', 'alimentos', 'cuidados', 'medidas', 'materias', 'gastos']) {
    estado[almacen] = new Map((await db.leerTodo(almacen)).map((f) => [f[db.ALMACENES[almacen]], f]));
  }
  estado.perfil = config.get('perfil') ?? { id: 'perfil', datos: null, propia: null };
  estado.aprender = config.get('aprender') ?? aprenderInicial();
  estado.ropa = config.get('ropa') ?? { id: 'ropa', prendas: [], looks: {} };
  estado.cofre = config.get('cofre') ?? null;
  estado.rutina = config.get('rutina') ?? rutinaInicial();
  estado.habitos = config.get('habitos') ?? habitosIniciales();
  estado.ajustes = config.get('ajustes') ?? { id: 'ajustes', ultimaCopia: null };
  if (!config.has('rutina')) await db.guardar('config', estado.rutina);
  if (!config.has('habitos')) await db.guardar('config', estado.habitos);
}

// Suma tu nombre a un saludo, si lo pusiste en Ajustes.
export const conNombre = (texto) => (estado.ajustes.nombre ? `${texto}, ${estado.ajustes.nombre}` : texto);

// Guarda la rutina, los hábitos, los ajustes o el perfil.
export async function guardarConfig(cual) {
  await db.guardar('config', estado[cual]);
  const registro = estado.dias.get(hoy());
  if (registro && (cual === 'rutina' || cual === 'habitos')) await guardarDia(registro);
}

export const registroDe = (fecha) =>
  estado.dias.get(fecha) ?? { fecha, rutina: {}, habitos: {} };

// Mientras la pileta está cerrada, natación no aparece ni cuenta para el puntaje.
export const sinNatacion = (fecha) => fecha <= (estado.ajustes.sinNatacionHasta || '');

// Qué tocaba hacer ese día. Los días pasados recuerdan su propia lista,
// así un cambio en Ajustes no modifica los puntajes viejos.
export function planDe(fecha) {
  const registro = estado.dias.get(fecha);
  if (fecha < hoy() && registro?.plan) return registro.plan;
  const dia = diaDeSemana(fecha);
  const va = (habito) => habito !== 'natacion' || !sinNatacion(fecha);
  return {
    rutina: estado.rutina.dias[dia].filter((p) => va(p.habito)),
    habitos: estado.habitos.lista.filter((h) => h.dias.includes(dia) && va(h.id)),
  };
}

export async function guardarDia(registro) {
  registro.plan = structuredClone(planDe(registro.fecha));
  estado.dias.set(registro.fecha, registro);
  await db.guardar('dias', registro);
}

export const cumplido = (habito, registro) =>
  habito.tipo === 'contar'
    ? (registro.habitos[habito.id] ?? 0) >= habito.meta
    : registro.habitos[habito.id] === true;

export function puntajeDe(fecha) {
  const registro = registroDe(fecha);
  const plan = planDe(fecha);
  const total = plan.rutina.length + plan.habitos.length;
  const hechos =
    plan.rutina.filter((p) => registro.rutina[p.id]).length +
    plan.habitos.filter((h) => cumplido(h, registro)).length;
  return { hechos, total, porcentaje: total ? Math.round((hechos / total) * 100) : 0 };
}

// Días seguidos por encima del 70 %. Hoy suma cuando lo pasa, pero no corta la racha.
export function rachaHasta(fecha) {
  let dia = fecha;
  if (dia === hoy() && puntajeDe(dia).porcentaje <= META_RACHA) dia = sumarDias(dia, -1);
  let racha = 0;
  while (estado.dias.has(dia) && puntajeDe(dia).porcentaje > META_RACHA) {
    racha += 1;
    dia = sumarDias(dia, -1);
  }
  return racha;
}

// Tilda o destilda un paso de la rutina, junto con su hábito si están unidos.
export function alternarPaso(fecha, paso) {
  const registro = registroDe(fecha);
  const plan = planDe(fecha);
  registro.rutina[paso.id] = !registro.rutina[paso.id];
  const habito = plan.habitos.find((h) => h.id === paso.habito && h.tipo === 'tildar');
  if (habito) {
    registro.habitos[habito.id] = plan.rutina.some(
      (p) => p.habito === habito.id && registro.rutina[p.id],
    );
  }
  return guardarDia(registro);
}

export function alternarHabito(fecha, habito) {
  const registro = registroDe(fecha);
  const hecho = !registro.habitos[habito.id];
  registro.habitos[habito.id] = hecho;
  for (const p of planDe(fecha).rutina) {
    if (p.habito === habito.id) registro.rutina[p.id] = hecho;
  }
  return guardarDia(registro);
}

export function ponerEnHabito(fecha, habito, cantidad) {
  const registro = registroDe(fecha);
  registro.habitos[habito.id] = Math.round(Math.max(0, cantidad) * 100) / 100;
  return guardarDia(registro);
}

export function sumarAHabito(fecha, habito, direccion) {
  const actual = registroDe(fecha).habitos[habito.id] ?? 0;
  return ponerEnHabito(fecha, habito, actual + direccion * habito.paso);
}
