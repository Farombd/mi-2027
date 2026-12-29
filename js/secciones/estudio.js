// Pestaña Estudio: hoy toca repasar, unidades nuevas y las mesas. Y la pantalla de cada materia.
import { estado } from '../estado.js';
import { hoy, sumarDias, diasEntre, diaYMes, nombreDelDia } from '../fechas.js';
import {
  NIVELES, materias, porRendir, guardarMateria, borrarMateria, leerUnidades, guardarUnidad,
  nivelDe, marcaDeHoy, marcar, proximoRepaso, repasosDe, proximaFechaDeRepaso, planDeNuevas,
} from '../estudio.js';
import { prepararSimulacro } from './simulacro.js';
import { el, tarjeta, campo, ventana, conAviso, avisar } from '../ui.js';
import { mascota, paisaje, momentoDelDia } from '../dibujos.js';
import { COLORES, pintar } from '../estilo-habitos.js';

let abierta = null; // qué materia estás mirando
const abiertas = new Set(); // qué unidades dejaste desplegadas

export function cuentaRegresiva(fecha) {
  const dias = diasEntre(hoy(), fecha);
  if (dias < 0) return 'Ya pasó';
  if (dias === 0) return '¡Es hoy!';
  return dias === 1 ? '¡Es mañana!' : `Faltan ${dias} días`;
}

const areaDeTexto = (valor, filas, ejemplo) => {
  const area = el('textarea', { rows: filas, placeholder: ejemplo });
  area.value = valor;
  return area;
};

const casillaDe = (texto, marcada) => {
  const control = el('input', { type: 'checkbox', checked: marcada });
  return { control, nodo: el('label', { class: 'opcion' }, control, el('span', {}, texto)) };
};

const escena = (titulo, texto, opciones, ...tablero) => el('section', { class: 'escena' },
  paisaje(momentoDelDia()),
  el('div', { class: 'globo' }, titulo && el('h2', {}, titulo), el('p', {}, texto)),
  el('div', { class: 'brisa' }, mascota({ accesorio: 'lentes', objeto: '📚', ...opciones })),
  tablero.length > 0 && el('div', { class: 'tablero' }, tablero));

/* ---------- Ventanas ---------- */

function editarMateria(materia, alCambiar) {
  const nombre = el('input', { type: 'text', value: materia?.nombre ?? '', maxlength: 80, autocomplete: 'off' });
  const fecha = el('input', { type: 'date', value: materia?.fecha ?? '' });
  const preliminar = casillaDe('Tiene preliminar', materia?.preliminar);
  const practica = casillaDe('Tiene parte práctica (ejercicios)', materia?.practica);
  ventana({
    titulo: materia ? 'Editar materia' : 'Nueva materia',
    contenido: [campo('Nombre', nombre), campo('Día de la mesa', fecha), preliminar.nodo, practica.nodo],
    alGuardar: async () => {
      if (!nombre.value.trim()) return 'Escribí el nombre de la materia.';
      if (!fecha.value) return 'Elegí el día de la mesa.';
      await conAviso(guardarMateria({
        ...(materia ?? { id: crypto.randomUUID(), unidades: [] }),
        nombre: nombre.value.trim(),
        fecha: fecha.value,
        preliminar: preliminar.control.checked,
        practica: practica.control.checked,
      }), 'Materia guardada 💜');
      alCambiar();
    },
    borrar: materia && {
      texto: 'Borrar materia',
      hacer: () => ventana({
        titulo: `¿Borrar ${materia.nombre}?`,
        contenido: [el('p', {}, 'Se borran también sus unidades, apuntes y repasos. No se puede recuperar.')],
        guardar: 'Borrar',
        alGuardar: async () => {
          await conAviso(borrarMateria(materia.id), 'Materia borrada');
          location.hash = 'estudio';
        },
      }),
    },
  });
}

function agregarUnidades(materia, alCambiar) {
  const lista = areaDeTexto('', 8, 'Unidad 1: Introducción\nUnidad 2: …');
  ventana({
    titulo: 'Agregar unidades',
    contenido: [
      campo('Una por renglón', lista),
      el('p', { class: 'suave chico separado' }, 'Podés pegar la lista del programa. Que la IA la arme sola desde el texto o una foto: disponible cuando conectes la IA.'),
    ],
    alGuardar: async () => {
      const nuevas = leerUnidades(lista.value, materia.unidades);
      if (!nuevas.length) return lista.value.trim() ? 'Esas unidades ya están.' : 'Escribí al menos una unidad.';
      await conAviso(guardarMateria({ ...materia, unidades: [...materia.unidades, ...nuevas] }),
        nuevas.length === 1 ? 'Sumaste 1 unidad' : `Sumaste ${nuevas.length} unidades`);
      alCambiar();
    },
  });
}

function editarUnidad(materia, unidad, alCambiar) {
  const nombre = el('input', { type: 'text', value: unidad.nombre, maxlength: 200, autocomplete: 'off' });
  const apuntes = areaDeTexto(unidad.apuntes, 9, 'Tus ideas clave, fórmulas, preguntas que te pueden hacer…');
  ventana({
    titulo: 'Editar unidad',
    contenido: [
      campo('Nombre', nombre),
      campo('Mis apuntes', apuntes),
      el('p', { class: 'suave chico separado' }, 'Ideas clave y preguntas de mesa armadas por la IA: disponible cuando conectes la IA.'),
    ],
    alGuardar: async () => {
      if (!nombre.value.trim()) return 'Escribí el nombre de la unidad.';
      await conAviso(guardarUnidad(materia, { ...unidad, nombre: nombre.value.trim(), apuntes: apuntes.value.trim() }), 'Guardado 💜');
      alCambiar();
    },
    borrar: {
      texto: 'Borrar unidad',
      hacer: () => ventana({
        titulo: '¿Borrar esta unidad?',
        contenido: [el('p', {}, `“${unidad.nombre}”, con sus apuntes y repasos. No se puede recuperar.`)],
        guardar: 'Borrar',
        alGuardar: async () => {
          await conAviso(guardarMateria({ ...materia, unidades: materia.unidades.filter((u) => u.id !== unidad.id) }), 'Unidad borrada');
          alCambiar();
        },
      }),
    },
  });
}

/* ---------- Unidades ---------- */

function cuandoVuelve(materia, unidad) {
  const fecha = proximoRepaso(materia, unidad);
  if (!fecha) return '';
  if (fecha <= hoy()) return 'toca hoy';
  if (fecha === sumarDias(hoy(), 1)) return 'vuelve mañana';
  return `vuelve el ${nombreDelDia(fecha)} ${diaYMes(fecha, false)}`;
}

// Los tres botones para decir cómo te salió. Los usa también el simulacro.
export function botonesDeNivel(elegido, alElegir) {
  return el('div', { class: 'niveles', role: 'group', 'aria-label': 'Cómo te salió' }, NIVELES.map((n, nivel) =>
    el('button', {
      type: 'button',
      style: pintar(n.color),
      'aria-pressed': String(elegido === nivel),
      'data-foco': `nivel-${nivel}`,
      onclick: () => alElegir(nivel),
    }, el('span', { 'aria-hidden': 'true' }, n.emoji), n.nombre)));
}

function filaUnidad({ materia, unidad, conMateria, alCambiar }) {
  const nivel = nivelDe(unidad);
  const vuelve = cuandoVuelve(materia, unidad);
  const detalle = [
    conMateria && materia.nombre,
    nivel === null ? 'Nueva' : NIVELES[nivel].nombre,
    vuelve,
  ].filter(Boolean).join(' · ');

  return el('li', { style: pintar(nivel === null ? 'lavanda' : NIVELES[nivel].color), 'data-unidad': unidad.id },
    el('details', {
      class: 'unidad',
      open: abiertas.has(unidad.id),
      ontoggle: ({ target }) => { if (target.open) abiertas.add(unidad.id); else abiertas.delete(unidad.id); },
    },
    el('summary', { class: 'fila' },
      el('span', { class: 'emoji', 'aria-hidden': 'true' }, nivel === null ? '🥚' : NIVELES[nivel].emoji),
      el('span', { class: 'texto' }, unidad.nombre, el('small', {}, detalle))),
    unidad.apuntes && el('p', { class: 'apuntes' }, unidad.apuntes),
    el('p', { class: 'chico' }, 'Explicala en voz alta, como en la mesa. ¿Cómo te salió?'),
    botonesDeNivel(marcaDeHoy(unidad), async (elegido) => {
      const saca = marcaDeHoy(unidad) === elegido;
      const promesa = marcar(materia, unidad, elegido);
      const nueva = estado.materias.get(materia.id);
      const cuando = cuandoVuelve(nueva, nueva.unidades.find((u) => u.id === unidad.id));
      alCambiar(unidad.id, elegido);
      const texto = saca ? 'Marca quitada'
        : `${NIVELES[elegido].emoji} ¡Bien por practicar!${cuando ? ` Esta unidad ${cuando}.` : ''}`;
      await conAviso(promesa, texto);
    }),
    el('button', { type: 'button', class: 'boton secundario', onclick: () => editarUnidad(materia, unidad, alCambiar) },
      unidad.apuntes ? 'Editar y ver apuntes' : 'Editar o sumar apuntes')));
}

const listaDeUnidades = (pares, conMateria, alCambiar) => el('ul', { class: 'lista' }, pares.map(({ materia, unidad }) =>
  filaUnidad({ materia, unidad, conMateria, alCambiar })));

// Vuelve a dibujar sin perder el lugar ni el foco.
const redibujador = (contenedor, dibujar) => (unidad, nivel) => {
  dibujar(contenedor);
  if (nivel !== undefined) {
    contenedor.querySelector(`[data-unidad="${unidad}"] [data-foco="nivel-${nivel}"]`)?.focus({ preventScroll: true });
  }
};

/* ---------- Pantalla principal ---------- */

function tarjetaRepasos(alCambiar) {
  const pares = repasosDe(hoy());
  const proxima = proximaFechaDeRepaso();
  return tarjeta('🧠 Hoy toca repasar', pares.length
    ? listaDeUnidades(pares, true, alCambiar)
    : el('p', { class: 'suave' }, proxima
      ? `Nada por hoy. El próximo es el ${nombreDelDia(proxima)} ${diaYMes(proxima, false)}.`
      : 'Cuando marques cómo te salió una unidad, acá te aviso cuándo volver a verla.'));
}

function tarjetaNuevas(alCambiar) {
  const plan = planDeNuevas();
  const total = plan.porDia;
  if (!total && !plan.justas.length) return null;
  const ritmo = plan.cadaCuantos > 1
    ? `Con 1 unidad nueva cada ${plan.cadaCuantos} días`
    : `Con ${total} ${total === 1 ? 'unidad nueva' : 'unidades nuevas'} por día`;
  const paraHoy = plan.sugeridas.length
    ? listaDeUnidades(plan.sugeridas, true, alCambiar)
    : el('p', { class: 'aclaracion' }, plan.vistasHoy ? '¡Listo lo nuevo de hoy! 🌸' : 'Hoy no hace falta ver nada nuevo. Podés repasar o descansar.');
  return tarjeta('✨ Para ver por primera vez',
    total > 0 && [el('p', {}, `${ritmo} llegás a todo lo que cargaste, con la última semana libre para repasar.`), paraHoy],
    plan.justas.map(({ materia, faltan }) => el('p', { class: 'mesa-hoy separado' },
      `${materia.nombre}: ya estás en la última semana y ${faltan === 1 ? 'queda 1 unidad' : `quedan ${faltan} unidades`} sin ver. Elegí lo más importante, y lo que llegues suma.`)));
}

const abrirMateria = (materia) => {
  abierta = materia.id;
  location.hash = 'materia';
};

function filaMateria(materia, lugar) {
  const total = materia.unidades.length;
  const vistas = materia.unidades.filter((u) => u.repasos.length).length;
  return el('li', { style: pintar(COLORES[lugar % COLORES.length]) }, el('button', {
    type: 'button',
    class: 'fila',
    onclick: () => abrirMateria(materia),
  },
  el('span', { class: 'cuanto', 'aria-hidden': 'true' },
    materia.fecha < hoy() ? '✓' : el('b', {}, diasEntre(hoy(), materia.fecha)),
    materia.fecha >= hoy() && el('small', {}, diasEntre(hoy(), materia.fecha) === 1 ? 'día' : 'días')),
  el('span', { class: 'texto' }, materia.nombre,
    el('small', {}, `${nombreDelDia(materia.fecha)} ${diaYMes(materia.fecha, false)}${materia.preliminar ? ' · con preliminar' : ''}`),
    el('small', {}, total ? `${vistas} de ${total} unidades vistas` : 'Todavía sin unidades'),
    total > 0 && el('span', { class: 'medidor' }, el('i', { style: `width:${(vistas / total) * 100}%` })))));
}

export function dibujarEstudio(contenedor) {
  const alCambiar = redibujador(contenedor, dibujarEstudio);
  const proximas = porRendir();
  const pasadas = materias().filter((m) => m.fecha < hoy());
  const primera = proximas[0];
  const mismaFecha = proximas.filter((m) => m.fecha === primera?.fecha);
  const sinUnidades = !materias().some((m) => m.unidades.length);

  contenedor.replaceChildren(...[
    primera
      ? escena(cuentaRegresiva(primera.fecha), sinUnidades
        ? 'Abrí una materia y cargá sus unidades. Yo te armo los repasos.'
        : 'Un ratito por día y llegás tranqui. ¡Vos podés!', {},
      el('div', { class: 'numeros' }, el('span', {}, `Próxima mesa: ${mismaFecha.map((m) => m.nombre).join(' y ')}`)))
      : escena('', 'No hay mesas por delante. Cuando tengas una fecha, sumala acá.', { animo: 'feliz' }),
    !sinUnidades && tarjetaRepasos(alCambiar),
    !sinUnidades && tarjetaNuevas(alCambiar),
    el('button', { type: 'button', class: 'boton', onclick: () => { prepararSimulacro(null); location.hash = 'simulacro'; } }, '🎱 Simulacro de bolillero'),
    tarjeta('🎓 Mis mesas',
      proximas.length > 0 && el('ul', { class: 'lista' }, proximas.map(filaMateria)),
      el('button', { type: 'button', class: 'boton secundario ancho', onclick: () => editarMateria(null, alCambiar) }, 'Agregar materia'),
      pasadas.length > 0 && el('details', {},
        el('summary', {}, 'Mesas que ya pasaron'),
        el('p', { class: 'suave chico' }, 'Si la rendís en otra fecha, abrila y cambiale el día.'),
        el('ul', { class: 'lista' }, pasadas.map(filaMateria)))),
  ].filter(Boolean));
}

/* ---------- Pantalla de una materia ---------- */

export function dibujarMateria(contenedor) {
  const materia = estado.materias.get(abierta);
  if (!materia) {
    location.replace('#estudio');
    return;
  }
  const alCambiar = redibujador(contenedor, dibujarMateria);
  const { unidades } = materia;
  const vistas = unidades.filter((u) => u.repasos.length).length;
  const firmes = unidades.filter((u) => nivelDe(u) === 2).length;

  contenedor.replaceChildren(
    escena(materia.nombre, `${cuentaRegresiva(materia.fecha)}${materia.fecha > hoy() ? ` para el ${diaYMes(materia.fecha, false)}` : ''}.`,
      { animo: unidades.length && firmes === unidades.length ? 'feliz' : 'tranqui' },
      el('div', { class: 'numeros' },
        el('strong', {}, `${vistas} de ${unidades.length}`),
        el('span', {}, 'vistas'),
        el('span', { class: 'racha' }, `🌸 ${firmes}`)),
      el('div', { class: 'rio' }, el('i', { style: `width:${unidades.length ? (vistas / unidades.length) * 100 : 0}%` })),
      (materia.preliminar || materia.practica) && el('p', { class: 'chico' },
        [materia.preliminar && 'Con preliminar', materia.practica && 'Con parte práctica'].filter(Boolean).join(' · '))),
    tarjeta('Unidades',
      unidades.length
        ? listaDeUnidades(unidades.map((unidad) => ({ materia, unidad })), false, alCambiar)
        : el('p', { class: 'suave' }, 'Cargá las unidades del programa para empezar.'),
      el('button', { type: 'button', class: 'boton ancho', onclick: () => agregarUnidades(materia, alCambiar) }, 'Agregar unidades')),
    el('div', { class: 'botones' },
      el('button', {
        type: 'button',
        class: 'boton secundario',
        onclick: () => {
          if (unidades.length < 2) { avisar('Para el simulacro hacen falta al menos 2 unidades.'); return; }
          prepararSimulacro(materia.id);
          location.hash = 'simulacro';
        },
      }, '🎱 Simulacro'),
      el('button', { type: 'button', class: 'boton secundario', onclick: () => editarMateria(materia, alCambiar) }, 'Editar materia')));
}
