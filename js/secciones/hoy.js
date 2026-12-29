// Pestaña Hoy: la semana, el paisaje con Brisa, la rutina y los hábitos del día elegido.
import {
  estado, registroDe, planDe, puntajeDe, rachaHasta, cumplido, META_RACHA,
  alternarPaso, alternarHabito, sumarAHabito, ponerEnHabito, conNombre,
} from '../estado.js';
import { hoy, diaDeSemana, horario, sumarDias, lunesDe, aFecha, diaYMes, DIAS } from '../fechas.js';
import { ENTRENO_POR_DIA } from '../datos-iniciales.js';
import { mesasDe, repasosDe, proximaFechaDeRepaso } from '../estudio.js';
import { pendientesDe, atrasados, listaDePendientes, alternarPendiente, editarItem } from '../agenda.js';
import { ventanaElegida, comoVas, corta } from '../ayuno.js';
import { faltaElegir } from '../ropa.js';
import { progresoDe } from '../entreno.js';
import { el, tarjeta, botonIcono, campo, ventana, numero, conAviso, avisar } from '../ui.js';
import { mascota, paisaje, momentoDelDia, casilla, circulo, sello, petalos } from '../dibujos.js';
import { emojiDe, colorDe, pintar } from '../estilo-habitos.js';

let lista = 'todo';    // qué solapa está abierta: todo, rutina o habitos
let ocultar = false;   // si en "Todo" se esconde lo que ya hiciste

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
  const quedan = plan.rutina.filter((p) => !registro.rutina[p.id] && (p.hasta || p.desde) >= ahora);
  // Si hay dos cosas a la vez (trabajo y almuerzo), muestra la que empezó última.
  return quedan.filter((p) => p.desde <= ahora).at(-1) ?? quedan[0];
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

function filaTilde({ foco, cosa, lugar, texto, detalle, hecho, bloqueado, onclick, ahora, alEditar }) {
  return el('li', { class: `${alEditar ? 'fila' : ''}${ahora ? ' ahora' : ''}`, style: pintar(colorDe(cosa, lugar)) }, el('button', {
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
  casilla()), alEditar && botonIcono('editar', `Editar ${texto}`, alEditar));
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
  const mesas = mesasDe(fecha);
  if (!viejos.length && !mesas.length) return null;
  return tarjeta('📌 Agenda',
    mesas.map((m) => el('p', { class: 'mesa-hoy' }, `🎓 Mesa de ${m}. ¡Vos podés!`)),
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

  const proximo = fecha === hoy() ? loProximo(plan, registro) : null;
  const filaPaso = (paso, lugar) => filaTilde({
    foco: `paso-${paso.id}`,
    ahora: paso === proximo,
    cosa: paso,
    lugar,
    texto: paso.texto,
    detalle: horario(paso),
    hecho: registro.rutina[paso.id],
    bloqueado,
    onclick: () => cambiar(alternarPaso(fecha, paso), `paso-${paso.id}`),
  });

  const filaHabito = (habito, lugar) => (habito.tipo === 'contar'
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
    }));

  const filaPendiente = (item, lugar) => filaTilde({
    foco: `agenda-${item.id}`,
    cosa: { id: item.id, emoji: '📌' },
    lugar,
    texto: item.texto,
    detalle: item.hora && corta(item.hora),
    hecho: item.hecho,
    onclick: () => {
      const promesa = alternarPendiente(item);
      redibujar();
      buscar(`agenda-${item.id}`)?.classList.add('recien');
      conAviso(promesa);
    },
    alEditar: () => editarItem(item, redibujar),
  });

  // "Todo": la rutina y la agenda por hora, y abajo lo que se hace en cualquier momento.
  // Los hábitos unidos a un horario no se repiten, porque se tildan juntos.
  const agenda = pendientesDe(fecha);
  const conHora = [
    ...plan.rutina.map((p, i) => ({ hora: p.desde, hecho: registro.rutina[p.id], fila: () => filaPaso(p, i) })),
    ...agenda.filter((p) => p.hora).map((p, i) => ({ hora: p.hora, hecho: p.hecho, fila: () => filaPendiente(p, i) })),
  ].sort((a, b) => a.hora.localeCompare(b.hora));
  const sueltos = [
    ...agenda.filter((p) => !p.hora).map((p, i) => ({ hecho: p.hecho, fila: () => filaPendiente(p, i) })),
    ...plan.habitos.map((h, i) => ({ h, i }))
      .filter(({ h }) => h.tipo === 'contar' || !plan.rutina.some((p) => p.habito === h.id))
      .map(({ h, i }) => ({ hecho: cumplido(h, registro), fila: () => filaHabito(h, i) })),
  ];
  const todo = [...conHora, ...sueltos];
  const hechosTodo = todo.filter((t) => t.hecho).length;

  const grupo = (titulo, cosas) => {
    const visibles = cosas.filter((c) => !ocultar || !c.hecho);
    return visibles.length > 0 && [el('h3', {}, titulo), el('ul', { class: 'lista' }, visibles.map((c) => c.fila()))];
  };
  const hojaTodo = () => [
    el('div', { class: 'cabeza-nota' },
      el('h2', {}, fecha === hoy() ? 'Para hacer hoy' : 'Para este día'),
      hechosTodo > 0 && el('button', { type: 'button', 'data-foco': 'ocultar', onclick: () => { ocultar = !ocultar; redibujar(); } },
        ocultar ? `Mostrar ${hechosTodo} ${hechosTodo === 1 ? 'hecha' : 'hechas'}` : 'Ocultar lo hecho')),
    grupo('A su hora', conHora),
    grupo('En cualquier momento', sueltos),
    ocultar && hechosTodo === todo.length && el('p', {}, '¡No queda nada pendiente! 💜'),
    el('button', {
      type: 'button',
      class: 'boton secundario ancho',
      onclick: () => editarItem({ fecha }, redibujar, 'Anotar algo más'),
    }, '+ Anotar algo más'),
  ].flat().filter(Boolean);

  const filas = lista === 'rutina' ? plan.rutina.map(filaPaso) : plan.habitos.map(filaHabito);
  const hoja = lista === 'todo' && todo.length ? hojaTodo() : [filas.length
    ? el('ul', { class: 'lista' }, filas)
    : el('p', { class: 'suave' }, 'No hay nada para este día. Podés sumarlo desde Ajustes.')];
  const ayuno = ventanaElegida();
  const vas = ayuno && comoVas(ayuno);
  const sinRopa = faltaElegir(fecha);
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
        solapa('todo', 'Todo', hechosTodo, todo.length),
        solapa('rutina', 'Rutina', hechosRutina, plan.rutina.length),
        solapa('habitos', 'Hábitos', hechosHabitos, plan.habitos.length)),
      el('div', { class: 'hoja', role: 'tabpanel', id: 'lista-del-dia', 'aria-labelledby': `solapa-${lista}` },
        ...hoja,
        porcentaje === 100 && sello())),
    el('div', { class: 'tarjetitas' },
      tarjetita('orquidea', diaDeSemana(fecha) === 0 ? '🌿' : '🏋️‍♀️', entreno.listos ? `Entreno ${entreno.listos}/${entreno.total}` : 'Entreno', ENTRENO_POR_DIA[diaDeSemana(fecha)], 'entreno'),
      tarjetita('violeta', '🧠', 'Repaso', textoRepaso(fecha), 'estudio'),
      tarjetita('celeste', '📌', 'Agenda', faltan ? `${faltan} ${faltan === 1 ? 'pendiente' : 'pendientes'}` : 'Anotar algo', 'asistente'),
      tarjetita('lavanda', '🕰️', 'Ayuno', vas ? `${vas.comiendo ? 'Comés' : 'Desde'} ${vas.comiendo ? `hasta ${corta(ayuno.hasta)}` : `las ${corta(ayuno.desde)}`}` : 'Elegir horario', 'suplementos'),
      tarjetita('flor', '👗', 'Mi ropa', sinRopa ? 'Elegir look' : 'Lista ✓', 'ropa'),
      tarjetita('azul', '🍎', 'Comidas', 'Anotar', 'comidas')),
  ].filter(Boolean));
}
