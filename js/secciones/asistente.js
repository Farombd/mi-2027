// Pestaña Asistente: por ahora, la agenda por voz o escrita. El chat llega con la IA (Fase 8).
import { hoy } from '../fechas.js';
import { interpretar } from '../interpretar.js';
import { hayVoz, escuchar } from '../voz.js';
import { pendientes, atrasados, notas, editarItem, listaDePendientes, listaDeNotas } from '../agenda.js';
import { el, icono, tarjeta } from '../ui.js';
import { mascota, paisaje, momentoDelDia } from '../dibujos.js';

const SALUDO = 'Contame qué tenés que hacer y lo anoto. Por ejemplo: “turno con la dentista el jueves a las 15”.';

let cortar = null; // función para dejar de escuchar

// Si salís de la pantalla mientras escucha, se apaga el micrófono.
const apagar = () => cortar?.();
window.addEventListener('hashchange', apagar);
document.addEventListener('visibilitychange', () => { if (document.hidden) apagar(); });

export function dibujarAsistente(contenedor) {
  const listas = el('div', { class: 'grupo' });
  const dibujarListas = (foco) => {
    const viejos = atrasados();
    const proximos = pendientes((i) => i.fecha >= hoy() && !i.hecho);
    const hechos = pendientes((i) => i.hecho).reverse().slice(0, 10);
    const anotadas = notas();
    const cambio = (f) => dibujarListas(f);
    listas.replaceChildren(...[
      viejos.length && tarjeta('Quedaron de antes', listaDePendientes(viejos, cambio, true)),
      tarjeta('Lo que viene', proximos.length
        ? listaDePendientes(proximos, cambio, true)
        : el('p', { class: 'suave' }, 'No hay nada agendado. ¡Agenda libre!')),
      anotadas.length && tarjeta('Mis notas', listaDeNotas(anotadas, cambio)),
      hechos.length && el('details', { class: 'tarjeta' },
        el('summary', {}, `Últimos hechos (${hechos.length})`), listaDePendientes(hechos, cambio, true)),
    ].filter(Boolean));
    if (foco) listas.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
  };

  const dicho = el('p', { 'aria-live': 'polite' }, hayVoz()
    ? SALUDO
    : 'En este navegador no puedo escucharte. Escribime abajo y lo anoto igual.');

  const anotar = (frase) => editarItem(interpretar(frase), () => {
    escrito.value = '';
    dicho.textContent = '¡Listo! ¿Anoto algo más?';
    dibujarListas();
  }, 'Esto entendí');

  const rotulo = el('span', {}, 'Tocá y hablame');
  const microfono = el('button', {
    type: 'button',
    class: 'microfono',
    disabled: !hayVoz(),
    onclick: () => {
      if (cortar) { cortar(); return; }
      const terminar = () => {
        cortar = null;
        microfono.classList.remove('escuchando');
        rotulo.textContent = 'Tocá y hablame';
      };
      microfono.classList.add('escuchando');
      rotulo.textContent = 'Te escucho… tocá para terminar';
      dicho.textContent = '…';
      cortar = escuchar({
        alTexto: (frase) => { dicho.textContent = `“${frase}”`; },
        alFin: (frase) => {
          terminar();
          // Si ya cambiaste de pantalla, no interrumpimos con una ventana.
          if (microfono.isConnected) anotar(frase);
        },
        alProblema: (texto) => { terminar(); dicho.textContent = texto; },
      });
    },
  }, icono('microfono'), rotulo);

  const escrito = el('input', {
    type: 'text', placeholder: 'O escribilo acá', 'aria-label': 'Escribir algo para anotar', maxlength: 200, autocomplete: 'off', enterkeyhint: 'done',
  });

  contenedor.replaceChildren(
    el('section', { class: 'escena' },
      paisaje(momentoDelDia()),
      el('div', { class: 'globo' }, dicho),
      el('div', { class: 'brisa' }, mascota({ animo: 'feliz' })),
      el('div', { class: 'tablero' },
        microfono,
        el('form', {
          class: 'escribir',
          onsubmit: (evento) => {
            evento.preventDefault();
            if (escrito.value.trim()) anotar(escrito.value);
          },
        }, escrito, el('button', { type: 'submit', class: 'boton' }, 'Anotar')))),
    listas,
    tarjeta('Charlar con Brisa', el('p', { class: 'suave' }, 'Disponible cuando conectes la IA. Te va a armar el plan de la mañana y a preguntar cómo te fue a la noche.')));
  dibujarListas();
}
