// Sección Progreso: peso semanal con gráfico, medidas opcionales y fotos privadas.
import { estado } from '../estado.js';
import { hoy, diaYMes } from '../fechas.js';
import {
  MEDIDAS, registros, serieDe, guardarMedida, borrarMedida, prepararFoto, leerFotos, guardarFoto, borrarFoto,
} from '../progreso.js';
import { graficoDeLinea } from '../grafico.js';
import { el, tarjeta, campo, ventana, numero, conAviso, avisar, entradaNumero, leerNumero } from '../ui.js';
import { mascota, paisaje, momentoDelDia } from '../dibujos.js';

let elegida = 'peso'; // qué medida muestra el gráfico

/* ---------- Peso y medidas ---------- */

function anotar(alCambiar, registro) {
  const fecha = el('input', { type: 'date', value: registro?.fecha ?? hoy(), max: hoy(), disabled: Boolean(registro) });
  const controles = Object.fromEntries(MEDIDAS.map(({ id }) => [id, entradaNumero(registro?.[id])]));
  const etiqueta = ({ nombre, unidad }) => `${nombre} (${unidad})`;
  ventana({
    titulo: registro ? diaYMes(registro.fecha) : 'Anotar',
    contenido: [
      el('div', { class: 'dos' }, campo('Fecha', fecha), campo(etiqueta(MEDIDAS[0]), controles.peso)),
      el('p', { class: 'suave chico separado' }, 'Las medidas son opcionales.'),
      el('div', { class: 'tres' }, MEDIDAS.slice(1).map((m) => campo(etiqueta(m), controles[m.id]))),
    ],
    alGuardar: async () => {
      if (!fecha.value || fecha.value > hoy()) return 'Elegí una fecha de hoy o anterior.';
      // Si ese día ya tenía algo anotado, se completa en vez de perderse.
      const nuevo = registro ? { fecha: fecha.value } : { ...estado.medidas.get(fecha.value), fecha: fecha.value };
      for (const { id, nombre, minimo, maximo } of MEDIDAS) {
        const valor = leerNumero(controles[id]);
        if (valor === undefined || (valor !== null && (valor < minimo || valor > maximo))) {
          return `${nombre}: escribí un número entre ${minimo} y ${maximo}.`;
        }
        if (valor !== null) nuevo[id] = valor;
      }
      if (!MEDIDAS.some(({ id }) => nuevo[id])) return 'Completá al menos un dato.';
      await conAviso(guardarMedida(nuevo), 'Anotado 💜');
      alCambiar();
    },
    borrar: registro && {
      texto: 'Borrar',
      hacer: async () => { await conAviso(borrarMedida(registro.fecha), 'Borrado'); alCambiar(); },
    },
  });
}

function tarjetaMedidas(alCambiar) {
  const conDatos = MEDIDAS.filter(({ id }) => serieDe(id).length);
  const medida = conDatos.find(({ id }) => id === elegida) ?? conDatos[0];
  return tarjeta('Mi evolución',
    conDatos.length > 1 && el('div', { class: 'elegir', role: 'group', 'aria-label': 'Qué mostrar' }, conDatos.map(({ id, nombre }) =>
      el('button', {
        type: 'button',
        'aria-pressed': String(id === medida.id),
        onclick: () => { elegida = id; alCambiar(); },
      }, nombre))),
    medida
      ? graficoDeLinea({ ...medida, serie: serieDe(medida.id) })
      : el('p', { class: 'suave' }, 'Anotá tu peso una vez por semana, si querés, más o menos a la misma hora. Acá vas a ver la línea.'),
    medida?.id === 'peso' && el('p', { class: 'suave chico separado' }, 'El peso sube y baja por el agua, el ciclo, la sal o el entreno. Un número suelto dice poco.'),
    el('button', { type: 'button', class: 'boton ancho', onclick: () => anotar(alCambiar) }, 'Anotar'),
    conDatos.length > 0 && el('details', {},
      el('summary', {}, 'Ver todos los registros'),
      el('ul', { class: 'lista' }, registros().reverse().map((r) => el('li', {}, el('button', {
        type: 'button',
        class: 'fila',
        onclick: () => anotar(alCambiar, r),
      }, el('span', { class: 'texto' }, diaYMes(r.fecha),
        el('small', {}, MEDIDAS.filter(({ id }) => r[id]).map(({ id, nombre, unidad }) => `${nombre} ${numero(r[id])} ${unidad}`).join(' · ')))))))));
}

/* ---------- Fotos ---------- */

function verFoto(foto, alCambiar) {
  const cerrar = ventana({
    titulo: diaYMes(foto.fecha),
    contenido: [
      el('img', { class: 'foto-grande', src: foto.url, alt: `Foto de progreso del ${diaYMes(foto.fecha)}` }),
      el('button', {
        type: 'button',
        class: 'boton ancho',
        onclick: async () => {
          const archivo = new File([foto.imagen], `progreso-${foto.fecha}.jpg`, { type: 'image/jpeg' });
          if (navigator.canShare?.({ files: [archivo] })) await navigator.share({ files: [archivo] }).catch(() => {});
          else el('a', { href: foto.url, download: archivo.name }).click();
        },
      }, 'Guardar una copia'),
      el('button', {
        type: 'button',
        class: 'boton secundario ancho',
        onclick: () => {
          cerrar();
          ventana({
            titulo: '¿Borrar esta foto?',
            contenido: [el('p', {}, `Es la del ${diaYMes(foto.fecha)}. No se puede recuperar.`)],
            guardar: 'Borrar',
            alGuardar: async () => { await conAviso(borrarFoto(foto), 'Foto borrada'); alCambiar(); },
          });
        },
      }, 'Borrar foto'),
    ],
  });
}

async function agregarFoto(archivo, alCambiar) {
  let imagen;
  try {
    imagen = await prepararFoto(archivo);
  } catch (error) {
    avisar(error.message);
    return;
  }
  const url = URL.createObjectURL(imagen);
  const fecha = el('input', { type: 'date', value: hoy(), max: hoy() });
  ventana({
    titulo: 'Nueva foto',
    contenido: [el('img', { class: 'foto-grande', src: url, alt: 'La foto que elegiste' }), campo('Fecha', fecha)],
    alCerrar: () => URL.revokeObjectURL(url),
    alGuardar: async () => {
      if (!fecha.value || fecha.value > hoy()) return 'Elegí una fecha de hoy o anterior.';
      await conAviso(guardarFoto(imagen, fecha.value), 'Foto guardada en este dispositivo 💜');
      alCambiar();
    },
  });
}

function tarjetaFotos(alCambiar) {
  const galeria = el('div', { class: 'fotos' });
  leerFotos().then((fotos) => {
    galeria.replaceChildren(...fotos.map((foto) => el('button', { type: 'button', onclick: () => verFoto(foto, alCambiar) },
      el('img', { src: foto.url, alt: `Foto del ${diaYMes(foto.fecha)}`, loading: 'lazy' }),
      el('small', {}, diaYMes(foto.fecha, foto.fecha.slice(0, 4) !== hoy().slice(0, 4))))));
  }).catch((error) => { console.error(error); galeria.textContent = 'No pude abrir las fotos.'; });
  const elegir = el('input', {
    type: 'file',
    accept: 'image/*',
    hidden: true,
    onchange: ({ target }) => {
      if (target.files[0]) agregarFoto(target.files[0], alCambiar);
      target.value = '';
    },
  });
  return tarjeta('📷 Mis fotos',
    el('p', { class: 'suave chico' }, 'Quedan solo en este dispositivo: no se suben a ningún lado ni entran en la copia de seguridad. Para no perderlas, abrí cada una y tocá “Guardar una copia”.'),
    galeria,
    elegir,
    el('button', { type: 'button', class: 'boton ancho', onclick: () => elegir.click() }, 'Agregar foto'));
}

/* ---------- Pantalla ---------- */

export function dibujarProgreso(contenedor) {
  const alCambiar = () => dibujarProgreso(contenedor);
  contenedor.replaceChildren(
    el('section', { class: 'escena' },
      paisaje(momentoDelDia()),
      el('div', { class: 'globo' }, el('p', {}, 'Tu progreso es mucho más que un número: también es dormir, moverte y sentirte bien.')),
      el('div', { class: 'brisa' }, mascota({ animo: 'feliz', objeto: '📈' }))),
    tarjetaMedidas(alCambiar),
    tarjetaFotos(alCambiar));
}
