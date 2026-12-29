// Materias, unidades, repaso espaciado, plan de unidades nuevas y sorteo del bolillero.
import * as db from './db.js';
import { estado } from './estado.js';
import { hoy, sumarDias, diasEntre } from './fechas.js';

// Cómo te salió explicar la unidad, y en cuántos días vuelve.
export const NIVELES = [
  { nombre: 'No me salió', emoji: '🌱', dias: 1, color: 'flor' },
  { nombre: 'Más o menos', emoji: '🌿', dias: 3, color: 'celeste' },
  { nombre: 'Me salió bien', emoji: '🌸', dias: 7, color: 'violeta' },
];

const DIAS_LIBRES = 7; // la última semana antes de la mesa es solo para repasar

export const materias = () => [...estado.materias.values()]
  .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre));

export const porRendir = () => materias().filter((m) => m.fecha >= hoy());

export const mesasDe = (fecha) => materias().filter((m) => m.fecha === fecha)
  .map((m) => m.nombre + (m.preliminar ? ' (con preliminar)' : ''));

export function guardarMateria(materia) {
  estado.materias.set(materia.id, materia);
  return db.guardar('materias', materia);
}

export function borrarMateria(id) {
  estado.materias.delete(id);
  return db.borrar('materias', id);
}

/* ---------- Unidades ---------- */

// Una unidad por renglón. Saca guiones y viñetas, y no repite las que ya están.
export function leerUnidades(texto, existentes = []) {
  const vistas = new Set(existentes.map((u) => u.nombre.toLowerCase()));
  const nuevas = [];
  for (const renglon of texto.split('\n')) {
    const nombre = renglon.replace(/^[\s\-–•*]+/, '').trim().slice(0, 200);
    if (!nombre || vistas.has(nombre.toLowerCase())) continue;
    vistas.add(nombre.toLowerCase());
    nuevas.push({ id: crypto.randomUUID(), nombre, apuntes: '', repasos: [] });
  }
  return nuevas;
}

export const guardarUnidad = (materia, unidad) => guardarMateria({
  ...materia,
  unidades: materia.unidades.map((u) => (u.id === unidad.id ? unidad : u)),
});

export const nivelDe = (unidad) => unidad.repasos.at(-1)?.nivel ?? null;

const deHoy = (unidad) => unidad.repasos.at(-1)?.fecha === hoy();
export const marcaDeHoy = (unidad) => (deHoy(unidad) ? nivelDe(unidad) : null);

// Marca cómo salió hoy. Tocar otra vez la misma opción la saca, por si fue sin querer.
export function marcar(materia, unidad, nivel) {
  const anteriores = unidad.repasos.filter((r) => r.fecha !== hoy());
  const repasos = marcaDeHoy(unidad) === nivel ? anteriores : [...anteriores, { fecha: hoy(), nivel }];
  return guardarUnidad(materia, { ...unidad, repasos });
}

/* ---------- Repaso espaciado ---------- */

// Se calcula siempre desde la última marca: si cambiás la fecha de la mesa, se acomoda solo.
export function proximoRepaso(materia, unidad) {
  const ultimo = unidad.repasos.at(-1);
  if (!ultimo || materia.fecha <= hoy()) return null;
  const vispera = sumarDias(materia.fecha, -1);
  const ideal = sumarDias(ultimo.fecha, NIVELES[ultimo.nivel].dias);
  const fecha = ideal < vispera ? ideal : vispera;
  return fecha > ultimo.fecha ? fecha : null;
}

// Lo que toca repasar ese día. Hoy incluye lo que quedó de antes.
export const repasosDe = (dia) => (dia < hoy() ? [] : materias().flatMap((materia) =>
  materia.unidades
    .map((unidad) => ({ materia, unidad, fecha: proximoRepaso(materia, unidad) }))
    .filter(({ fecha }) => fecha && (dia === hoy() ? fecha <= dia : fecha === dia))));

export const proximaFechaDeRepaso = () => materias()
  .flatMap((m) => m.unidades.map((u) => proximoRepaso(m, u)))
  .filter(Boolean).sort()[0] ?? null;

/* ---------- Unidades nuevas por día ---------- */

const primeraVez = (unidad) => unidad.repasos[0]?.fecha;
const eraNueva = (unidad) => !unidad.repasos.length || primeraVez(unidad) === hoy();

// Reparte lo que falta ver para llegar a cada mesa con la última semana libre.
export function planDeNuevas() {
  const conNuevas = materias()
    .filter((m) => m.fecha > hoy())
    .map((materia) => ({
      materia,
      nuevas: materia.unidades.filter(eraNueva), // las que eran nuevas al empezar el día
      dias: diasEntre(hoy(), materia.fecha) - DIAS_LIBRES,
    }))
    .filter(({ nuevas }) => nuevas.length);
  const aTiempo = conNuevas.filter(({ dias }) => dias > 0);
  const justas = conNuevas
    .map(({ materia, dias }) => ({ materia, dias, faltan: materia.unidades.filter((u) => !u.repasos.length).length }))
    .filter(({ dias, faltan }) => dias <= 0 && faltan);

  // El ritmo lo pone la mesa más exigente, sumando todo lo que hay que ver antes de ella.
  let acumuladas = 0;
  let ritmo = 0;
  for (const { nuevas, dias } of aTiempo) {
    acumuladas += nuevas.length;
    ritmo = Math.max(ritmo, acumuladas / dias);
  }
  const cadaCuantos = ritmo > 0 && ritmo < 1 ? Math.floor(1 / ritmo) : 1;
  const vistasHoy = aTiempo.flatMap(({ nuevas }) => nuevas).filter((u) => u.repasos.length).length;

  let paraHoy = Math.ceil(ritmo);
  if (cadaCuantos > 1) {
    const ultimaNueva = materias().flatMap((m) => m.unidades.map(primeraVez))
      .filter((f) => f && f < hoy()).sort().at(-1);
    if (ultimaNueva && diasEntre(ultimaNueva, hoy()) < cadaCuantos) paraHoy = 0;
  }

  // Primero las de la mesa más cercana; si hay dos el mismo día, se van turnando.
  const cola = aTiempo.flatMap(({ materia, nuevas }) => nuevas
    .filter((u) => !u.repasos.length)
    .map((unidad, orden) => ({ materia, unidad, orden })))
    .sort((a, b) => a.materia.fecha.localeCompare(b.materia.fecha) || a.orden - b.orden);

  return {
    porDia: Math.ceil(ritmo),
    cadaCuantos,
    paraHoy,
    vistasHoy,
    sugeridas: cola.slice(0, Math.max(0, paraHoy - vistasHoy)),
    justas,
  };
}

/* ---------- Simulacro ---------- */

// Cuanto menos la dominás, más bolillas tiene: así practicás lo que más falta.
const BOLILLAS = [4, 2, 1];
const pesoDe = (unidad) => BOLILLAS[nivelDe(unidad) ?? 0];

export function sortear(unidades, cantidad = 2, azar = Math.random) {
  const quedan = [...unidades];
  const elegidas = [];
  while (elegidas.length < cantidad && quedan.length) {
    let tiro = azar() * quedan.reduce((suma, u) => suma + pesoDe(u), 0);
    let lugar = quedan.findIndex((u) => (tiro -= pesoDe(u)) < 0);
    if (lugar < 0) lugar = quedan.length - 1;
    elegidas.push(...quedan.splice(lugar, 1));
  }
  return elegidas;
}
