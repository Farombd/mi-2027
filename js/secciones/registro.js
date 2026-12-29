// Registro privado: un diario sin juicios, protegido con PIN.
import { estado } from '../estado.js';
import { hoy, lunesDe, sumarDias } from '../fechas.js';
import { pinValido, existe, contenido, ponerPin, abrirCofre, guardarCofre, cerrarCofre, borrarCofre } from '../cofre.js';
import { el, tarjeta, campo, ventana, botonIcono, numero, conAviso } from '../ui.js';
import { pintar } from '../estilo-habitos.js';

const CANNABIS = [
  { id: 'finos', nombre: 'Porros finos' },
  { id: 'gruesos', nombre: 'Porros gruesos' },
  { id: 'pitadas', nombre: 'Pitadas (aprox.)' },
];
const ALCOHOL = [
  { id: 'cerveza', nombre: 'Cerveza' },
  { id: 'vino', nombre: 'Vino' },
  { id: 'fernet', nombre: 'Fernet o tragos' },
  { id: 'shots', nombre: 'Shots' },
];
const ANIMOS = ['Tranqui', 'Alegre', 'En compañía', 'Con cansancio', 'Con ansiedad', 'Triste', 'Con aburrimiento', 'Con bronca'];

let permitido = false; // solo se entra manteniendo apretado el título de Ajustes
export const permitirEntrada = () => { permitido = true; };

export function salirDelRegistro() {
  permitido = false;
  cerrarCofre();
}

/* ---------- PIN ---------- */

const entradaPin = () => el('input', {
  type: 'text', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 4, autocomplete: 'off', class: 'pin',
});

function elegirPin(titulo, alListo) {
  const [uno, dos] = [entradaPin(), entradaPin()];
  ventana({
    titulo,
    contenido: [
      campo('PIN de 4 números', uno),
      campo('Repetilo', dos),
      el('p', { class: 'suave chico separado' }, 'Que no sea el del celular. Si te lo olvidás, no hay forma de recuperar lo guardado.'),
    ],
    alGuardar: async () => {
      if (!pinValido(uno.value)) return 'Tienen que ser 4 números.';
      if (uno.value !== dos.value) return 'No coinciden. Escribilos otra vez.';
      await conAviso(ponerPin(uno.value), 'PIN guardado');
      alListo();
    },
  });
}

function pantallaPin(contenedor, redibujar) {
  if (!existe()) {
    contenedor.replaceChildren(tarjeta('Un lugar solo tuyo',
      el('p', {}, 'Elegí un PIN para empezar. Lo que anotes acá se guarda cifrado en este dispositivo y no aparece en ninguna otra parte de la app.'),
      el('button', { type: 'button', class: 'boton ancho', onclick: () => elegirPin('Crear PIN', redibujar) }, 'Crear PIN')));
    return;
  }
  const pin = entradaPin();
  const error = el('p', { class: 'error', role: 'alert' });
  let probando = false;
  const probar = async () => {
    if (probando || !pinValido(pin.value)) return;
    probando = true;
    error.textContent = '';
    const problema = await abrirCofre(pin.value);
    probando = false;
    if (!pin.isConnected) { cerrarCofre(); return; } // te fuiste mientras abría
    if (!problema) { redibujar(); return; }
    error.textContent = problema;
    pin.value = '';
    pin.focus();
  };
  pin.addEventListener('input', probar);
  contenedor.replaceChildren(tarjeta('',
    campo('Tu PIN', pin),
    error,
    el('button', {
      type: 'button',
      class: 'boton secundario ancho',
      onclick: () => ventana({
        titulo: '¿Empezar de cero?',
        contenido: [el('p', {}, 'Sin el PIN no se puede leer lo guardado. Podés borrar este registro y crear uno nuevo. El resto de la app no cambia.')],
        guardar: 'Borrar el registro',
        alGuardar: async () => { await conAviso(borrarCofre(), 'Registro borrado'); redibujar(); },
      }),
    }, 'Olvidé mi PIN')));
  pin.focus();
}

/* ---------- Registro del día ---------- */

const vacio = () => ({ cannabis: {}, alcohol: {}, animos: [], nota: '' });
const registroDe = (fecha) => ({ ...vacio(), ...contenido().registros[fecha] });

const hubo = (grupo) => Object.values(grupo).some(Boolean);
const estaVacio = (r) => !hubo(r.cannabis) && !hubo(r.alcohol) && !r.animos.length && !r.nota;

function poner(fecha, registro) {
  if (estaVacio(registro)) delete contenido().registros[fecha];
  else contenido().registros[fecha] = registro;
  return conAviso(guardarCofre());
}

function contador({ nombre, valor, bloqueado, foco, alCambiar }) {
  return el('li', { class: 'fila', style: pintar('lavanda') },
    el('span', { class: 'texto' }, nombre),
    el('span', { class: 'contador' },
      botonIcono('restar', `Restar en ${nombre}`, () => alCambiar(Math.max(0, valor - 1)), { disabled: bloqueado || !valor, 'data-foco': `menos-${foco}` }),
      el('b', { class: 'cuantos' }, numero(valor)),
      botonIcono('sumar', `Sumar en ${nombre}`, () => alCambiar(valor + 1), { disabled: bloqueado, 'data-foco': `mas-${foco}` })));
}

const boton = (texto, elegido, bloqueado, onclick) => el('button', {
  type: 'button', 'aria-pressed': String(elegido), disabled: bloqueado, 'data-foco': `op-${texto}`, onclick,
}, texto);

function delDia(fecha, redibujar) {
  const registro = registroDe(fecha);
  const bloqueado = fecha > hoy();
  const cambiar = (cambio) => { poner(fecha, { ...registroDe(fecha), ...cambio }); redibujar(); };
  const grupo = (nombre, tipos) => el('ul', { class: 'lista' }, tipos.map(({ id, nombre: texto }) => contador({
    nombre: texto,
    valor: registro[nombre][id] ?? 0,
    bloqueado,
    foco: id,
    alCambiar: (valor) => cambiar({ [nombre]: { ...registro[nombre], [id]: valor } }),
  })));
  const nota = el('textarea', {
    rows: 3,
    disabled: bloqueado,
    placeholder: 'Lo que quieras contar',
    // Sin redibujar, para no perder el cursor mientras escribís.
    oninput: ({ target }) => poner(fecha, { ...registroDe(fecha), nota: target.value }),
  });
  nota.value = registro.nota;

  return [
    tarjeta('Cannabis', grupo('cannabis', CANNABIS),
      el('div', { class: 'elegir' }, boton('No sé cuánto', Boolean(registro.cannabis.noSe), bloqueado,
        () => cambiar({ cannabis: { ...registro.cannabis, noSe: !registro.cannabis.noSe } })))),
    tarjeta('Alcohol', grupo('alcohol', ALCOHOL)),
    tarjeta('Cómo me sentía',
      el('div', { class: 'elegir' }, ANIMOS.map((a) => boton(a, registro.animos.includes(a), bloqueado, () => cambiar({
        animos: registro.animos.includes(a) ? registro.animos.filter((x) => x !== a) : [...registro.animos, a],
      })))),
      campo('Nota', nota)),
  ];
}

/* ---------- Semana, meta y cuidado ---------- */

const GRUPOS = [['cannabis', 'Cannabis', CANNABIS], ['alcohol', 'Alcohol', ALCOHOL]];

function resumen(fecha, redibujar) {
  const lunes = lunesDe(fecha);
  const semana = Array.from({ length: 7 }, (_, i) => registroDe(sumarDias(lunes, i)));
  const dias = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;
  const limite = (n) => (n ? `hasta ${dias(n)}` : 'ningún día');

  const filas = GRUPOS.map(([id, nombre, tipos]) => {
    const cuantos = semana.filter((r) => hubo(r[id])).length;
    const detalle = tipos
      .map((t) => [t.nombre, semana.reduce((suma, r) => suma + (r[id][t.id] ?? 0), 0)])
      .filter(([, total]) => total).map(([texto, total]) => `${texto}: ${numero(total)}`);
    const sinSaber = semana.filter((r) => r[id].noSe).length;
    if (sinSaber) detalle.push(`No sé: ${dias(sinSaber)}`);
    const meta = contenido().metas[id];
    return el('div', { class: 'resumen-privado' },
      el('p', {}, el('b', {}, nombre), `: ${dias(cuantos)} de la semana`),
      detalle.length > 0 && el('small', {}, detalle.join(' · ')),
      Number.isInteger(meta) && el('small', {}, cuantos <= meta
        ? `Tu meta: ${limite(meta)}. Vas dentro de lo que elegiste 💜`
        : `Tu meta: ${limite(meta)}. Esta semana fue distinta, y está bien. La próxima arranca de cero.`));
  });

  const selectorMeta = (id) => el('select', {
    onchange: ({ target }) => {
      if (target.value === '') delete contenido().metas[id];
      else contenido().metas[id] = Number(target.value);
      conAviso(guardarCofre());
      redibujar();
    },
  }, el('option', { value: '' }, 'Sin meta'), Array.from({ length: 8 }, (_, n) =>
    el('option', { value: n, selected: contenido().metas[id] === n }, limite(n))));

  return tarjeta('Mi semana', filas,
    el('details', {},
      el('summary', {}, 'Mi meta (opcional)'),
      el('p', { class: 'suave chico' }, 'La elegís vos y la cambiás cuando quieras: máximo de días por semana.'),
      el('div', { class: 'dos' }, GRUPOS.map(([id, nombre]) => campo(nombre, selectorMeta(id))))));
}

function cuidado(registro, fecha) {
  const recordar = fecha === hoy() && (hubo(registro.cannabis) || hubo(registro.alcohol));
  return tarjeta('💜 Para cuidarte',
    recordar && el('p', { class: 'mesa-hoy' }, 'Por hoy dejá la pileta y el gym para otro momento.'),
    el('ul', { class: 'consejos', style: pintar('flor') },
      el('li', {}, 'No nades ni entrenes después de tomar o fumar.'),
      el('li', {}, 'Los dos empeoran el sueño, aunque parezca que ayudan a dormir.'),
      el('li', {}, 'Si querés bajar o hablarlo con alguien: Línea 141 de SEDRONAR, gratuita y anónima.')),
    el('a', { class: 'boton secundario enlace', href: 'tel:141' }, 'Llamar al 141'));
}

/* ---------- Pantalla ---------- */

export function dibujarRegistro(contenedor) {
  if (!permitido) {
    location.replace('#hoy');
    return;
  }
  const redibujar = () => {
    if (location.hash !== '#registro') return;
    const foco = document.activeElement?.dataset.foco;
    // Los desplegables quedan como estaban.
    const abierto = contenedor.querySelector('details')?.open;
    dibujarRegistro(contenedor);
    if (abierto) contenedor.querySelector('details').open = true;
    if (foco) contenedor.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
  };
  if (!contenido()) {
    pantallaPin(contenedor, redibujar);
    return;
  }
  const { fecha } = estado;
  contenedor.replaceChildren(
    el('p', { class: 'suave' }, fecha > hoy() ? 'Este día todavía no llegó.' : 'Sin juicios: esto es para conocerte mejor. Se guarda solo.'),
    ...delDia(fecha, redibujar),
    resumen(fecha, redibujar),
    cuidado(registroDe(fecha), fecha),
    el('button', { type: 'button', class: 'boton secundario', onclick: () => elegirPin('Cambiar PIN', redibujar) }, 'Cambiar PIN'));
}

// Al salir de la app o cambiar de pantalla, se cierra solo.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || location.hash !== '#registro') return;
  document.querySelectorAll('dialog').forEach((d) => d.close());
  document.getElementById('contenido').replaceChildren();
  salirDelRegistro();
  location.replace('#hoy');
});
