// Piezas para dibujar la pantalla: elementos, íconos, avisos y ventanas.

// Crea un elemento. Ejemplo: el('button', { class: 'boton', onclick: fn }, 'Guardar')
// El texto siempre se agrega como texto, nunca como código HTML.
export function el(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (valor === false || valor == null) continue;
    if (nombre.startsWith('on')) nodo.addEventListener(nombre.slice(2), valor);
    else nodo.setAttribute(nombre, valor === true ? '' : valor);
  }
  nodo.append(...hijos.flat().filter((h) => h != null && h !== false));
  return nodo;
}

const DIBUJOS = {
  hoy: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  semana: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 10h18M8 2v4M16 2v4"/>',
  asistente: '<path d="M21 12a8 8 0 0 1-8 8H4l2-3.2A8 8 0 1 1 21 12z"/><path d="M9 12h.01M13 12h.01M17 12h.01"/>',
  estudio: '<path d="M12 6c-2-1.6-5-2-9-2v14c4 0 7 .4 9 2 2-1.6 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14"/>',
  mas: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  entreno: '<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>',
  comidas: '<path d="M7 2v8M4 2v5a3 3 0 0 0 6 0V2M7 10v12M17 2c-2 1-3 4-3 7s1 4 3 4zM17 13v9"/>',
  suplementos: '<rect x="2" y="8" width="20" height="8" rx="4"/><path d="M12 8v8"/>',
  progreso: '<path d="M3 3v18h18M7 15l4-5 3 3 6-7"/>',
  piel: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16v4M17 18h4"/>',
  gastos: '<rect x="2" y="6" width="20" height="14" rx="3"/><path d="M2 10h20M16 15h2M5 6l11-3v3"/>',
  aprender: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.800 1-2.500A6 6 0 0 0 12 3z"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  luna: '<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  izquierda: '<path d="M15 5l-7 7 7 7"/>',
  derecha: '<path d="M9 5l7 7-7 7"/>',
  arriba: '<path d="M5 15l7-7 7 7"/>',
  abajo: '<path d="M5 9l7 7 7-7"/>',
  editar: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
  tilde: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  microfono: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>',
  sumar: '<path d="M12 5v14M5 12h14"/>',
  restar: '<path d="M5 12h14"/>',
};

export function icono(nombre) {
  const caja = document.createElement('template');
  caja.innerHTML = `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true">${DIBUJOS[nombre]}</svg>`;
  return caja.content.firstChild;
}

export const botonIcono = (nombre, descripcion, onclick, extra = {}) =>
  el('button', { type: 'button', class: 'boton-redondo', 'aria-label': descripcion, onclick, ...extra }, icono(nombre));

export const tarjeta = (titulo, ...hijos) =>
  el('section', { class: 'tarjeta' }, titulo && el('h2', {}, titulo), ...hijos);

export const numero = (valor) => valor.toLocaleString('es-AR', { maximumFractionDigits: 2 });

// Mensaje cortito que aparece abajo. Con acción, se queda hasta que la toques.
export function avisar(texto, accion) {
  const aviso = el('div', { class: 'aviso' }, el('span', {}, texto),
    accion && el('button', { type: 'button', onclick: accion.hacer }, accion.texto));
  const lugar = document.getElementById('avisos');
  if (!accion) {
    // Un mensaje nuevo reemplaza al anterior, así no se amontonan.
    lugar.querySelector('.pasajero')?.remove();
    aviso.classList.add('pasajero');
    setTimeout(() => aviso.remove(), 3500);
  }
  lugar.append(aviso);
}

// Espera a que se guarde y avisa si algo salió mal.
export async function conAviso(promesa, exito) {
  try {
    await promesa;
    if (exito) avisar(exito);
    return true;
  } catch (error) {
    console.error(error);
    avisar('No se pudo guardar. Probá cerrar y volver a abrir la app.');
    return false;
  }
}

// Campo para números con coma. "leerNumero" devuelve null si está vacío y undefined si está mal.
export const entradaNumero = (valor, atributos = {}) =>
  el('input', { type: 'number', inputmode: 'decimal', step: 'any', min: 0, value: valor ?? '', ...atributos });

export function leerNumero(control) {
  if (!control.validity.valid) return undefined;
  return control.value === '' ? null : Number(control.value);
}

// Ventana con campos. "alGuardar" devuelve un texto si falta algo, false para seguir abierta,
// o nada si está todo bien. Sin "alGuardar", solo se puede cerrar. Devuelve la función para cerrarla.
export function ventana({ titulo, contenido, guardar = 'Guardar', alGuardar, borrar, alCerrar }) {
  const error = el('p', { class: 'error', role: 'alert' });
  const confirmar = el('button', { type: 'submit', class: 'boton' }, guardar);
  const cerrar = () => { caja.close(); caja.remove(); };
  const formulario = el('form', {
    novalidate: true,
    onsubmit: async (evento) => {
      evento.preventDefault();
      if (!alGuardar || confirmar.disabled) return;
      confirmar.disabled = true; // evita guardar dos veces con un doble toque
      const problema = await alGuardar();
      confirmar.disabled = false;
      error.textContent = problema || '';
      if (!problema && problema !== false) cerrar();
    },
  },
  el('h2', { id: 'titulo-ventana' }, titulo),
  ...contenido,
  error,
  el('div', { class: 'botones' },
    el('button', { type: 'button', class: 'boton secundario', onclick: cerrar }, alGuardar ? 'Cancelar' : 'Cerrar'),
    alGuardar && confirmar),
  borrar && el('div', { class: 'botones' },
    el('button', {
      type: 'button',
      class: 'boton secundario',
      onclick: async () => { cerrar(); await borrar.hacer(); },
    }, borrar.texto)));
  const caja = el('dialog', { 'aria-labelledby': 'titulo-ventana', onclose: () => { caja.remove(); alCerrar?.(); } }, formulario);
  document.body.append(caja);
  caja.showModal();
  return cerrar;
}

export const campo = (etiqueta, control) =>
  el('label', { class: 'campo' }, el('span', {}, etiqueta), control);

// Siete botones para elegir días. "elegidos" es una lista de números de día.
export function botonesDeDias(dias, estaElegido, alTocar) {
  return el('div', { class: 'dias', role: 'group', 'aria-label': 'Días' }, dias.map((d) =>
    el('button', {
      type: 'button',
      'aria-label': d.nombre,
      'aria-pressed': String(estaElegido(d.n)),
      onclick: (evento) => alTocar(d.n, evento.currentTarget),
    }, d.corto)));
}
