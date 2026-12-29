// Las cuentas de la calculadora (Mifflin-St Jeor) y los totales de comidas.
// Son una referencia: se confirman con tu nutricionista.

export const NUTRIENTES = [
  { id: 'kcal', nombre: 'Energía', unidad: 'kcal' },
  { id: 'prot', nombre: 'Proteínas', unidad: 'g' },
  { id: 'carb', nombre: 'Carbohidratos', unidad: 'g' },
  { id: 'gras', nombre: 'Grasas', unidad: 'g' },
];

export const ACTIVIDADES = {
  sedentaria: { nombre: 'Casi sin ejercicio', factor: 1.2 },
  ligera: { nombre: 'Ejercicio 1 a 3 días por semana', factor: 1.375 },
  moderada: { nombre: 'Ejercicio 3 a 5 días por semana', factor: 1.55 },
  alta: { nombre: 'Ejercicio 6 o 7 días por semana', factor: 1.725 },
  muyAlta: { nombre: 'Dos entrenos intensos por día o trabajo físico', factor: 1.9 },
};

export const OBJETIVOS = {
  deficit: { nombre: 'Déficit', ajuste: -0.2 },
  mantener: { nombre: 'Mantener', ajuste: 0 },
  recomposicion: { nombre: 'Recomposición', ajuste: -0.1 },
  superavit: { nombre: 'Superávit', ajuste: 0.1 },
};

// Devuelve basal, gasto y la meta del día. Nunca queda por debajo del basal.
export function calcularMeta({ sexo, edad, altura, peso, actividad, objetivo }) {
  const basal = 10 * peso + 6.25 * altura - 5 * edad + (sexo === 'hombre' ? 5 : -161);
  const gasto = basal * ACTIVIDADES[actividad].factor;
  let { ajuste } = OBJETIVOS[objetivo];
  // Con un peso bajo para la altura no calculamos recortes: eso lo ve un profesional.
  const sinRecorte = ajuste < 0 && peso / (altura / 100) ** 2 < 18.5;
  if (sinRecorte) ajuste = 0;
  const kcal = Math.round(Math.max(basal, gasto * (1 + ajuste)));
  const prot = Math.round(1.8 * peso);
  const gras = Math.round(0.8 * peso);
  const carb = Math.max(0, Math.round((kcal - prot * 4 - gras * 9) / 4));
  return { basal: Math.round(basal), gasto: Math.round(gasto), sinRecorte, meta: { kcal, prot, carb, gras } };
}

const redondear = (n) => Math.round(n * 10) / 10;

// Valores de una cantidad, a partir de los valores cada 100 g o ml.
export const segunCantidad = (por100, cantidad) =>
  Object.fromEntries(NUTRIENTES.map(({ id }) => [id, redondear(((por100[id] ?? 0) * cantidad) / 100)]));

export const sumarNutrientes = (lista) =>
  Object.fromEntries(NUTRIENTES.map(({ id }) => [id, redondear(lista.reduce((suma, c) => suma + (c[id] ?? 0), 0))]));
