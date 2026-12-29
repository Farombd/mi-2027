// Ajustes: editar la rutina y los hábitos, copia de seguridad e instalación.
import { estado, guardarConfig } from '../estado.js';
import { DIAS, hoy, diaDeSemana, diaYMes, horario } from '../fechas.js';
import { exportar, leerCopia, restaurar, aplicarPlan } from '../copia.js';
import { emojiDe, colorDe, pintar, elegirEmoji, elegirColor } from '../estilo-habitos.js';
import { el, icono, tarjeta, botonIcono, botonesDeDias, campo, ventana, avisar, conAviso, numero } from '../ui.js';

let diaElegido = diaDeSemana(hoy());
let pantalla;

export function dibujarAjustes(contenedor) {
  pantalla = contenedor;
  const foco = document.activeElement?.dataset.foco;
  contenedor.replaceChildren(...[tarjetaTema(), tarjetaRutina(), tarjetaHabitos(), tarjetaNatacion(), tarjetaNombre(), tarjetaCopia(), tarjetaInstalar()].filter(Boolean));
  if (foco) contenedor.querySelector(`[data-foco="${CSS.escape(foco)}"]`)?.focus({ preventScroll: true });
}

const redibujar = () => dibujarAjustes(pantalla);

async function guardarYDibujar(cual, exito) {
  await conAviso(guardarConfig(cual), exito);
  redibujar();
}

/* ---------- Modo nocturno y natación ---------- */

function tarjetaTema() {
  const opciones = [['auto', 'Automático'], ['claro', 'Claro'], ['oscuro', 'Nocturno']];
  return tarjeta('🌙 Modo nocturno',
    el('div', { class: 'elegir', role: 'group', 'aria-label': 'Modo' }, opciones.map(([id, nombre]) =>
      el('button', {
        type: 'button',
        'aria-pressed': String(window.tema.elegido() === id),
        'data-foco': `tema-${id}`,
        onclick: () => { window.tema.elegir(id); redibujar(); },
      }, nombre))),
    el('p', { class: 'suave chico' }, 'Automático sigue al iPhone: claro de día y nocturno de noche, si lo tenés así.'));
}

function tarjetaNatacion() {
  const hasta = el('input', {
    type: 'date',
    value: estado.ajustes.sinNatacionHasta ?? '',
    onchange: () => {
      estado.ajustes.sinNatacionHasta = hasta.value;
      guardarYDibujar('ajustes', hasta.value ? 'Natación en pausa' : 'Natación activa');
    },
  });
  const pausa = estado.ajustes.sinNatacionHasta;
  return tarjeta('🏊‍♀️ Pausa de natación',
    campo('Sin pileta hasta (inclusive)', hasta),
    el('p', { class: 'suave chico' }, pausa
      ? `Hasta el ${diaYMes(pausa)} no aparece ni baja tu puntaje. Después vuelve sola.`
      : 'Si la pileta cierra, poné hasta cuándo y natación deja de contar esos días.'),
    pausa && el('button', {
      type: 'button',
      class: 'boton secundario',
      onclick: () => { estado.ajustes.sinNatacionHasta = ''; guardarYDibujar('ajustes', 'Natación activa'); },
    }, 'Ya abrió la pileta'));
}

/* ---------- Rutina ---------- */

function tarjetaRutina() {
  const pasos = estado.rutina.dias[diaElegido];
  const { nombre } = DIAS.find((d) => d.n === diaElegido);
  const entreSemana = diaElegido >= 1 && diaElegido <= 5;
  return tarjeta('Mi rutina',
    el('p', { class: 'suave chico' }, `Estás viendo el ${nombre}. Tocá un horario para cambiarlo.`),
    botonesDeDias(DIAS, (n) => n === diaElegido, (n) => { diaElegido = n; redibujar(); }),
    el('ul', { class: 'lista' }, pasos.map((paso, i) => el('li', { style: pintar(colorDe(paso, i)) },
      el('button', { type: 'button', class: 'fila', onclick: () => editarPaso(paso) },
        el('span', { class: 'emoji', 'aria-hidden': 'true' }, emojiDe(paso)),
        el('span', { class: 'texto' }, el('small', {}, horario(paso)), paso.texto), icono('editar'))))),
    el('div', { class: 'botones' },
      el('button', { type: 'button', class: 'boton', onclick: () => editarPaso() }, 'Agregar horario'),
      entreSemana && el('button', { type: 'button', class: 'boton secundario', onclick: copiarALaSemana }, 'Copiar de lunes a viernes')));
}

function editarPaso(paso) {
  const texto = el('input', { type: 'text', value: paso?.texto ?? '', maxlength: 80, autocomplete: 'off' });
  const desde = el('input', { type: 'time', value: paso?.desde ?? '' });
  const hasta = el('input', { type: 'time', value: paso?.hasta ?? '' });
  const habito = el('select', {},
    el('option', { value: '' }, 'Ninguno'),
    estado.habitos.lista.filter((h) => h.tipo === 'tildar').map((h) =>
      el('option', { value: h.id, selected: h.id === paso?.habito }, h.nombre)));
  const pasos = estado.rutina.dias[diaElegido];
  const dibujito = elegirEmoji(paso ? emojiDe(paso) : '✨');
  const color = elegirColor(colorDe(paso ?? {}, paso ? pasos.indexOf(paso) : pasos.length));

  ventana({
    titulo: paso ? 'Cambiar horario' : 'Agregar horario',
    contenido: [
      campo('Qué hacés', texto),
      el('div', { class: 'dos' }, campo('Desde', desde), campo('Hasta (opcional)', hasta)),
      campo('Se tilda junto con el hábito', habito),
      el('div', { class: 'campo' }, el('span', {}, 'Dibujito'), dibujito.nodo),
      el('div', { class: 'campo' }, el('span', {}, 'Color'), color.nodo),
    ],
    alGuardar: async () => {
      if (!texto.value.trim()) return 'Escribí qué hacés en ese horario.';
      if (!desde.value) return 'Elegí la hora de inicio.';
      if (hasta.value && hasta.value <= desde.value) return 'La hora de fin tiene que ser después del inicio.';
      const nuevo = {
        id: paso?.id ?? crypto.randomUUID(),
        texto: texto.value.trim(),
        desde: desde.value,
        hasta: hasta.value,
        habito: habito.value,
        emoji: dibujito.valor(),
        color: color.valor(),
      };
      if (paso) Object.assign(paso, nuevo);
      else pasos.push(nuevo);
      pasos.sort((a, b) => a.desde.localeCompare(b.desde));
      await guardarYDibujar('rutina', 'Rutina guardada');
    },
    borrar: paso && {
      texto: 'Quitar de la rutina',
      hacer: () => {
        pasos.splice(pasos.indexOf(paso), 1);
        return guardarYDibujar('rutina', 'Horario quitado');
      },
    },
  });
}

function copiarALaSemana() {
  const { nombre } = DIAS.find((d) => d.n === diaElegido);
  ventana({
    titulo: `¿Copiar el ${nombre} a toda la semana?`,
    contenido: [el('p', {}, `De lunes a viernes va a quedar la misma rutina que el ${nombre}. El sábado y el domingo no cambian.`)],
    guardar: 'Copiar',
    alGuardar: async () => {
      for (const n of [1, 2, 3, 4, 5]) {
        if (n !== diaElegido) estado.rutina.dias[n] = structuredClone(estado.rutina.dias[diaElegido]);
      }
      await guardarYDibujar('rutina', 'Rutina copiada');
    },
  });
}

/* ---------- Hábitos ---------- */

function tarjetaHabitos() {
  const { lista } = estado.habitos;
  const mover = (i, direccion) => {
    [lista[i], lista[i + direccion]] = [lista[i + direccion], lista[i]];
    guardarYDibujar('habitos');
  };
  return tarjeta('Mis hábitos',
    el('p', { class: 'suave chico' }, 'Usá las flechas para cambiar el orden y el lápiz para editar.'),
    el('ul', { class: 'lista' }, lista.map((h, i) => el('li', { class: 'fila', style: pintar(colorDe(h, i)) },
      el('span', { class: 'emoji', 'aria-hidden': 'true' }, emojiDe(h)),
      el('span', { class: 'texto' }, h.nombre,
        h.tipo === 'contar' && el('small', {}, `Meta: ${numero(h.meta)} ${h.unidad}`)),
      el('span', { class: 'acciones-fila' },
        botonIcono('arriba', `Subir ${h.nombre}`, () => mover(i, -1), { disabled: i === 0, 'data-foco': `subir-${h.id}` }),
        botonIcono('abajo', `Bajar ${h.nombre}`, () => mover(i, 1), { disabled: i === lista.length - 1, 'data-foco': `bajar-${h.id}` }),
        botonIcono('editar', `Editar ${h.nombre}`, () => editarHabito(h)))))),
    el('div', { class: 'botones' },
      el('button', { type: 'button', class: 'boton', onclick: () => editarHabito() }, 'Agregar hábito')));
}

function editarHabito(habito) {
  const { lista } = estado.habitos;
  const nombre = el('input', { type: 'text', value: habito?.nombre ?? '', maxlength: 80, autocomplete: 'off' });
  const meta = el('input', { type: 'number', inputmode: 'decimal', step: 'any', min: 0, value: habito?.meta ?? 1 });
  const unidad = el('input', { type: 'text', value: habito?.unidad ?? 'veces', maxlength: 20, autocomplete: 'off' });
  const deA = el('input', { type: 'number', inputmode: 'decimal', step: 'any', min: 0, value: habito?.paso ?? 1 });
  const dibujito = elegirEmoji(habito ? emojiDe(habito) : '✨');
  const color = elegirColor(colorDe(habito ?? {}, habito ? lista.indexOf(habito) : lista.length));
  const dias = new Set(habito?.dias ?? DIAS.map((d) => d.n));
  const deConteo = el('div', {},
    el('div', { class: 'dos' }, campo('Meta por día', meta), campo('Unidad', unidad)),
    campo('Cuánto suma cada toque', deA));
  const tipo = el('select', { onchange: () => { deConteo.hidden = tipo.value !== 'contar'; } },
    el('option', { value: 'tildar' }, 'Tildar (hecho o no)'),
    el('option', { value: 'contar' }, 'Contar (vasos, horas, veces)'));
  tipo.value = habito?.tipo ?? 'tildar';
  deConteo.hidden = tipo.value !== 'contar';

  ventana({
    titulo: habito ? 'Editar hábito' : 'Agregar hábito',
    contenido: [
      campo('Nombre', nombre),
      !habito && campo('Cómo lo registrás', tipo),
      deConteo,
      el('div', { class: 'campo' }, el('span', {}, 'Qué días'),
        botonesDeDias(DIAS, (n) => dias.has(n), (n, boton) => {
          if (!dias.delete(n)) dias.add(n);
          boton.setAttribute('aria-pressed', String(dias.has(n)));
        })),
      el('div', { class: 'campo' }, el('span', {}, 'Dibujito'), dibujito.nodo),
      el('div', { class: 'campo' }, el('span', {}, 'Color'), color.nodo),
    ].filter(Boolean),
    alGuardar: async () => {
      if (!nombre.value.trim()) return 'Ponele un nombre al hábito.';
      if (!dias.size) return 'Elegí al menos un día.';
      const nuevo = {
        id: habito?.id ?? crypto.randomUUID(),
        nombre: nombre.value.trim(),
        tipo: tipo.value,
        dias: [...dias],
        emoji: dibujito.valor(),
        color: color.valor(),
      };
      if (tipo.value === 'contar') {
        if (!(Number(meta.value) > 0)) return 'La meta tiene que ser mayor que cero.';
        if (!(Number(deA.value) > 0)) return 'Cada toque tiene que sumar más que cero.';
        Object.assign(nuevo, { meta: Number(meta.value), unidad: unidad.value.trim(), paso: Number(deA.value) });
      }
      if (habito) Object.assign(habito, nuevo);
      else lista.push(nuevo);
      await guardarYDibujar('habitos', 'Hábito guardado');
    },
    borrar: habito && {
      texto: 'Quitar hábito',
      hacer: () => {
        lista.splice(lista.indexOf(habito), 1);
        return guardarYDibujar('habitos', 'Hábito quitado. Los días anteriores no cambian.');
      },
    },
  });
}

/* ---------- Tu nombre ---------- */

function tarjetaNombre() {
  const nombre = el('input', {
    type: 'text',
    maxlength: 30,
    autocomplete: 'off',
    value: estado.ajustes.nombre ?? '',
    onchange: () => {
      estado.ajustes.nombre = nombre.value.trim();
      conAviso(guardarConfig('ajustes'), 'Guardado 💜');
    },
  });
  return tarjeta('', campo('Tu nombre, para saludarte', nombre));
}

/* ---------- Copia de seguridad ---------- */

function tarjetaCopia() {
  const { ultimaCopia } = estado.ajustes;
  const archivo = el('input', {
    type: 'file',
    accept: '.json,application/json',
    hidden: true,
    onchange: () => { if (archivo.files[0]) importar(archivo.files[0]); archivo.value = ''; },
  });
  return tarjeta('Copia de seguridad',
    el('p', {}, 'Tus datos están solo en este dispositivo. Exportá una copia cada semana y guardala en Archivos o iCloud.'),
    el('p', { class: 'suave chico' }, ultimaCopia ? `Última copia: ${diaYMes(ultimaCopia)}` : 'Todavía no hiciste ninguna copia.'),
    el('div', { class: 'botones' },
      el('button', { type: 'button', class: 'boton', onclick: hacerCopia }, 'Exportar copia'),
      el('button', { type: 'button', class: 'boton secundario', onclick: () => archivo.click() }, 'Importar copia o plan')),
    archivo);
}

async function hacerCopia() {
  try {
    if (await exportar()) avisar('Copia lista');
    redibujar();
  } catch (error) {
    console.error(error);
    avisar('No pude exportar la copia. Probá de nuevo.');
  }
}

async function importar(archivo) {
  let copia;
  try {
    copia = await leerCopia(archivo);
  } catch (error) {
    avisar(error.message);
    return;
  }
  if (copia.plan) {
    ventana({
      titulo: '¿Cargar este plan?',
      contenido: [el('p', {}, 'Cambia tu rutina de todos los días y suma las mesas que falten. Lo que ya registraste no se toca.')],
      guardar: 'Cargar',
      alGuardar: async () => {
        await conAviso(aplicarPlan(copia), 'Plan cargado 💜');
        redibujar();
      },
    });
    return;
  }
  const cantidad = copia.datos.dias.length;
  ventana({
    titulo: '¿Reemplazar tus datos por esta copia?',
    contenido: [
      el('p', {}, `La copia tiene ${cantidad} ${cantidad === 1 ? 'día registrado' : 'días registrados'}. ` +
        'Todo lo que hay ahora en la app se borra y queda lo de la copia. No se puede deshacer.'),
    ],
    guardar: 'Reemplazar',
    alGuardar: async () => {
      await conAviso(restaurar(copia), 'Copia importada');
      redibujar();
    },
  });
}

/* ---------- Instalar ---------- */

function tarjetaInstalar() {
  if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) return null;
  return tarjeta('Instalar en el iPhone',
    el('ol', { class: 'pasos' },
      el('li', {}, 'Abrí esta página en Safari.'),
      el('li', {}, 'Tocá Compartir y elegí Agregar a inicio.'),
      el('li', {}, 'Usala siempre desde el ícono: Safari y la app instalada guardan los datos por separado.')));
}
