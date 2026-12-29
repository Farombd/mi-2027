// Sección Comidas: registro del día, tus alimentos, buscador y calculadora de referencia.
import { estado } from '../estado.js';
import { hoy } from '../fechas.js';
import { NUTRIENTES, ACTIVIDADES, OBJETIVOS, calcularMeta, segunCantidad, sumarNutrientes } from '../nutricion.js';
import {
  MOMENTOS, momentoSugerido, comidasDe, guardarComida, borrarComida,
  misAlimentos, alimentoConCodigo, guardarAlimento, borrarAlimento, metaActual, guardarPerfil,
} from '../comidas.js';
import { buscarCodigo, buscarNombre } from '../alimentos-web.js';
import { serieDe } from '../progreso.js';
import { codigoValido, escanear } from '../codigo-barras.js';
import { el, tarjeta, campo, ventana, botonIcono, numero, conAviso, avisar, entradaNumero, leerNumero } from '../ui.js';
import { mascota, paisaje, momentoDelDia } from '../dibujos.js';
import { COLORES, pintar } from '../estilo-habitos.js';

const entero = (n) => numero(Math.round(n));
const enCorto = (v) => `${entero(v.kcal)} kcal · P ${entero(v.prot ?? 0)} · C ${entero(v.carb ?? 0)} · G ${entero(v.gras ?? 0)}`;

const elegirDe = (opciones, actual, vacio) => el('select', {},
  vacio && el('option', { value: '' }, vacio),
  Object.entries(opciones).map(([id, { nombre }]) => el('option', { value: id, selected: id === actual }, nombre)));

const camposNutrientes = (valores = {}) =>
  Object.fromEntries(NUTRIENTES.map(({ id, unidad }) => [id, entradaNumero(valores[id], { placeholder: unidad })]));

const mostrarNutrientes = (controles) => [0, 2].map((i) =>
  el('div', { class: 'dos' }, NUTRIENTES.slice(i, i + 2).map(({ id, nombre, unidad }) => campo(`${nombre} (${unidad})`, controles[id]))));

// Lee los cuatro campos. La energía es obligatoria; el resto puede faltar.
function leerNutrientes(controles) {
  const valores = Object.fromEntries(NUTRIENTES.map(({ id }) => [id, leerNumero(controles[id])]));
  if (Object.values(valores).includes(undefined)) return { problema: 'Revisá los números: tienen que ser cero o más.' };
  if (valores.kcal === null) return { problema: 'Completá la energía en kcal.' };
  return { valores };
}

/* ---------- Anotar una comida ---------- */

function elegirCantidad({ alimento, comida, fecha, alCambiar }) {
  const base = comida ?? alimento;
  const por100 = comida ? comida.por100 : Object.fromEntries(NUTRIENTES.map(({ id }) => [id, alimento[id]]));
  const guardado = comida || estado.alimentos.has(alimento.id);
  const cantidad = entradaNumero(comida?.cantidad ?? alimento.porcion ?? 100);
  const momento = elegirDe(MOMENTOS, comida?.momento ?? momentoSugerido());
  const total = el('p', { class: 'vista-previa', 'aria-live': 'polite' });
  const guardarlo = el('input', { type: 'checkbox', checked: true });
  const refrescar = () => { total.textContent = enCorto(segunCantidad(por100, leerNumero(cantidad) || 0)); };
  cantidad.addEventListener('input', refrescar);
  refrescar();
  const incompleto = NUTRIENTES.some(({ id }) => por100[id] === null);

  const cerrar = ventana({
    titulo: base.nombre,
    contenido: [
      alimento?.marca && el('p', { class: 'suave' }, alimento.marca),
      el('p', { class: 'suave chico' }, `Cada 100 ${base.medida}: ${enCorto(por100)}`),
      incompleto && el('p', { class: 'suave chico' }, 'A este producto le faltan datos: los que no están cuentan como cero.'),
      campo(`¿Cuánto comiste? (${base.medida})`, cantidad),
      alimento?.porcion && el('button', {
        type: 'button', class: 'boton secundario', onclick: () => { cantidad.value = alimento.porcion; refrescar(); },
      }, `1 porción (${numero(alimento.porcion)} ${alimento.medida})`),
      total,
      campo('Momento', momento),
      !guardado && el('label', { class: 'opcion' }, guardarlo, 'Guardar en Mis alimentos'),
      !guardado && el('button', {
        type: 'button',
        class: 'boton secundario',
        onclick: () => {
          cerrar();
          editarAlimento(alimento, (a) => elegirCantidad({ alimento: a, fecha, alCambiar }));
        },
      }, 'Corregir valores'),
    ],
    alGuardar: async () => {
      const cuanto = leerNumero(cantidad);
      if (!cuanto) return `Escribí cuántos ${base.medida === 'ml' ? 'mililitros' : 'gramos'}, por ejemplo 150.`;
      await conAviso(guardarComida({
        id: comida?.id ?? crypto.randomUUID(),
        fecha,
        momento: momento.value,
        nombre: base.nombre,
        cantidad: cuanto,
        medida: base.medida,
        por100,
        ...segunCantidad(por100, cuanto),
        creado: comida?.creado ?? Date.now(),
      }), 'Anotado 💜');
      if (alimento && (guardado || guardarlo.checked)) {
        await conAviso(guardarAlimento({ ...alimento, id: alimento.id ?? crypto.randomUUID(), usado: Date.now() }));
      }
      alCambiar();
    },
    borrar: comida && borrarDe(comida, alCambiar),
  });
}

const borrarDe = (comida, alCambiar) => ({
  texto: 'Borrar',
  hacer: async () => { await conAviso(borrarComida(comida), 'Borrado'); alCambiar(); },
});

// Para un plato entero, cuando sabés los totales.
function anotarAMano({ comida, fecha, alCambiar }) {
  const nombre = el('input', { type: 'text', value: comida?.nombre ?? '', maxlength: 100, autocomplete: 'off', placeholder: 'Por ejemplo: milanesa con ensalada' });
  const momento = elegirDe(MOMENTOS, comida?.momento ?? momentoSugerido());
  const controles = camposNutrientes(comida);
  ventana({
    titulo: comida ? 'Editar comida' : 'Cargar a mano',
    contenido: [campo('Qué comiste', nombre), campo('Momento', momento), ...mostrarNutrientes(controles)],
    alGuardar: async () => {
      if (!nombre.value.trim()) return 'Escribí qué comiste.';
      const { valores, problema } = leerNutrientes(controles);
      if (problema) return problema;
      await conAviso(guardarComida({
        id: comida?.id ?? crypto.randomUUID(),
        fecha,
        momento: momento.value,
        nombre: nombre.value.trim(),
        por100: null,
        ...valores,
        creado: comida?.creado ?? Date.now(),
      }), 'Anotado 💜');
      alCambiar();
    },
    borrar: comida && borrarDe(comida, alCambiar),
  });
}

/* ---------- Mis alimentos ---------- */

function editarAlimento(datos, alGuardar, alBorrar) {
  const nombre = el('input', { type: 'text', value: datos.nombre ?? '', maxlength: 100, autocomplete: 'off', placeholder: 'Por ejemplo: leche entera' });
  const marca = el('input', { type: 'text', value: datos.marca ?? '', maxlength: 100, autocomplete: 'off' });
  const medida = elegirDe({ g: { nombre: 'Cada 100 g' }, ml: { nombre: 'Cada 100 ml' } }, datos.medida);
  const porcion = entradaNumero(datos.porcion);
  const controles = camposNutrientes(datos);
  ventana({
    titulo: datos.titulo ?? (datos.id ? 'Editar alimento' : 'Nuevo alimento'),
    contenido: [
      datos.aclaracion && el('p', { class: 'suave' }, datos.aclaracion),
      campo('Nombre', nombre),
      campo('Marca (opcional)', marca),
      campo('Tabla nutricional', medida),
      ...mostrarNutrientes(controles),
      campo('Porción en g o ml (opcional)', porcion),
    ],
    alGuardar: async () => {
      if (!nombre.value.trim()) return 'Escribí el nombre.';
      const { valores, problema } = leerNutrientes(controles);
      if (problema) return problema;
      if (leerNumero(porcion) === undefined) return 'Revisá la porción: tiene que ser un número.';
      const alimento = {
        id: datos.id ?? crypto.randomUUID(),
        nombre: nombre.value.trim(),
        marca: marca.value.trim(),
        medida: medida.value,
        porcion: leerNumero(porcion) || null,
        codigo: datos.codigo ?? '',
        ...valores,
        usado: datos.usado ?? Date.now(),
      };
      await conAviso(guardarAlimento(alimento), 'Guardado en Mis alimentos 💜');
      // Esperamos a que se cierre esta ventana antes de abrir la siguiente.
      setTimeout(() => alGuardar(alimento));
    },
    borrar: datos.id && alBorrar && {
      texto: 'Borrar',
      hacer: async () => { await conAviso(borrarAlimento(datos), 'Borrado'); alBorrar(); },
    },
  });
}

const filaAlimento = (alimento, lugar, elegir, editar) =>
  el('li', { class: 'fila', style: pintar(COLORES[lugar % COLORES.length]) },
    el('button', { type: 'button', class: 'fila', onclick: elegir },
      el('span', { class: 'texto' }, [alimento.nombre, alimento.marca].filter(Boolean).join(' · '),
        el('small', {}, `Cada 100 ${alimento.medida}: ${enCorto(alimento)}`))),
    editar && botonIcono('editar', `Editar ${alimento.nombre}`, editar));

function verMisAlimentos({ fecha, alCambiar }) {
  const lista = el('ul', { class: 'lista' });
  const otraVez = () => verMisAlimentos({ fecha, alCambiar });
  const mostrar = (filtro = '') => {
    const hallados = misAlimentos().filter((a) => `${a.nombre} ${a.marca}`.toLowerCase().includes(filtro.toLowerCase().trim()));
    lista.replaceChildren(...(hallados.length
      ? hallados.map((a, i) => filaAlimento(a, i,
        () => { cerrar(); elegirCantidad({ alimento: a, fecha, alCambiar }); },
        () => { cerrar(); editarAlimento(a, otraVez, otraVez); }))
      : [el('li', { class: 'suave' }, filtro ? 'No encontré ninguno con ese nombre.' : 'Todavía no guardaste ninguno. Cargá los de siempre, así después los elegís con un toque.')]));
  };
  const cerrar = ventana({
    titulo: 'Mis alimentos',
    contenido: [
      misAlimentos().length > 6 && campo('Filtrar', el('input', { type: 'search', oninput: ({ target }) => mostrar(target.value) })),
      lista,
      el('button', { type: 'button', class: 'boton ancho', onclick: () => { cerrar(); editarAlimento({}, otraVez); } }, 'Nuevo alimento'),
    ],
  });
  mostrar();
}

/* ---------- Buscar en Open Food Facts ---------- */

const creditos = () => el('p', { class: 'suave chico' }, 'Datos de ',
  el('a', { href: 'https://world.openfoodfacts.org', target: '_blank', rel: 'noopener noreferrer' }, 'Open Food Facts'),
  ' (licencia ODbL), cargados por la comunidad. Comparalos con la etiqueta.');

function buscarProducto({ fecha, alCambiar }) {
  const texto = el('input', { type: 'search', enterkeyhint: 'search', autocomplete: 'off', placeholder: 'Por ejemplo: yogur natural' });
  const donde = elegirDe({ ar: { nombre: 'De Argentina' }, todos: { nombre: 'De todo el mundo' } }, 'ar');
  const lista = el('ul', { class: 'lista' });
  const cerrar = ventana({
    titulo: 'Buscar producto',
    contenido: [campo('Nombre o marca', texto), campo('Productos', donde), lista, creditos()],
    guardar: 'Buscar',
    alGuardar: async () => {
      if (texto.value.trim().length < 3) return 'Escribí al menos 3 letras.';
      lista.replaceChildren(el('li', { class: 'suave' }, 'Buscando…'));
      try {
        const hallados = await buscarNombre(texto.value, donde.value === 'ar');
        lista.replaceChildren(...(hallados.length
          ? hallados.map((a, i) => filaAlimento(a, i, () => { cerrar(); elegirCantidad({ alimento: a, fecha, alCambiar }); }))
          : [el('li', { class: 'suave' }, 'No encontré nada. Probá con menos palabras, con todo el mundo, o cargalo en Mis alimentos.')]));
        return false;
      } catch (error) {
        lista.replaceChildren();
        return error.message;
      }
    },
  });
}

function escanearCodigo({ fecha, alCambiar }) {
  const video = el('video', { playsinline: true, muted: true, 'aria-label': 'Cámara' });
  video.muted = true;
  const estadoCamara = el('p', { class: 'suave', 'aria-live': 'polite' }, 'Acercá el código, bien derecho y con luz.');
  const codigo = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: 14 });
  let apagar = () => {};
  ventana({
    titulo: 'Escanear código',
    contenido: [el('div', { class: 'visor' }, video), estadoCamara, campo('O escribí el número', codigo), creditos()],
    guardar: 'Buscar',
    alCerrar: () => apagar(),
    alGuardar: async () => {
      const numeros = codigo.value.replace(/\D/g, '');
      if (!codigoValido(numeros)) return 'Ese número no parece completo. Revisá las cifras de abajo de las barras.';
      try {
        const alimento = alimentoConCodigo(numeros) ?? await buscarCodigo(numeros);
        if (!codigo.isConnected) return false; // cerraste la ventana mientras buscaba
        setTimeout(() => {
          const seguir = (a) => elegirCantidad({ alimento: a, fecha, alCambiar });
          if (alimento && alimento.kcal !== null) seguir(alimento);
          else {
            editarAlimento({
              ...(alimento ?? { codigo: numeros }),
              titulo: alimento ? 'Faltan datos' : 'No está en la base',
              aclaracion: 'Copiá los valores de la etiqueta y la próxima vez sale solo.',
            }, seguir);
          }
        });
      } catch (error) {
        return error.message;
      }
    },
  });
  apagar = escanear(video, {
    alLeer: (leido) => {
      codigo.value = leido;
      estadoCamara.textContent = '¡Lo leí! Buscando…';
      codigo.form.requestSubmit();
    },
    alProblema: (mensaje) => {
      video.parentElement.hidden = true;
      estadoCamara.textContent = mensaje;
    },
  });
}

/* ---------- Calculadora ---------- */

function abrirCalculadora(alCambiar) {
  const datos = estado.perfil.datos ?? {};
  const sexo = elegirDe({ mujer: { nombre: 'Mujer' }, hombre: { nombre: 'Hombre' } }, datos.sexo, 'Elegí');
  const edad = entradaNumero(datos.edad);
  const altura = entradaNumero(datos.altura);
  const peso = entradaNumero(serieDe('peso').at(-1)?.valor ?? datos.peso); // el último que anotaste en Progreso
  const actividad = elegirDe(ACTIVIDADES, datos.actividad, 'Elegí');
  const objetivo = elegirDe(OBJETIVOS, datos.objetivo, 'Elegí');
  ventana({
    titulo: 'Calculadora',
    guardar: 'Calcular',
    contenido: [
      el('div', { class: 'dos' }, campo('Sexo', sexo), campo('Edad', edad)),
      el('div', { class: 'dos' }, campo('Altura (cm)', altura), campo('Peso (kg)', peso)),
      campo('Actividad', actividad),
      campo('Objetivo', objetivo),
      el('p', { class: 'suave chico' }, 'La fórmula solo contempla esas dos opciones de sexo. Si estás embarazada, amamantando o con un tratamiento, no la uses: pedile los números a tu nutricionista.'),
    ],
    alGuardar: async () => {
      const entre = (control, minimo, maximo) => { const n = leerNumero(control); return n >= minimo && n <= maximo; };
      if (!sexo.value || !actividad.value || !objetivo.value) return 'Completá todas las opciones.';
      if (!entre(edad, 18, 100)) return 'La calculadora es para personas de 18 a 100 años.';
      if (!entre(altura, 120, 220)) return 'Escribí la altura en centímetros, por ejemplo 165.';
      if (!entre(peso, 30, 250)) return 'Escribí el peso en kilos, por ejemplo 60,5.';
      await conAviso(guardarPerfil({
        propia: null,
        datos: {
          sexo: sexo.value, edad: leerNumero(edad), altura: leerNumero(altura), peso: leerNumero(peso),
          actividad: actividad.value, objetivo: objetivo.value,
        },
      }), 'Meta calculada');
      alCambiar();
    },
  });
}

function abrirMetaPropia(alCambiar) {
  const controles = camposNutrientes(metaActual() ?? {});
  ventana({
    titulo: 'Meta de mi nutricionista',
    contenido: [el('p', { class: 'suave' }, 'Poné los números que te dieron. Lo que no tengas, dejalo vacío.'), ...mostrarNutrientes(controles)],
    alGuardar: async () => {
      const { valores, problema } = leerNutrientes(controles);
      if (problema) return problema;
      if (!valores.kcal) return 'Completá la energía en kcal.';
      await conAviso(guardarPerfil({ propia: valores }), 'Meta guardada');
      alCambiar();
    },
    borrar: estado.perfil.propia && {
      texto: 'Quitar esta meta',
      hacer: async () => { await conAviso(guardarPerfil({ propia: null })); alCambiar(); },
    },
  });
}

function tarjetaMeta(alCambiar) {
  const { datos, propia } = estado.perfil;
  const cuenta = datos && !propia && calcularMeta(datos);
  const meta = metaActual();
  return tarjeta('🧮 Mi meta diaria',
    meta
      ? el('p', {}, el('b', {}, `${entero(meta.kcal)} kcal`), ...NUTRIENTES.slice(1).filter(({ id }) => meta[id] !== null).map(({ id, nombre }) => ` · ${nombre.toLowerCase()} ${entero(meta[id])} g`))
      : el('p', {}, 'Calculá una referencia con tus datos, o cargá la meta que te dio tu nutricionista.'),
    cuenta && el('p', { class: 'suave chico' }, `Metabolismo basal: ${entero(cuenta.basal)} kcal. Gasto estimado: ${entero(cuenta.gasto)} kcal. Objetivo: ${OBJETIVOS[datos.objetivo].nombre.toLowerCase()}.`),
    cuenta?.sinRecorte && el('p', { class: 'chico' }, 'Con estos datos te muestro la meta para mantener. Si querés otro objetivo, charlalo antes con tu nutricionista.'),
    propia && el('p', { class: 'suave chico' }, 'Es la meta que cargaste vos.'),
    el('p', { class: 'aclaracion' }, 'Confirmalo con tu nutricionista'),
    el('div', { class: 'botones' },
      el('button', { type: 'button', class: 'boton', onclick: () => abrirCalculadora(alCambiar) }, datos ? 'Recalcular' : 'Calcular'),
      el('button', { type: 'button', class: 'boton secundario', onclick: () => abrirMetaPropia(alCambiar) }, 'Cargar mi meta')));
}

/* ---------- Pantalla ---------- */

const ancho = (valor, meta) => `width:${meta ? Math.min(100, (valor / meta) * 100) : 0}%`;

function escena(fecha, comidas, total) {
  const meta = metaActual();
  const mensaje = fecha > hoy() ? 'Este día todavía no llegó.'
    : comidas.length ? '¡Anotado! Comer rico y variado también es cuidarte.'
      : fecha === hoy() ? '¿Qué comiste rico hoy?' : 'Podés completar este día si querés.';
  return el('section', { class: 'escena', 'aria-label': 'Totales del día' },
    paisaje(fecha === hoy() ? momentoDelDia() : 'dia'),
    el('div', { class: 'globo' }, el('p', {}, mensaje)),
    el('div', { class: 'brisa' }, mascota({ animo: 'feliz', objeto: '🍎' })),
    el('div', { class: 'tablero' },
      el('div', { class: 'numeros' },
        el('strong', {}, entero(total.kcal)),
        el('span', {}, meta ? `de ${entero(meta.kcal)} kcal` : 'kcal')),
      meta && el('div', { class: 'rio' }, el('i', { style: ancho(total.kcal, meta.kcal) })),
      el('div', { class: 'macros' }, NUTRIENTES.slice(1).map(({ id, nombre }, i) =>
        el('div', { style: pintar(['orquidea', 'celeste', 'azul'][i]) },
          el('small', {}, nombre),
          el('b', {}, `${entero(total[id])}${meta?.[id] ? ` / ${entero(meta[id])}` : ''} g`),
          meta?.[id] > 0 && el('span', { class: 'medidor' }, el('i', { style: ancho(total[id], meta[id]) })))))));
}

export function dibujarComidas(contenedor, irAFecha) {
  const { fecha } = estado;
  const comidas = comidasDe(fecha);
  const alCambiar = () => dibujarComidas(contenedor, irAFecha);
  const datos = { fecha, alCambiar };

  const opcion = (color, emoji, texto, abrir) => el('button', {
    type: 'button', class: 'tarjetita', style: pintar(color), onclick: () => abrir(datos),
  }, el('span', { 'aria-hidden': 'true' }, emoji), el('b', {}, texto));

  const delMomento = ([id, { nombre, emoji }]) => {
    const suyas = comidas.filter((c) => c.momento === id);
    return suyas.length > 0 && tarjeta(`${emoji} ${nombre}`,
      el('ul', { class: 'lista' }, suyas.map((comida) => el('li', {}, el('button', {
        type: 'button',
        class: 'fila',
        'aria-label': `Editar ${comida.nombre}`,
        onclick: () => (comida.por100 ? elegirCantidad : anotarAMano)({ comida, ...datos }),
      },
      el('span', { class: 'texto' }, comida.nombre,
        el('small', {}, `${comida.cantidad ? `${numero(comida.cantidad)} ${comida.medida} · ` : ''}${enCorto(comida)}`)))))));
  };

  contenedor.replaceChildren(...[
    escena(fecha, comidas, sumarNutrientes(comidas)),
    fecha <= hoy() && el('div', { class: 'tarjetitas de-a-dos' },
      opcion('violeta', '💜', 'Mis alimentos', verMisAlimentos),
      opcion('celeste', '🔎', 'Buscar producto', buscarProducto),
      opcion('orquidea', '📷', 'Escanear código', escanearCodigo),
      opcion('azul', '✏️', 'Cargar a mano', anotarAMano)),
    ...Object.entries(MOMENTOS).map(delMomento),
    tarjetaMeta(alCambiar),
    tarjeta('🏷️ Foto de etiqueta', el('p', { class: 'suave' }, 'Disponible cuando conectes la IA. Por ahora podés copiar los valores en Mis alimentos.')),
  ].filter(Boolean));
}
