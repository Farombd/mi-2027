// Entiende frases como "turno con la dentista el jueves a las 15".
// Usa reglas simples, sin IA. Devuelve { texto, fecha, hora }; sin fecha, es una nota.
import { hoy, sumarDias, diaDeSemana, aFecha } from './fechas.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const NUMEROS = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
const SEMANA = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
const DIA = '(lunes|martes|mi[ée]rcoles|jueves|viernes|s[áa]bado|domingo)';
const ANTES = '(?:para |del |de )?(?:el |este |la )?(?:pr[óo]ximo |d[íi]a )?';

const dos = (n) => String(n).padStart(2, '0');
const sinTildes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const aNumero = (t) => (/^\d/.test(t) ? Number(t) : NUMEROS.indexOf(t.toLowerCase()));

// Arma la fecha y revisa que exista. Sin año, elige la próxima que venga.
function fechaDe(dia, mes, anio, ahora) {
  const armar = (a) => `${a}-${dos(mes)}-${dos(dia)}`;
  const base = Number(ahora.slice(0, 4));
  let texto = armar(anio ? Number(anio) + (Number(anio) < 100 ? 2000 : 0) : base);
  if (!anio && texto < ahora) texto = armar(base + 1);
  const fecha = aFecha(texto);
  return fecha.getDate() === Number(dia) && fecha.getMonth() + 1 === Number(mes) ? texto : '';
}

export function interpretar(frase, ahora = hoy(), horaActual = new Date().toTimeString().slice(0, 5)) {
  const original = frase.trim().replace(/\s+/g, ' ');
  let resto = ` ${original} `;
  let fecha = '';
  let hora = '';

  // Busca un patrón; si "usar" lo acepta, lo saca de la frase.
  const buscar = (patron, usar) => {
    const hallado = resto.match(new RegExp(`(?:^|[ ,])${patron}(?=[ ,.;]|$)`, 'i'));
    if (!hallado || usar(...hallado.slice(1)) === false) return false;
    resto = resto.replace(hallado[0], ' ');
    return true;
  };

  // "a la mañana" es una parte del día, no el día siguiente: la apartamos.
  let parte = '';
  let parteTexto = '';
  buscar('((?:a|por|de|en) la (ma[ñn]ana|tarde|noche|madrugada))', (todo, cual) => { parteTexto = todo; parte = cual.toLowerCase(); });
  if (!parte) buscar('esta (tarde|noche)', (cual) => { parte = cual.toLowerCase(); parteTexto = `esta ${parte}`; fecha = ahora; });

  // Horas: "a las 15", "a las 3 y media", "15:30", "15 hs", "al mediodía".
  const ponerHora = (h, minutos = '', sufijo = '') => {
    let horas = aNumero(h);
    let min = { media: 30, cuarto: 15 }[minutos.replace(/^.* /, '').toLowerCase()] ?? Number(minutos.replace(/\D/g, '') || 0);
    if (/menos/i.test(minutos)) { horas -= 1; min = 60 - min; }
    if (horas < 0 || horas > 23 || min > 59) return false;
    const tarde = /^p/i.test(sufijo) || parte === 'tarde' || parte === 'noche';
    const temprano = /^a/i.test(sufijo) || parte.startsWith('ma');
    // "a las 3" a secas suele ser a la tarde.
    if (horas < 12 && (tarde || (!temprano && horas >= 1 && horas <= 6 && !/^0/.test(h)))) horas += 12;
    hora = `${dos(horas)}:${dos(min)}`;
    return true;
  };
  const NUMERO = `(\\d{1,2}|${NUMEROS.slice(1).join('|')})`;
  const MINUTOS = '([:.]\\d{2}| y media| y cuarto| y \\d{1,2}| menos cuarto| menos \\d{1,2})?';
  const SUFIJO = '(?: ?(?:hs?|horas)\\.?)?(?: ?([ap]\\.? ?m\\.?))?';
  // eslint-disable-next-line no-unused-expressions
  buscar(`(?:a|para) las? ${NUMERO}${MINUTOS}${SUFIJO}`, ponerHora) ||
    buscar(`(\\d{1,2})([:]\\d{2})${SUFIJO}`, ponerHora) ||
    buscar('(\\d{1,2})([:.]\\d{2})? ?(?:hs|horas)', ponerHora) ||
    buscar('al mediod[íi]a', () => { hora = '12:00'; });

  // Fechas, de la más precisa a la más general.
  const ponerFecha = (dia, mes, anio) => {
    const armada = fechaDe(dia, mes, anio, ahora);
    if (!armada) return false;
    fecha = armada;
    return true;
  };
  const CON_DIA = `${ANTES}(?:(?:lunes|martes|mi[ée]rcoles|jueves|viernes|s[áa]bado|domingo) )?`;
  // eslint-disable-next-line no-unused-expressions
  buscar(`${CON_DIA}(\\d{1,2}) de (${MESES.join('|')}|setiembre)(?: del? (\\d{4}))?`, (d, m, a) =>
    ponerFecha(d, m.toLowerCase() === 'setiembre' ? 9 : MESES.indexOf(m.toLowerCase()) + 1, a)) ||
    buscar(`${CON_DIA}(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?`, ponerFecha) ||
    buscar('(?:para )?pasado ma[ñn]ana', () => { fecha = sumarDias(ahora, 2); }) ||
    buscar('(?:para )?ma[ñn]ana', () => { fecha = sumarDias(ahora, 1); }) ||
    buscar('(?:para )?hoy', () => { fecha = ahora; }) ||
    // "los lunes" es algo que se repite, no una fecha.
    new RegExp(` los ${DIA}`, 'i').test(resto) ||
    buscar(`${ANTES}${DIA}(?: que viene| pr[óo]ximo)?`, (d) => {
      const faltan = (SEMANA[sinTildes(d.toLowerCase())] - diaDeSemana(ahora) + 7) % 7;
      fecha = sumarDias(ahora, faltan || 7);
    });

  // Una hora sin día es hoy, o mañana si esa hora ya pasó.
  if (hora && !fecha) fecha = hora > horaActual ? ahora : sumarDias(ahora, 1);
  // "a la tarde" sin hora exacta queda escrito en el texto.
  if (parteTexto && !hora) resto += ` ${parteTexto}`;

  const texto = resto
    .replace(/\s+/g, ' ')
    .replace(/^[ ,.;]+|[ ,;]+$/g, '')
    .replace(/^(?:record[áa](?:me|r)?|acordate|acordame|anot[áa](?:me)?|agend[áa](?:me)?|nota)(?:[:,]| de| que)*(?= |$)/i, '')
    .replace(/^(?: ?que)? ?(?:tengo que |hay que )/i, '')
    .replace(/ (?:para|el|a|y|de)$/i, '')
    .trim();
  const limpio = texto || original;
  return { texto: limpio.charAt(0).toUpperCase() + limpio.slice(1), fecha, hora };
}
