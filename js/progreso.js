// Peso, medidas y fotos de progreso.
import * as db from './db.js';
import { estado } from './estado.js';

export const MEDIDAS = [
  { id: 'peso', nombre: 'Peso', unidad: 'kg', minimo: 30, maximo: 250 },
  { id: 'cintura', nombre: 'Cintura', unidad: 'cm', minimo: 30, maximo: 250 },
  { id: 'cadera', nombre: 'Cadera', unidad: 'cm', minimo: 30, maximo: 250 },
  { id: 'brazo', nombre: 'Brazo', unidad: 'cm', minimo: 10, maximo: 100 },
];

// Todos los registros, del más viejo al más nuevo.
export const registros = () => [...estado.medidas.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));

export const serieDe = (id) => registros().filter((r) => r[id] > 0).map((r) => ({ fecha: r.fecha, valor: r[id] }));

export function guardarMedida(registro) {
  estado.medidas.set(registro.fecha, registro);
  return db.guardar('medidas', registro);
}

export function borrarMedida(fecha) {
  estado.medidas.delete(fecha);
  return db.borrar('medidas', fecha);
}

/* Fotos: se achican y quedan solo en este dispositivo. No van en la copia de seguridad. */

const LADO_MAXIMO = 1400;

export async function prepararFoto(archivo) {
  const url = URL.createObjectURL(archivo);
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.naturalWidth, imagen.naturalHeight));
    const lienzo = document.createElement('canvas');
    lienzo.width = Math.round(imagen.naturalWidth * escala);
    lienzo.height = Math.round(imagen.naturalHeight * escala);
    // Al redibujarla también se pierden los datos ocultos, como la ubicación.
    lienzo.getContext('2d').drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    const foto = await new Promise((listo) => { lienzo.toBlob(listo, 'image/jpeg', 0.85); });
    if (!foto) throw new Error();
    return foto;
  } catch {
    throw new Error('No pude abrir esa imagen. Probá con otra.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

let fotos = null; // se leen recién cuando entrás a Progreso

export async function leerFotos() {
  fotos ??= (await db.leerTodo('fotos')).map((f) => {
    const imagen = new Blob([f.datos], { type: 'image/jpeg' });
    return { id: f.id, fecha: f.fecha, imagen, url: URL.createObjectURL(imagen) };
  });
  return [...fotos].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export async function guardarFoto(imagen, fecha) {
  const id = crypto.randomUUID();
  await db.guardar('fotos', { id, fecha, datos: await imagen.arrayBuffer() });
  await leerFotos();
  if (!fotos.some((f) => f.id === id)) fotos.push({ id, fecha, imagen, url: URL.createObjectURL(imagen) });
}

export async function borrarFoto(foto) {
  await db.borrar('fotos', foto.id);
  URL.revokeObjectURL(foto.url);
  fotos = fotos.filter((f) => f.id !== foto.id);
}
