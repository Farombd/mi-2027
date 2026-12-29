// Sección Aprender IA: la ruta de abril a diciembre, con links y avances.
import { estado, guardarConfig } from '../estado.js';
import { hoy, diaYMes } from '../fechas.js';
import { el, tarjeta, campo, ventana, conAviso } from '../ui.js';
import { mascota, paisaje, momentoDelDia, casilla, petalos } from '../dibujos.js';
import { pintar } from '../estilo-habitos.js';

const ETAPAS = [
  { id: 'entender', nombre: 'Entender la IA', cuando: 'Abril', meses: [4, 4], emoji: '🌱', color: 'celeste' },
  { id: 'usar', nombre: 'Usar bien la IA', cuando: 'Mayo', meses: [5, 5], emoji: '💬', color: 'orquidea' },
  { id: 'python', nombre: 'Python', cuando: 'Junio a septiembre', meses: [6, 9], emoji: '🐍', color: 'violeta' },
  { id: 'proyecto', nombre: 'Proyecto propio', cuando: 'Octubre a diciembre', meses: [10, 12], emoji: '🚀', color: 'flor' },
];

const esLink = (texto) => /^https?:\/\/\S+\.\S+/i.test(texto);

// La etapa que toca este mes. Antes de abril de 2027 todavía no hay ninguna.
function etapaActual() {
  const mes = Number(hoy().slice(5, 7));
  return hoy() < '2027-04-01' ? null : ETAPAS.find(({ meses }) => mes >= meses[0] && mes <= meses[1]) ?? null;
}

function mensaje(listos, total) {
  if (total && listos === total) return '¡Ruta completa! Mirá todo lo que aprendiste.';
  const etapa = etapaActual();
  if (etapa) return `Este mes: ${etapa.nombre}. Un ratito por vez.`;
  return hoy() < '2027-04-01' ? 'Arrancamos en abril, después de las mesas. Si querés espiar antes, dale.' : 'Seguí a tu ritmo, la ruta te espera.';
}

function editarPaso(etapa, paso, alCambiar) {
  const texto = el('input', { type: 'text', maxlength: 120, autocomplete: 'off', value: paso?.texto ?? '' });
  const { pasos } = estado.aprender;
  ventana({
    titulo: paso ? 'Editar paso' : `Sumar a “${etapa.nombre}”`,
    contenido: [campo('Qué querés hacer', texto)],
    alGuardar: async () => {
      const valor = texto.value.trim();
      if (!valor) return 'Escribí el paso.';
      if (paso) paso.texto = valor;
      else pasos.push({ id: crypto.randomUUID(), etapa: etapa.id, texto: valor, hecho: false });
      await conAviso(guardarConfig('aprender'));
      alCambiar();
    },
    borrar: paso && {
      texto: 'Borrar paso',
      hacer: async () => {
        estado.aprender.pasos = pasos.filter((p) => p !== paso);
        await conAviso(guardarConfig('aprender'), 'Paso borrado');
        alCambiar();
      },
    },
  });
}

function editarAvance(avance, alCambiar) {
  const { avances } = estado.aprender;
  const texto = el('input', { type: 'text', maxlength: 200, autocomplete: 'off', value: avance?.texto ?? '' });
  const link = el('input', { type: 'url', inputmode: 'url', autocapitalize: 'off', autocomplete: 'off', placeholder: 'https://…', value: avance?.link ?? '' });
  ventana({
    titulo: avance ? 'Editar' : 'Sumar link o avance',
    contenido: [campo('Qué es o qué aprendiste', texto), campo('Link (opcional)', link)],
    alGuardar: async () => {
      let url = link.value.trim();
      if (url && !/^[a-z]+:/i.test(url)) url = `https://${url}`;
      if (url && !esLink(url)) return 'Ese link no parece completo. Copialo entero, con https://.';
      const valor = texto.value.trim();
      if (!valor && !url) return 'Escribí algo o pegá un link.';
      const nuevo = { id: avance?.id ?? crypto.randomUUID(), fecha: avance?.fecha ?? hoy(), texto: valor, link: url };
      if (avance) avances[avances.indexOf(avance)] = nuevo;
      else avances.unshift(nuevo);
      await conAviso(guardarConfig('aprender'), 'Guardado 💜');
      alCambiar();
    },
    borrar: avance && {
      texto: 'Borrar',
      hacer: async () => {
        estado.aprender.avances = avances.filter((a) => a !== avance);
        await conAviso(guardarConfig('aprender'), 'Borrado');
        alCambiar();
      },
    },
  });
}

function tarjetaEtapa(etapa, alCambiar, alTildar) {
  const pasos = estado.aprender.pasos.filter((p) => p.etapa === etapa.id);
  const listos = pasos.filter((p) => p.hecho).length;
  const seccion = tarjeta(`${etapa.emoji} ${etapa.nombre}`,
    el('p', { class: 'suave chico' }, `${etapa.cuando} · ${listos} de ${pasos.length}`, etapaActual() === etapa && el('b', { class: 'ahora' }, 'Ahora')),
    el('ul', { class: 'lista' }, pasos.map((paso) => el('li', { class: `fila${paso.hecho ? ' hecho' : ''}` },
      el('button', {
        type: 'button',
        class: 'fila',
        role: 'checkbox',
        'aria-checked': String(paso.hecho),
        'data-foco': paso.id,
        onclick: () => alTildar(paso),
      }, casilla(), el('span', { class: 'texto' }, paso.texto)),
      el('button', { type: 'button', class: 'boton-texto', 'aria-label': `Editar ${paso.texto}`, onclick: () => editarPaso(etapa, paso, alCambiar) }, 'Editar')))),
    el('button', { type: 'button', class: 'boton secundario', onclick: () => editarPaso(etapa, null, alCambiar) }, 'Sumar paso'));
  seccion.setAttribute('style', pintar(etapa.color));
  return seccion;
}

export function dibujarAprender(contenedor) {
  const { pasos, avances } = estado.aprender;
  const alCambiar = () => dibujarAprender(contenedor);
  const listos = pasos.filter((p) => p.hecho).length;

  const alTildar = (paso) => {
    paso.hecho = !paso.hecho;
    alCambiar();
    const boton = contenedor.querySelector(`[data-foco="${CSS.escape(paso.id)}"]`);
    boton.focus({ preventScroll: true });
    boton.closest('li').classList.add('recien');
    if (paso.hecho && pasos.filter((p) => p.etapa === paso.etapa).every((p) => p.hecho)) petalos();
    conAviso(guardarConfig('aprender'));
  };

  contenedor.replaceChildren(
    el('section', { class: 'escena' },
      paisaje(momentoDelDia()),
      el('div', { class: 'globo' }, el('p', {}, mensaje(listos, pasos.length))),
      el('div', { class: 'brisa' }, mascota({ accesorio: 'lentes', objeto: '💡', animo: listos ? 'feliz' : 'tranqui' })),
      el('div', { class: 'tablero' },
        el('div', { class: 'numeros' }, el('strong', {}, `${listos} de ${pasos.length}`), el('span', {}, 'pasos')),
        el('div', { class: 'rio' }, el('i', { style: `width:${pasos.length ? (listos / pasos.length) * 100 : 0}%` })))),
    ...ETAPAS.map((etapa) => tarjetaEtapa(etapa, alCambiar, alTildar)),
    tarjeta('🔗 Links y avances',
      avances.length
        ? el('ul', { class: 'lista' }, avances.map((a) => el('li', { class: 'fila' },
          el('span', { class: 'texto' }, a.texto || 'Link', el('small', {}, diaYMes(a.fecha)),
            esLink(a.link) && el('a', { class: 'link', href: a.link, target: '_blank', rel: 'noopener noreferrer' }, new URL(a.link).hostname)),
          el('button', { type: 'button', class: 'boton-texto', 'aria-label': `Editar ${a.texto || a.link}`, onclick: () => editarAvance(a, alCambiar) }, 'Editar'))))
        : el('p', { class: 'suave' }, 'Guardá acá cursos, videos y lo que vayas logrando.'),
      el('button', { type: 'button', class: 'boton ancho', onclick: () => editarAvance(null, alCambiar) }, 'Sumar link o avance')));
}
