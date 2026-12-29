// Sección Mi ropa: qué ponerme para cada ocasión, el bolso y mis prendas.
import { estado, guardarConfig } from '../estado.js';
import { hoy, sumarDias, diaYMes } from '../fechas.js';
import { OCASIONES, TIPOS, BOLSO, ocasionesDe, sugerencia, lookDe, guardarLook } from '../ropa.js';
import { pintar } from '../estilo-habitos.js';
import { mascota, paisaje, momentoDelDia, casilla } from '../dibujos.js';
import { el, icono, tarjeta, campo, ventana, conAviso } from '../ui.js';

let extras = new Set(); // ocasiones que sumaste a mano
let vueltas = {};       // cuántas veces pediste otra idea
let fechaVista = '';

export function dibujarRopa(contenedor, irAFecha) {
  const { fecha } = estado;
  if (fecha !== fechaVista) { extras = new Set(); vueltas = {}; fechaVista = fecha; }

  const redibujar = () => {
    const foco = document.activeElement?.dataset.foco;
    dibujarRopa(contenedor, irAFecha);
    if (foco) contenedor.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
  };
  const cambiarLook = (cambio, exito) => {
    const promesa = guardarLook(fecha, { ...lookDe(fecha), ...cambio });
    redibujar();
    conAviso(promesa, exito);
  };

  const look = lookDe(fecha);
  const elegir = (ocasion, texto) => cambiarLook({ elegidos: { ...look.elegidos, [ocasion]: texto } }, texto && '¡Look listo! 💜');
  const base = ocasionesDe(fecha);
  const visibles = Object.keys(OCASIONES).filter((o) => base.includes(o) || extras.has(o) || look.elegidos[o]);
  const otras = Object.keys(OCASIONES).filter((o) => !visibles.includes(o));

  const escribir = (ocasion) => {
    const texto = el('input', { type: 'text', maxlength: 160, autocomplete: 'off', value: look.elegidos[ocasion] ?? '' });
    ventana({
      titulo: `Mi look: ${OCASIONES[ocasion].nombre}`,
      contenido: [campo('Qué me pongo', texto)],
      alGuardar: () => {
        if (!texto.value.trim()) return 'Escribí al menos una prenda.';
        elegir(ocasion, texto.value.trim());
      },
    });
  };

  const tarjetaLook = (ocasion) => {
    const { nombre, emoji, color } = OCASIONES[ocasion];
    const elegido = look.elegidos[ocasion];
    const idea = sugerencia(ocasion, fecha, vueltas[ocasion]);
    return el('section', { class: `tarjeta look${elegido ? ' elegido' : ''}`, style: pintar(color) },
      el('h2', {}, `${emoji} ${nombre}`),
      el('p', { class: 'suave chico' }, elegido ? 'Elegido ✓' : idea.propia ? 'Con tu ropa' : 'Una idea'),
      el('p', { class: 'prendas' }, elegido ?? idea.texto),
      el('div', { class: 'botones' }, elegido
        ? el('button', { type: 'button', class: 'boton secundario', 'data-foco': `cambiar-${ocasion}`, onclick: () => elegir(ocasion, undefined) }, 'Cambiar')
        : [
          el('button', { type: 'button', class: 'boton', 'data-foco': `elegir-${ocasion}`, onclick: () => elegir(ocasion, idea.texto) }, 'Me pongo esto'),
          el('button', { type: 'button', class: 'boton secundario', 'data-foco': `otra-${ocasion}`, onclick: () => { vueltas[ocasion] = (vueltas[ocasion] ?? 0) + 1; redibujar(); } }, 'Otra idea'),
          el('button', { type: 'button', class: 'boton secundario', onclick: () => escribir(ocasion) }, 'Escribir el mío'),
        ]));
  };

  const listos = look.bolso.length;
  const faltan = visibles.filter((o) => !look.elegidos[o]).length;
  contenedor.replaceChildren(...[
    el('section', { class: 'escena' },
      paisaje(fecha === hoy() ? momentoDelDia() : 'dia'),
      el('div', { class: 'globo' }, el('p', {}, faltan ? '¿Qué nos ponemos? Elegí lo que te haga sentir cómoda.' : '¡Todo elegido! Qué lindo te va a quedar.')),
      el('div', { class: 'brisa' }, mascota({ animo: faltan ? 'tranqui' : 'feliz', objeto: '👗' }))),
    fecha === hoy() && el('button', { type: 'button', class: 'boton', onclick: () => irAFecha(sumarDias(fecha, 1)) }, `Preparar la de mañana, ${diaYMes(sumarDias(fecha, 1), false)}`),
    ...visibles.map(tarjetaLook),
    otras.length > 0 && el('div', { class: 'elegir', role: 'group', 'aria-label': 'Sumar otra ocasión' }, otras.map((o) =>
      el('button', { type: 'button', onclick: () => { extras.add(o); redibujar(); } }, `+ ${OCASIONES[o].nombre}`))),
    visibles.includes('gym') && tarjeta(`🎒 Mi bolso (${listos} de ${BOLSO.length})`,
      el('ul', { class: 'lista' }, BOLSO.map(([id, emoji, nombre]) => {
        const listo = look.bolso.includes(id);
        return el('li', { style: pintar('celeste') }, el('button', {
          type: 'button',
          class: `fila${listo ? ' hecho' : ''}`,
          role: 'checkbox',
          'aria-checked': String(listo),
          'data-foco': `bolso-${id}`,
          onclick: () => cambiarLook({ bolso: listo ? look.bolso.filter((b) => b !== id) : [...look.bolso, id] }),
        }, el('span', { class: 'emoji', 'aria-hidden': 'true' }, emoji), el('span', { class: 'texto' }, nombre), casilla()));
      }))),
    misPrendas(redibujar),
    tarjeta('🎨 Para combinar fácil',
      el('ul', { class: 'consejos' }, [
        'Una prenda de color y el resto neutro: blanco, negro, beige, gris o jean.',
        'Celeste, lavanda y azul van siempre bien juntos.',
        'Si una prenda es estampada, la otra lisa, en un color del estampado.',
        'Para la oficina con aire, un saquito colgado en la silla salva el día.',
      ].map((c) => el('li', {}, c)))),
  ].filter(Boolean));
}

function misPrendas(redibujar) {
  const { prendas } = estado.ropa;
  return tarjeta('👚 Mis prendas',
    el('p', { class: 'suave chico' }, prendas.length
      ? 'Tocá una para cambiarla.'
      : 'Cargá lo que tenés y te armo combinaciones. Con una parte de arriba y una de abajo ya alcanza.'),
    prendas.length > 0 && el('ul', { class: 'lista' }, prendas.map((p) => el('li', { style: pintar('lavanda') },
      el('button', { type: 'button', class: 'fila', onclick: () => editarPrenda(p, redibujar) },
        el('span', { class: 'texto' }, p.nombre,
          el('small', {}, `${TIPOS[p.tipo]} · ${p.usos.map((u) => OCASIONES[u].nombre).join(', ')}`)), icono('editar'))))),
    el('div', { class: 'botones' }, el('button', { type: 'button', class: 'boton', onclick: () => editarPrenda(null, redibujar) }, 'Agregar prenda')));
}

function editarPrenda(prenda, redibujar) {
  const { prendas } = estado.ropa;
  const nombre = el('input', { type: 'text', maxlength: 60, autocomplete: 'off', value: prenda?.nombre ?? '', placeholder: 'Blusa blanca' });
  const tipo = el('select', {}, Object.entries(TIPOS).map(([id, texto]) => el('option', { value: id, selected: id === prenda?.tipo }, texto)));
  const usos = new Set(prenda?.usos ?? ['oficina']);
  const guardarTodo = (exito) => { const promesa = guardarConfig('ropa'); redibujar(); return conAviso(promesa, exito); };
  ventana({
    titulo: prenda ? 'Cambiar prenda' : 'Agregar prenda',
    contenido: [
      campo('Prenda y color', nombre),
      campo('Qué es', tipo),
      el('div', { class: 'campo' }, el('span', {}, 'Para qué la usás'),
        el('div', { class: 'elegir', role: 'group', 'aria-label': 'Ocasiones' }, Object.entries(OCASIONES).map(([id, o]) =>
          el('button', {
            type: 'button',
            'aria-pressed': String(usos.has(id)),
            onclick: ({ currentTarget }) => {
              if (!usos.delete(id)) usos.add(id);
              currentTarget.setAttribute('aria-pressed', String(usos.has(id)));
            },
          }, o.nombre)))),
    ],
    alGuardar: async () => {
      if (!nombre.value.trim()) return 'Escribí qué prenda es.';
      if (!usos.size) return 'Elegí al menos una ocasión.';
      const nueva = { id: prenda?.id ?? crypto.randomUUID(), nombre: nombre.value.trim(), tipo: tipo.value, usos: [...usos] };
      if (prenda) Object.assign(prenda, nueva);
      else prendas.push(nueva);
      await guardarTodo('Prenda guardada');
    },
    borrar: prenda && { texto: 'Quitar prenda', hacer: () => { prendas.splice(prendas.indexOf(prenda), 1); return guardarTodo('Prenda quitada'); } },
  });
}
