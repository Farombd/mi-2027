// Pestaña Hoy: la semana, el paisaje con Brisa, la rutina y los hábitos del día elegido.
import {
  estado, registroDe, planDe, puntajeDe, rachaHasta, cumplido, META_RACHA,
  alternarPaso, alternarHabito, sumarAHabito, ponerEnHabito, conNombre,
} from '../estado.js';
import { hoy, diaDeSemana, horario, sumarDias, lunesDe, aFecha, diaYMes, DIAS } from '../fechas.js';
import { ENTRENO_POR_DIA } from '../datos-iniciales.js';
import { mesasDe, repasosDe, proximaFechaDeRepaso } from '../estudio.js';
import { pendientesDe, atrasados, listaDePendientes } from '../agenda.js';
import { progresoDe } from '../entreno.js';
import { el, tarjeta, botonIcono, campo, ventana, numero, conAviso, avisar } from '../ui.js';
import { mascota, paisaje, momentoDelDia, casilla, circulo, sello, petalos } from '../dibujos.js';
import { emojiDe, colorDe, pintar } from '../estilo-habitos.js';

let lista = 'rutina'; // qué solapa está abierta: rutina o habitos

const ANIMOS = [
  '¡Qué lindo verte por acá!',
  'Un pasito también es avanzar.',
  'Respirá hondo. Vas bien.',
  'Hoy también cuenta, aunque sea poquito.',
  'Como el río: tranqui, pero siempre para adelante.',
];

/* ---------- Semana ---------- */

function semana(irAFecha) {
  const lunes = lunesDe(estado.fecha);
  return el('div', { class: 'semana', role: 'group', 'aria-label': 'Días de la semana' }, DIAS.map((d, i) => {
    const fecha = sumarDias(lunes, i);
    const elegido = fecha === estado.fecha;
    const { porcentaje } = puntajeDe(fecha);
    return el('button', {
      type: 'button',
      'data-foco': `dia-${i}`,
      'aria-label': `${d.nombre} ${diaYMes(fecha)}, ${porcentaje} %`,
      'aria-current': elegido && 'date',
      onclick: () => irAFecha(fecha),
    },
    elegido && circulo(),
    el('small', {}, d.corto),
    el('b', {}, aFecha(fecha).getDate()),
    el('i', { class: 'gota', style: `--nivel:${porcentaje}%` }));
  }));
}

/* ---------- Paisaje con Brisa ---------- */

// El próximo paso de la rutina que todavía no hiciste.
function loProximo(plan, registro) {
  const ahora = new Date().toTimeString().slice(0, 5);
  return plan.rutina.find((p) => !registro.rutina[p.id] && (p.hasta || p.desde) >= ahora);
}

function comoEsta(porcentaje, proximo, momento, esHoy) {
  if (porcentaje === 100) return { animo: 'feliz', accesorio: 'corona' };
  if (esHoy && momento === 'noche') return { animo: 'dormida', accesorio: 'gorro' };
  const accesorio = { natacion: 'antiparras', gym: 'vincha', estudio: 'lentes' }[proximo?.habito];
  return { animo: porcentaje > META_RACHA ? 'feliz' : 'tranqui', accesorio };
}

function mensaje(porcentaje, proximo, esHoy, esFuturo) {
  if (esFuturo) return 'Este día todavía no llegó. Te muestro lo que viene.';
  if (porcentaje === 100) return '¡Día completo! Disfrutalo, te lo ganaste.';
  if (porcentaje > META_RACHA) return '¡Qué buen día! Estás sumando a tu racha.';
  if (esHoy && proximo && proximo.desde <= new Date().toTimeString().slice(0, 5)) return `Ahora: ${proximo.texto}${proximo.hasta ? `, hasta las ${proximo.hasta.replace(/^0/, '')}` : ''}.`;
  if (esHoy && proximo) return `Lo próximo: ${proximo.texto}, a las ${proximo.desde.replace(/^0/, '')}.`;
  if (porcentaje === 0) return esHoy ? 'Empezá por algo chiquito. Todo suma.' : 'Podés completar este día si querés.';
  return 'Venís muy bien. Cada tilde cuenta.';
}

function saludo(momento) {
  if (momento === 'noche') return '¡Buenas noches!';
  return new Date().getHours() < 13 ? `${conNombre('¡Buen día')}!` : '¡Buenas tardes!';
}

function escena(plan, registro) {
  const { fecha } = estado;
  const esHoy = fecha === hoy();
  const { hechos, total, porcentaje } = puntajeDe(fecha);
  const racha = rachaHasta(fecha);
  const momento = esHoy ? momentoDelDia() : 'dia';
  const proximo = esHoy ? loProximo(plan, registro) : null;
  const texto = el('p', {}, mensaje(porcentaje, proximo, esHoy, fecha > hoy()));

  return el('section', { class: 'escena', 'aria-label': 'Puntaje del día' },
    paisaje(momento),
    el('div', { class: 'globo' }, esHoy && el('h2', {}, saludo(momento)), texto),
    el('button', {
      type: 'button',
      class: 'brisa',
      'aria-label': 'Brisa, tu dragona de río',
      onclick: (evento) => {
        texto.textContent = ANIMOS[Math.floor(Math.random() * ANIMOS.length)];
        const boton = evento.currentTarget;
        boton.classList.remove('salta');
        requestAnimationFrame(() => boton.classList.add('salta'));
      },
    }, mascota(comoEsta(porcentaje, proximo, momento, esHoy))),
    el('div', { class: 'tablero' },
      el('div', { class: 'numeros' },
        el('strong', {}, `${porcentaje} %`),
        el('span', {}, `${hechos} de ${total}`),
        el('span', { class: 'racha' }, `🔥 ${racha} ${racha === 1 ? 'día' : 'días'}`)),
      el('div', { class: 'rio' }, el('i', { style: `width:${porcentaje}%` }))));
}

/* ---------- Tarjetitas ---------- */

// Con "ruta" se puede tocar y te lleva a esa sección; sin ruta, está por llegar.
const tarjetita = (color, emoji, titulo, texto, ruta) =>
  el(ruta ? 'button' : 'div', {
    type: ruta && 'button',
    class: `tarjetita${ruta ? '' : ' pronto'}`,
    style: pintar(color),
    onclick: ruta && (() => { location.hash = ruta; }),
  },
    el('span', { 'aria-hidden': 'true' }, emoji), el('small', {}, titulo), el('b', {}, texto));

function textoRepaso(fecha) {
  const cuantos = repasosDe(fecha).length;
  if (cuantos) return cuantos === 1 ? '1 unidad' : `${cuantos} unidades`;
  const proxima = proximaFechaDeRepaso();
  return fecha === hoy() && proxima ? `El próximo: ${diaYMes(proxima, false)}` : 'Nada por ahora';
}

/* ---------- Filas ---------- */

function filaTilde({ foco, cosa, lugar, texto, detalle, hecho, bloqueado, onclick }) {
  return el('li', { style: pintar(colorDe(cosa, lugar)) }, el('button', {
    type: 'button',
    class: `fila${hecho ? ' hecho' : ''}`,
    role: 'checkbox',
    'aria-checked': String(Boolean(hecho)),
    disabled: bloqueado,
    'data-foco': foco,
    onclick,
  },
  el('span', { class: 'emoji', 'aria-hidden': 'true' }, emojiDe(cosa)),
  el('span', { class: 'texto' }, detalle && el('small', {}, detalle), texto),
  casilla()));
}

// Para escribir la cantidad directo, por ejemplo 7,5 horas de sueño.
function escribirCantidad(habito, valor, alElegir) {
  const cantidad = el('input', { type: 'number', inputmode: 'decimal', step: 'any', min: 0, value: valor || '' });
  ventana({
    titulo: habito.nombre,
    contenido: [campo(`Cantidad (${habito.unidad || 'total'})`, cantidad)],
    alGuardar: () => {
      if (cantidad.validity.badInput || Number(cantidad.value) < 0) return 'Escribí un número, por ejemplo 7,5.';
      alElegir(Number(cantidad.value));
    },
  });
}

function medidor(habito, valor) {
  if (habito.paso === 1 && Number.isInteger(habito.meta) && habito.meta <= 10) {
    return el('span', { class: 'gotitas' }, Array.from({ length: habito.meta }, (_, i) =>
      el('i', { class: i < valor && 'llena' })));
  }
  return el('span', { class: 'medidor' }, el('i', { style: `width:${Math.min(100, (valor / habito.meta) * 100)}%` }));
}

function filaContador({ habito, lugar, valor, hecho, bloqueado, sumar, poner }) {
  return el('li', { class: `fila${hecho ? ' hecho' : ''}`, style: pintar(colorDe(habito, lugar)) },
    el('button', {
      type: 'button',
      class: 'fila',
      disabled: bloqueado,
      'data-foco': `valor-${habito.id}`,
      onclick: () => escribirCantidad(habito, valor, poner),
    },
    el('span', { class: 'emoji', 'aria-hidden': 'true' }, emojiDe(habito)),
    el('span', { class: 'texto' }, habito.nombre,
      el('small', {}, `${numero(valor)} de ${numero(habito.meta)} ${habito.unidad}${hecho ? ' ✓' : ''}`),
      medidor(habito, valor))),
    el('span', { class: 'contador' },
      botonIcono('restar', `Restar en ${habito.nombre}`, () => sumar(-1),
        { disabled: bloqueado || valor === 0, 'data-foco': `menos-${habito.id}` }),
      botonIcono('sumar', `Sumar en ${habito.nombre}`, () => sumar(1),
        { disabled: bloqueado, 'data-foco': `mas-${habito.id}` })));
}

/* ---------- Agenda del día ---------- */

function agendaDelDia(fecha, alCambiar) {
  const viejos = fecha === hoy() ? atrasados() : [];
  const delDia = pendientesDe(fecha);
  const mesas = mesasDe(fecha);
  if (!viejos.length && !delDia.length && !mesas.length) return null;
  return tarjeta('📌 Agenda',
    mesas.map((m) => el('p', { class: 'mesa-hoy' }, `🎓 Mesa de ${m}. ¡Vos podés!`)),
    delDia.length > 0 && listaDePendientes(delDia, alCambiar),
    viejos.length > 0 && [el('h3', {}, 'Quedaron de antes'), listaDePendientes(viejos, alCambiar, true)]);
}

/* ---------- Pantalla ---------- */

export function dibujarHoy(contenedor, irAFecha) {
  const { fecha } = estado;
  const registro = registroDe(fecha);
  const plan = planDe(fecha);
  const { porcentaje } = puntajeDe(fecha);
  const bloqueado = fecha > hoy();
  const buscar = (foco) => contenedor.querySelector(`[data-foco="${CSS.escape(foco)}"]`);

  const redibujar = () => {
    const foco = document.activeElement?.dataset.foco;
    dibujarHoy(contenedor, irAFecha);
    if (foco) buscar(foco)?.focus({ preventScroll: true });
  };

  // Guarda el cambio, vuelve a dibujar y festeja si corresponde.
  const cambiar = (promesa, foco) => {
    redibujar();
    if (foco) buscar(foco)?.classList.add('recien');
    const ahora = puntajeDe(fecha).porcentaje;
    if (ahora === 100 && porcentaje < 100) petalos();
    else if (ahora > META_RACHA && porcentaje <= META_RACHA) avisar('🔥 ¡Este día ya suma a tu racha!');
    conAviso(promesa);
  };

  const hechosRutina = plan.rutina.filter((p) => registro.rutina[p.id]).length;
  const hechosHabitos = plan.habitos.filter((h) => cumplido(h, registro)).length;
  const solapa = (id, nombre, hechos, total) => el('button', {
    type: 'button',
    role: 'tab',
    id: `solapa-${id}`,
    'aria-selected': String(lista === id),
    'aria-controls': 'lista-del-dia',
    'data-foco': `solapa-${id}`,
    onclick: () => { lista = id; redibujar(); },
  }, nombre, el('small', {}, `${hechos}/${total}`));

  const pasos = () => plan.rutina.map((paso, lugar) => filaTilde({
    foco: `paso-${paso.id}`,
    cosa: paso,
    lugar,
    texto: paso.texto,
    detalle: horario(paso),
    hecho: registro.rutina[paso.id],
    bloqueado,
    onclick: () => cambiar(alternarPaso(fecha, paso), `paso-${paso.id}`),
  }));

  const habitos = () => plan.habitos.map((habito, lugar) => (habito.tipo === 'contar'
    ? filaContador({
      habito,
      lugar,
      valor: registro.habitos[habito.id] || 0,
      hecho: cumplido(habito, registro),
      bloqueado,
      sumar: (direccion) => cambiar(sumarAHabito(fecha, habito, direccion)),
      poner: (cantidad) => cambiar(ponerEnHabito(fecha, habito, cantidad)),
    })
    : filaTilde({
      foco: `habito-${habito.id}`,
      cosa: habito,
      lugar,
      texto: habito.nombre,
      hecho: cumplido(habito, registro),
      bloqueado,
      onclick: () => cambiar(alternarHabito(fecha, habito), `habito-${habito.id}`),
    })));

  const filas = lista === 'rutina' ? pasos() : habitos();
  const faltan = pendientesDe(fecha).filter((p) => !p.hecho).length;
  const entreno = progresoDe(fecha);
  const cambioAgenda = (foco) => {
    redibujar();
    if (foco) buscar(foco)?.closest('li').classList.add('recien');
  };

  contenedor.replaceChildren(...[
    semana(irAFecha),
    escena(plan, registro),
    agendaDelDia(fecha, cambioAgenda),
    el('div', { class: 'cuaderno' },
      el('div', { class: 'solapas', role: 'tablist', 'aria-label': 'Listas del día' },
        solapa('rutina', 'Mi rutina', hechosRutina, plan.rutina.length),
        solapa('habitos', 'Hábitos', hechosHabitos, plan.habitos.length)),
      el('div', { class: 'hoja', role: 'tabpanel', id: 'lista-del-dia', 'aria-labelledby': `solapa-${lista}` },
        filas.length
          ? el('ul', { class: 'lista' }, filas)
          : el('p', { class: 'suave' }, 'No hay nada para este día. Podés sumarlo desde Ajustes.'),
        porcentaje === 100 && sello())),
    el('div', { class: 'tarjetitas' },
      tarjetita('orquidea', diaDeSemana(fecha) === 0 ? '🌿' : '🏋️‍♀️', entreno.listos ? `Entreno ${entreno.listos}/${entreno.total}` : 'Entreno', ENTRENO_POR_DIA[diaDeSemana(fecha)], 'entreno'),
      tarjetita('violeta', '🧠', 'Repaso', textoRepaso(fecha), 'estudio'),
      tarjetita('celeste', '📌', 'Agenda', faltan ? `${faltan} ${faltan === 1 ? 'pendiente' : 'pendientes'}` : 'Anotar algo', 'asistente')),
  ].filter(Boolean));
}
