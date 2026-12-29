// Guarda y lee los datos en IndexedDB, la base de datos que vive dentro del iPhone.

const NOMBRE = 'mi2027';
const VERSION = 6; // Se sube de a uno cuando una fase nueva agrega un almacén.

// Cada "almacén" es como un cajón: su nombre y el campo que identifica cada ficha.
export const ALMACENES = {
  config: 'id',   // rutina, hábitos y ajustes
  dias: 'fecha',  // lo que tildaste cada día
  agenda: 'id',   // pendientes y notas
  entrenos: 'fecha', // ejercicios, pesos y natación de cada día
  comidas: 'id',  // lo que comiste
  alimentos: 'id', // Mis alimentos
  cuidados: 'fecha', // suplementos y ayuno
  medidas: 'fecha', // peso y medidas
  materias: 'id', // mesas, unidades y repasos
  gastos: 'id',   // gastos
};

// Las fotos no entran en la copia de seguridad: quedan solo en este dispositivo.
const SOLO_ACA = { fotos: 'id' };

let base;

export function abrir() {
  return new Promise((listo, fallo) => {
    const pedido = indexedDB.open(NOMBRE, VERSION);
    pedido.onupgradeneeded = () => {
      for (const [nombre, clave] of Object.entries({ ...ALMACENES, ...SOLO_ACA })) {
        if (!pedido.result.objectStoreNames.contains(nombre)) {
          pedido.result.createObjectStore(nombre, { keyPath: clave });
        }
      }
    };
    pedido.onsuccess = () => {
      base = pedido.result;
      base.onversionchange = () => base.close();
      listo();
    };
    pedido.onerror = () => fallo(pedido.error);
  });
}

export function leerTodo(almacen) {
  return new Promise((listo, fallo) => {
    const pedido = base.transaction(almacen).objectStore(almacen).getAll();
    pedido.onsuccess = () => listo(pedido.result);
    pedido.onerror = () => fallo(pedido.error);
  });
}

function escribir(almacenes, tarea) {
  return new Promise((listo, fallo) => {
    const operacion = base.transaction(almacenes, 'readwrite');
    operacion.oncomplete = () => listo();
    operacion.onerror = () => fallo(operacion.error);
    operacion.onabort = () => fallo(operacion.error);
    tarea(operacion);
  });
}

export const guardar = (almacen, ficha) =>
  escribir([almacen], (op) => op.objectStore(almacen).put(ficha));

export const borrar = (almacen, clave) =>
  escribir([almacen], (op) => op.objectStore(almacen).delete(clave));

// Reemplaza todo de una sola vez: si algo falla, no cambia nada.
export const reemplazarTodo = (datos) =>
  escribir(Object.keys(ALMACENES), (op) => {
    for (const almacen of Object.keys(ALMACENES)) {
      const cajon = op.objectStore(almacen);
      cajon.clear();
      for (const ficha of datos[almacen] ?? []) cajon.put(ficha);
    }
  });
