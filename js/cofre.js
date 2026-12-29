// Cofre: guarda datos cifrados con una llave que sale del PIN. Sin el PIN no se pueden leer,
// tampoco desde el archivo de la copia de seguridad. El PIN no se guarda en ningún lado.
import { estado, guardarConfig } from './estado.js';

const VUELTAS = 600000; // hace lento probar PIN por PIN
const INTENTOS = 5;
const ESPERA = 60000;

let llave = null;
let datos = null; // lo que hay adentro, solo mientras está abierto
let cola = Promise.resolve();

const aTexto = (bytes) => btoa(Array.from(new Uint8Array(bytes), (b) => String.fromCharCode(b)).join(''));
const aBytes = (texto) => Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));

export const pinValido = (pin) => /^\d{4}$/.test(pin);
export const existe = () => Boolean(estado.cofre);
export const contenido = () => datos;

async function llaveDe(pin, sal) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: VUELTAS },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function cifrar(conLlave, sal, valor) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cifrado = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, conLlave, new TextEncoder().encode(JSON.stringify(valor)));
  estado.cofre = { id: 'cofre', sal, iv: aTexto(iv), cifrado: aTexto(cifrado), fallos: 0, hasta: 0 };
  await guardarConfig('cofre');
}

// Crea el cofre, o le cambia el PIN si ya está abierto.
export async function ponerPin(pin) {
  const sal = crypto.getRandomValues(new Uint8Array(16));
  const nueva = await llaveDe(pin, sal);
  const valor = datos ?? { registros: {}, metas: {} };
  await cola;
  await cifrar(nueva, aTexto(sal), valor);
  llave = nueva;
  datos = valor;
}

// Devuelve un texto si no se pudo abrir.
export async function abrirCofre(pin) {
  const { cofre } = estado;
  const falta = Math.ceil((cofre.hasta - Date.now()) / 1000);
  if (falta > 0) return `Esperá ${falta} segundos y probá otra vez.`;
  const posible = await llaveDe(pin, aBytes(cofre.sal));
  try {
    const abierto = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: aBytes(cofre.iv) }, posible, aBytes(cofre.cifrado));
    datos = JSON.parse(new TextDecoder().decode(abierto));
    llave = posible;
    if (cofre.fallos) {
      Object.assign(cofre, { fallos: 0, hasta: 0 });
      await guardarConfig('cofre');
    }
    return '';
  } catch {
    cofre.fallos += 1;
    if (cofre.fallos >= INTENTOS) Object.assign(cofre, { fallos: 0, hasta: Date.now() + ESPERA });
    await guardarConfig('cofre');
    return cofre.hasta > Date.now() ? 'Ese no es el PIN. Esperá un minuto y probá otra vez.' : 'Ese no es el PIN.';
  }
}

// Guarda de a uno por vez, así dos toques seguidos no se pisan.
export function guardarCofre() {
  const [conLlave, valor] = [llave, structuredClone(datos)];
  const tarea = cola.then(() => cifrar(conLlave, estado.cofre.sal, valor));
  cola = tarea.catch(() => {});
  return tarea;
}

export function cerrarCofre() {
  llave = null;
  datos = null;
}

export async function borrarCofre() {
  cerrarCofre();
  await cola;
  estado.cofre = null;
  const { borrar } = await import('./db.js');
  await borrar('config', 'cofre');
}
