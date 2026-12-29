// Sección Gastos: total del mes, barras por categoría y comparación con el mes anterior.
import { hoy, diaYMes } from '../fechas.js';
import {
  categorias, emojiDeCategoria, pesos, leerMonto, guardarGasto, borrarGasto,
  mesDe, sumarMeses, nombreDelMes, gastosDelMes, sumar, porCategoria, comparacion,
} from '../gastos.js';
import { el, tarjeta, campo, ventana, botonIcono, conAviso } from '../ui.js';
import { mascota, paisaje, momentoDelDia } from '../dibujos.js';
import { pintar } from '../estilo-habitos.js';

const NUEVA = '+ Nueva categoría';
let mes = null; // qué mes estás mirando
let ultimaCategoria = 'Comida';

function anotar(alCambiar, gasto) {
  const monto = el('input', {
    type: 'text',
    inputmode: 'decimal',
    autocomplete: 'off',
    placeholder: 'Por ejemplo: 12.500',
    value: gasto ? String(gasto.monto).replace('.', ',') : '',
    oninput: () => mostrar(),
  });
  const leido = el('p', { class: 'vista-previa', hidden: true, 'aria-live': 'polite' });
  const mostrar = () => {
    const valor = leerMonto(monto.value);
    leido.hidden = valor === null;
    leido.textContent = valor === null ? '' : pesos(valor);
  };
  const actual = gasto?.categoria ?? ultimaCategoria;
  const nueva = el('input', { type: 'text', maxlength: 30, autocomplete: 'off' });
  const campoNueva = campo('Nombre de la categoría', nueva);
  campoNueva.hidden = true;
  const categoria = el('select', {
    onchange: () => { campoNueva.hidden = categoria.value !== NUEVA; if (!campoNueva.hidden) nueva.focus(); },
  }, [...categorias(), NUEVA].map((c) => el('option', { value: c, selected: c === actual }, c === NUEVA ? c : `${emojiDeCategoria(c)} ${c}`)));
  const descripcion = el('input', { type: 'text', maxlength: 100, autocomplete: 'off', value: gasto?.descripcion ?? '' });
  const fecha = el('input', { type: 'date', value: gasto?.fecha ?? hoy(), max: hoy() });
  mostrar();

  ventana({
    titulo: gasto ? 'Editar gasto' : 'Anotar gasto',
    contenido: [campo('Monto', monto), leido, campo('Categoría', categoria), campoNueva,
      campo('Descripción (opcional)', descripcion), campo('Fecha', fecha)],
    alGuardar: async () => {
      const valor = leerMonto(monto.value);
      if (valor === null) return 'Escribí el monto, por ejemplo 12.500 o 850,50.';
      const escrita = nueva.value.trim();
      if (categoria.value === NUEVA && !escrita) return 'Ponele un nombre a la categoría.';
      if (!fecha.value || fecha.value > hoy()) return 'Elegí una fecha de hoy o anterior.';
      // Si escribís una que ya existe con otras mayúsculas, usa la de siempre.
      ultimaCategoria = categoria.value === NUEVA
        ? categorias().find((c) => c.toLowerCase() === escrita.toLowerCase()) ?? escrita
        : categoria.value;
      await conAviso(guardarGasto({
        id: gasto?.id ?? crypto.randomUUID(),
        creado: gasto?.creado ?? Date.now(),
        fecha: fecha.value,
        monto: valor,
        categoria: ultimaCategoria,
        descripcion: descripcion.value.trim(),
      }), 'Gasto anotado 💜');
      mes = mesDe(fecha.value);
      alCambiar();
    },
    borrar: gasto && {
      texto: 'Borrar gasto',
      hacer: async () => { await conAviso(borrarGasto(gasto.id), 'Gasto borrado'); alCambiar(); },
    },
  });
}

function textoComparacion(total) {
  const { anterior, enCurso, hayDatos, antes, antesCompleto } = comparacion(mes);
  const nombre = nombreDelMes(anterior, false);
  if (!hayDatos) return `Cuando haya gastos de ${nombre}, acá los comparo.`;
  const diferencia = Math.round((total - antes) * 100) / 100;
  const contra = enCurso ? `${nombre} a esta altura` : nombre;
  const cuanto = diferencia === 0 ? `Igual que ${contra}.`
    : `${pesos(Math.abs(diferencia))} ${diferencia > 0 ? 'más' : 'menos'} que ${contra}.`;
  return enCurso ? `${cuanto} Todo ${nombre} fueron ${pesos(antesCompleto)}.` : cuanto;
}

function barras() {
  const filas = porCategoria(mes);
  const mayor = filas[0].total;
  const anterior = nombreDelMes(sumarMeses(mes, -1), false);
  return el('ul', { class: 'barras' }, filas.map(({ categoria, total, antes }) => el('li', {},
    el('span', { class: 'nombre' }, el('span', { 'aria-hidden': 'true' }, emojiDeCategoria(categoria)), ` ${categoria}`),
    el('b', {}, pesos(total)),
    el('span', { class: 'barra-gasto' }, el('i', { style: `width:${Math.max(1.5, (total / mayor) * 100)}%` })),
    antes > 0 && el('small', {}, `En ${anterior}: ${pesos(antes)}`))));
}

export function dibujarGastos(contenedor) {
  mes ??= mesDe(hoy());
  const alCambiar = () => dibujarGastos(contenedor);
  const lista = gastosDelMes(mes);
  const total = sumar(lista);
  const irA = (cantidad) => { mes = sumarMeses(mes, cantidad); alCambiar(); };

  contenedor.replaceChildren(
    el('section', { class: 'escena' },
      paisaje(momentoDelDia()),
      el('div', { class: 'globo' }, el('p', {}, lista.length
        ? 'Anotar ya es ordenarte. ¡Bien ahí!'
        : 'Anotá lo que vayas gastando y yo hago las cuentas.')),
      el('div', { class: 'brisa' }, mascota({ animo: 'feliz', objeto: '👛' })),
      el('div', { class: 'tablero' },
        el('div', { class: 'elegir-mes' },
          botonIcono('izquierda', 'Mes anterior', () => irA(-1)),
          el('b', {}, nombreDelMes(mes)),
          botonIcono('derecha', 'Mes siguiente', () => irA(1), { disabled: mes >= mesDe(hoy()) })),
        el('div', { class: 'numeros centro' }, el('strong', {}, pesos(total))),
        el('p', { class: 'chico' }, textoComparacion(total)))),
    el('button', { type: 'button', class: 'boton', onclick: () => anotar(alCambiar) }, 'Anotar gasto'),
    tarjeta('Por categoría', lista.length ? barras() : el('p', { class: 'suave' }, `Todavía no hay gastos en ${nombreDelMes(mes, false)}.`)),
    lista.length > 0 ? tarjeta('Todos los gastos', el('ul', { class: 'lista' }, lista.map((g) =>
      el('li', { style: pintar('violeta') }, el('button', { type: 'button', class: 'fila', onclick: () => anotar(alCambiar, g) },
        el('span', { class: 'emoji', 'aria-hidden': 'true' }, emojiDeCategoria(g.categoria)),
        el('span', { class: 'texto' }, g.descripcion || g.categoria, el('small', {}, diaYMes(g.fecha, false))),
        el('b', {}, pesos(g.monto))))))) : '');
}
