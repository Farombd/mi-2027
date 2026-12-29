// Arranque de la app: abre los datos, dibuja las pestañas y cambia de sección.
import { abrir } from './db.js';
import { estado, cargar } from './estado.js';
import { hoy, sumarDias, nombreDelDia, diaYMes, lunesDe, rangoDeSemana } from './fechas.js';
import { el, icono, botonIcono, tarjeta, avisar } from './ui.js';
import { dibujarHoy } from './secciones/hoy.js';
import { dibujarSemana, vistaMes } from './secciones/semana.js';
import { mesDe, sumarMeses, nombreDelMes } from './gastos.js';
import { dibujarAsistente } from './secciones/asistente.js';
import { dibujarComidas } from './secciones/comidas.js';
import { dibujarEntreno } from './secciones/entreno.js';
import { dibujarSuplementos } from './secciones/suplementos.js';
import { dibujarRopa } from './secciones/ropa.js';
import { dibujarProgreso } from './secciones/progreso.js';
import { dibujarEstudio, dibujarMateria } from './secciones/estudio.js';
import { dibujarSimulacro } from './secciones/simulacro.js';
import { dibujarGastos } from './secciones/gastos.js';
import { dibujarAprender } from './secciones/aprender.js';
import { dibujarRegistro, permitirEntrada, salirDelRegistro } from './secciones/registro.js';
import { dibujarMas } from './secciones/mas.js';
import { dibujarAjustes } from './secciones/ajustes.js';
import { proxima } from './secciones/proxima.js';

// "pestana" dice qué botón de abajo queda marcado.
const SECCIONES = {
  hoy: { titulo: 'Hoy', pestana: 'hoy', conFecha: true, dibujar: dibujarHoy },
  semana: { titulo: 'Calendario', pestana: 'semana', conSemana: true, dibujar: dibujarSemana },
  asistente: { titulo: 'Asistente', pestana: 'asistente', dibujar: dibujarAsistente },
  estudio: { titulo: 'Estudio', pestana: 'estudio', dibujar: dibujarEstudio },
  materia: { titulo: 'Materia', pestana: 'estudio', dibujar: dibujarMateria },
  simulacro: { titulo: 'Simulacro', pestana: 'estudio', dibujar: dibujarSimulacro },
  mas: { titulo: 'Más', pestana: 'mas', dibujar: dibujarMas },
  entreno: { titulo: 'Entreno', pestana: 'mas', cambiaDia: true, dibujar: dibujarEntreno },
  comidas: { titulo: 'Comidas', pestana: 'mas', cambiaDia: true, dibujar: dibujarComidas },
  suplementos: { titulo: 'Suplementos y ayuno', pestana: 'mas', cambiaDia: true, dibujar: dibujarSuplementos },
  ropa: { titulo: 'Mi ropa', pestana: 'mas', cambiaDia: true, dibujar: dibujarRopa },
  progreso: { titulo: 'Progreso', pestana: 'mas', dibujar: dibujarProgreso },
  piel: { titulo: 'Piel e imagen', pestana: 'mas', dibujar: proxima(8, 'Rutinas de piel y asesora de imagen. Disponible cuando conectes la IA.', { objeto: '🧴' }) },
  gastos: { titulo: 'Gastos', pestana: 'mas', dibujar: dibujarGastos },
  aprender: { titulo: 'Aprender IA', pestana: 'mas', dibujar: dibujarAprender },
  ajustes: { titulo: 'Ajustes', pestana: 'mas', dibujar: dibujarAjustes },
  registro: { titulo: 'Registro privado', pestana: 'mas', cambiaDia: true, dibujar: dibujarRegistro },
};

const PESTANAS = ['hoy', 'semana', 'asistente', 'estudio', 'mas'];
const encabezado = document.getElementById('encabezado');
const contenido = document.getElementById('contenido');
const pestanas = document.getElementById('pestanas');

const rutaActual = () => {
  const ruta = location.hash.slice(1);
  return Object.hasOwn(SECCIONES, ruta) ? ruta : 'hoy';
};

function irAFecha(fecha) {
  estado.fecha = fecha;
  dibujar();
}

// Mantener apretado 3 segundos abre el registro privado.
function tituloApretable(texto) {
  let espera;
  const soltar = () => clearTimeout(espera);
  return el('h1', {
    class: 'apretable',
    onpointerdown: () => {
      soltar();
      espera = setTimeout(() => {
        permitirEntrada();
        location.hash = 'registro';
      }, 3000);
    },
    onpointerup: soltar,
    onpointerleave: soltar,
    onpointercancel: soltar,
    oncontextmenu: (evento) => evento.preventDefault(),
  }, texto);
}

function dibujarEncabezado(ruta, seccion) {
  if (seccion.conFecha) {
    const esHoy = estado.fecha === hoy();
    encabezado.replaceChildren(el('div', { class: 'barra' },
      botonIcono('izquierda', 'Día anterior', () => irAFecha(sumarDias(estado.fecha, -1))),
      el('div', { class: 'fecha' },
        el('h1', {}, esHoy ? 'Hoy' : nombreDelDia(estado.fecha)),
        el('p', { class: 'suave chico' }, esHoy && `${nombreDelDia(estado.fecha)} `, diaYMes(estado.fecha, estado.fecha.slice(0, 4) !== hoy().slice(0, 4)))),
      esHoy
        ? botonIcono(window.tema.esOscuro() ? 'sol' : 'luna', window.tema.esOscuro() ? 'Pasar a modo claro' : 'Pasar a modo nocturno', () => {
          window.tema.elegir(window.tema.esOscuro() ? 'claro' : 'oscuro');
          dibujar();
        })
        : el('button', { type: 'button', class: 'boton', onclick: () => irAFecha(hoy()) }, 'Hoy'),
      botonIcono('derecha', 'Día siguiente', () => irAFecha(sumarDias(estado.fecha, 1)))));
    return;
  }
  if (seccion.conSemana) {
    const porMes = vistaMes();
    const esEsta = porMes ? mesDe(estado.fecha) === mesDe(hoy()) : lunesDe(estado.fecha) === lunesDe(hoy());
    // En otro mes arranca por el día 1; al volver al actual, por hoy.
    const mover = (n) => {
      if (!porMes) return irAFecha(sumarDias(estado.fecha, n * 7));
      const mes = sumarMeses(mesDe(estado.fecha), n);
      return irAFecha(mes === mesDe(hoy()) ? hoy() : `${mes}-01`);
    };
    encabezado.replaceChildren(el('div', { class: 'barra' },
      botonIcono('izquierda', porMes ? 'Mes anterior' : 'Semana anterior', () => mover(-1)),
      el('div', { class: 'fecha' },
        el('h1', {}, seccion.titulo),
        el('p', { class: 'suave chico' }, porMes ? nombreDelMes(mesDe(estado.fecha)) : rangoDeSemana(estado.fecha))),
      !esEsta && el('button', { type: 'button', class: 'boton', onclick: () => irAFecha(hoy()) }, 'Hoy'),
      botonIcono('derecha', porMes ? 'Mes siguiente' : 'Semana siguiente', () => mover(1))));
    return;
  }
  encabezado.replaceChildren(el('div', { class: 'barra' },
    ruta !== seccion.pestana && botonIcono(seccion.cambiaDia ? 'mas' : 'izquierda', `Volver a ${SECCIONES[seccion.pestana].titulo}`, () => { location.hash = seccion.pestana; }),
    ruta === 'ajustes' ? tituloApretable(seccion.titulo) : el('h1', {}, seccion.titulo),
    seccion.cambiaDia && estado.fecha !== hoy() &&
      el('button', { type: 'button', class: 'boton al-final', onclick: () => irAFecha(hoy()) }, 'Hoy')));
  // Las secciones de "Más" que van día por día tienen las flechas en una segunda fila.
  if (seccion.cambiaDia) {
    encabezado.append(el('div', { class: 'barra cambiar-dia' },
      botonIcono('izquierda', 'Día anterior', () => irAFecha(sumarDias(estado.fecha, -1))),
      el('p', {}, `${nombreDelDia(estado.fecha)} ${diaYMes(estado.fecha, false)}`),
      botonIcono('derecha', 'Día siguiente', () => irAFecha(sumarDias(estado.fecha, 1)))));
  }
}

function dibujar() {
  const ruta = rutaActual();
  const seccion = SECCIONES[ruta];
  if (ruta !== 'registro') salirDelRegistro();
  dibujarEncabezado(ruta, seccion);
  pestanas.replaceChildren(...PESTANAS.map((p) =>
    el('button', {
      type: 'button',
      'aria-current': seccion.pestana === p && 'page',
      onclick: () => { location.hash = p; },
    }, el('span', {}, icono(p)), SECCIONES[p].titulo)));
  seccion.dibujar(contenido, irAFecha);
}

// Si la app quedó abierta de un día para el otro, pasa sola al día nuevo.
let ultimoHoy = hoy();
document.addEventListener('visibilitychange', () => {
  if (document.hidden || ultimoHoy === hoy()) return;
  if (estado.fecha === ultimoHoy) estado.fecha = hoy();
  ultimoHoy = hoy();
  dibujar();
});

window.addEventListener('hashchange', () => {
  dibujar();
  window.scrollTo(0, 0);
});

try {
  await abrir();
  await cargar();
  dibujar();
  // Le pide al iPhone que no borre los datos para hacer lugar.
  navigator.storage?.persist?.().catch(() => {});
} catch (error) {
  console.error(error);
  contenido.replaceChildren(tarjeta('No pude abrir tus datos',
    el('p', {}, 'Cerrá la app y volvé a abrirla. Si estás en una ventana privada de Safari, abrila en una ventana común.')));
}

// Modo sin internet. Si hay una versión nueva, avisa y se actualiza cuando vos querés.
if ('serviceWorker' in navigator) {
  const teniaVersion = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register('sw.js').then((registro) => {
    const ofrecer = (nuevo) => avisar('Hay una versión nueva', {
      texto: 'Actualizar',
      hacer: () => nuevo.postMessage('actualizar'),
    });
    if (registro.waiting && teniaVersion) ofrecer(registro.waiting);
    registro.addEventListener('updatefound', () => {
      const nuevo = registro.installing;
      nuevo.addEventListener('statechange', () => {
        if (nuevo.state === 'installed' && teniaVersion) ofrecer(nuevo);
      });
    });
  }).catch(console.error);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (teniaVersion) location.reload();
  });
}