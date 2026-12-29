// Copia de seguridad: exporta e importa todos los datos en un archivo .json.
import { ALMACENES, leerTodo, reemplazarTodo } from './db.js';
import { estado, cargar, guardarConfig } from './estado.js';
import { hoy } from './fechas.js';

const FORMATO = 1;

// Devuelve true si se exportó, o false si cancelaste.
export async function exportar() {
  const datos = {};
  for (const almacen of Object.keys(ALMACENES)) datos[almacen] = await leerTodo(almacen);
  const copia = { app: 'mi2027', formato: FORMATO, creada: new Date().toISOString(), datos };
  const archivo = new File([JSON.stringify(copia, null, 2)], `mi2027-copia-${hoy()}.json`, { type: 'application/json' });

  if (navigator.canShare?.({ files: [archivo] })) {
    // En el iPhone abre el menú Compartir, para elegir "Guardar en Archivos".
    try {
      await navigator.share({ files: [archivo] });
    } catch (error) {
      if (error.name === 'AbortError') return false;
      throw error;
    }
  } else {
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = archivo.name;
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 60000);
  }
  estado.ajustes.ultimaCopia = hoy();
  await guardarConfig('ajustes');
  return true;
}

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const sonDias = (x) => Array.isArray(x) && x.every((d) => Number.isInteger(d) && d >= 0 && d <= 6);

const pasosValidos = (lista) => Array.isArray(lista) && lista.every((p) =>
  esObjeto(p) && typeof p.id === 'string' && typeof p.texto === 'string' && /^\d\d:\d\d$/.test(p.desde));

const habitosValidos = (lista) => Array.isArray(lista) && lista.every((h) =>
  esObjeto(h) && typeof h.id === 'string' && typeof h.nombre === 'string' && sonDias(h.dias) &&
  (h.tipo === 'tildar' || (h.tipo === 'contar' && h.meta > 0 && h.paso > 0)));

const diaValido = (d) =>
  esObjeto(d) && /^\d{4}-\d\d-\d\d$/.test(d.fecha) && esObjeto(d.rutina) && esObjeto(d.habitos) &&
  (d.plan === undefined || (esObjeto(d.plan) && pasosValidos(d.plan.rutina) && habitosValidos(d.plan.habitos)));

const itemValido = (i) =>
  esObjeto(i) && typeof i.id === 'string' && typeof i.texto === 'string' &&
  /^(\d{4}-\d\d-\d\d)?$/.test(i.fecha) && /^(\d\d:\d\d)?$/.test(i.hora);

const esCantidad = (n) => Number.isFinite(n) && n >= 0;

const entrenoValido = (e) =>
  esObjeto(e) && /^\d{4}-\d\d-\d\d$/.test(e.fecha) && esObjeto(e.hechos) &&
  esObjeto(e.pesos) && Object.values(e.pesos).every(esCantidad) && esCantidad(e.nado);

const nutrientesValidos = (n) =>
  esObjeto(n) && ['kcal', 'prot', 'carb', 'gras'].every((k) => n[k] == null || esCantidad(n[k]));

const comidaValida = (c) =>
  nutrientesValidos(c) && typeof c.id === 'string' && typeof c.nombre === 'string' && /^\d{4}-\d\d-\d\d$/.test(c.fecha) &&
  (c.por100 === null || nutrientesValidos(c.por100));

const alimentoValido = (a) =>
  nutrientesValidos(a) && typeof a.id === 'string' && typeof a.nombre === 'string' && typeof a.marca === 'string';

const cuidadoValido = (c) =>
  esObjeto(c) && /^\d{4}-\d\d-\d\d$/.test(c.fecha) && esObjeto(c.tomados) &&
  [c.inicio, c.fin].every((h) => /^(\d\d:\d\d)?$/.test(h));

const medidaValida = (m) =>
  esObjeto(m) && /^\d{4}-\d\d-\d\d$/.test(m.fecha) &&
  ['peso', 'cintura', 'cadera', 'brazo'].every((k) => m[k] == null || esCantidad(m[k]));

const materiaValida = (m) =>
  esObjeto(m) && typeof m.id === 'string' && typeof m.nombre === 'string' && /^\d{4}-\d\d-\d\d$/.test(m.fecha) &&
  Array.isArray(m.unidades) && m.unidades.every((u) =>
    esObjeto(u) && typeof u.id === 'string' && typeof u.nombre === 'string' && typeof u.apuntes === 'string' &&
    Array.isArray(u.repasos) && u.repasos.every((r) =>
      esObjeto(r) && /^\d{4}-\d\d-\d\d$/.test(r.fecha) && [0, 1, 2].includes(r.nivel)));

const gastoValido = (g) =>
  esObjeto(g) && typeof g.id === 'string' && typeof g.categoria === 'string' && typeof g.descripcion === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(g.fecha) && esCantidad(g.monto);

const aprenderValido = (a) =>
  Array.isArray(a.pasos) && a.pasos.every((p) =>
    esObjeto(p) && typeof p.id === 'string' && typeof p.etapa === 'string' && typeof p.texto === 'string' && typeof p.hecho === 'boolean') &&
  Array.isArray(a.avances) && a.avances.every((v) =>
    esObjeto(v) && typeof v.texto === 'string' && typeof v.link === 'string' && /^\d{4}-\d\d-\d\d$/.test(v.fecha));

const cofreValido = (c) =>
  ['sal', 'iv', 'cifrado'].every((k) => typeof c[k] === 'string') && esCantidad(c.fallos) && esCantidad(c.hasta);

// Las copias viejas no traen todos los cajones: si falta uno, se toma como vacío.
const VALIDOS = {
  dias: diaValido, agenda: itemValido, entrenos: entrenoValido, comidas: comidaValida,
  alimentos: alimentoValido, cuidados: cuidadoValido, medidas: medidaValida, materias: materiaValida, gastos: gastoValido,
};

// Lee el archivo y revisa que sea una copia sana antes de tocar nada.
export async function leerCopia(archivo) {
  let copia;
  try {
    copia = JSON.parse(await archivo.text());
  } catch {
    throw new Error('Ese archivo no se puede leer. Elegí una copia .json de esta app.');
  }
  if (copia?.app !== 'mi2027' || !esObjeto(copia.datos)) {
    throw new Error('Ese archivo no es una copia de esta app.');
  }
  if (copia.formato > FORMATO) {
    throw new Error('Esa copia es de una versión más nueva. Actualizá la app y probá otra vez.');
  }
  const { config } = copia.datos;
  const buscar = (id) => (Array.isArray(config) ? config.find((c) => c?.id === id) : undefined);
  const rutina = buscar('rutina');
  const perfil = buscar('perfil');
  const aprender = buscar('aprender');
  const cofre = buscar('cofre');
  const sana =
    esObjeto(rutina?.dias) && [0, 1, 2, 3, 4, 5, 6].every((d) => pasosValidos(rutina.dias[d])) &&
    habitosValidos(buscar('habitos')?.lista) &&
    Array.isArray(copia.datos.dias) &&
    (!perfil || [perfil.datos, perfil.propia].every((x) => x === null || esObjeto(x))) &&
    (!aprender || aprenderValido(aprender)) && (!cofre || cofreValido(cofre)) &&
    Object.entries(VALIDOS).every(([almacen, valido]) => {
      const fichas = copia.datos[almacen] ?? [];
      return Array.isArray(fichas) && fichas.every(valido);
    });
  if (!sana) throw new Error('A esa copia le faltan datos. No cambié nada.');
  return copia;
}

export async function restaurar(copia) {
  const { datos } = copia;
  // Si la copia es anterior al cofre, se conserva el que tenés ahora.
  if (estado.cofre && !datos.config.some((c) => c.id === 'cofre')) datos.config.push(estado.cofre);
  await reemplazarTodo(datos);
  await cargar();
}
