// Ayudas para trabajar con fechas. Cada día se guarda como texto "2027-01-31".

// En JavaScript el domingo es 0 y el sábado 6. Acá los ordenamos de lunes a domingo.
export const DIAS = [
  { n: 1, corto: 'Lun', nombre: 'lunes' },
  { n: 2, corto: 'Mar', nombre: 'martes' },
  { n: 3, corto: 'Mié', nombre: 'miércoles' },
  { n: 4, corto: 'Jue', nombre: 'jueves' },
  { n: 5, corto: 'Vie', nombre: 'viernes' },
  { n: 6, corto: 'Sáb', nombre: 'sábado' },
  { n: 0, corto: 'Dom', nombre: 'domingo' },
];

export function aTexto(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mes}-${dia}`;
}

// Usamos el mediodía para que ningún cambio de hora nos corra de día.
export function aFecha(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number);
  return new Date(anio, mes - 1, dia, 12);
}

export const hoy = () => aTexto(new Date());

export function sumarDias(texto, cantidad) {
  const fecha = aFecha(texto);
  fecha.setDate(fecha.getDate() + cantidad);
  return aTexto(fecha);
}

// Cuántos días hay de una fecha a otra.
export const diasEntre = (desde, hasta) => Math.round((aFecha(hasta) - aFecha(desde)) / 86400000);

export const diaDeSemana = (texto) => aFecha(texto).getDay();

export const lunesDe = (texto) => sumarDias(texto, -((diaDeSemana(texto) + 6) % 7));

// "28 dic al 3 ene"
export function rangoDeSemana(texto) {
  const corto = (t) => {
    const mes = aFecha(t).toLocaleDateString('es-AR', { month: 'long' }).slice(0, 3);
    return `${aFecha(t).getDate()} ${mes}`;
  };
  return `${corto(lunesDe(texto))} al ${corto(sumarDias(lunesDe(texto), 6))}`;
}

export const nombreDelDia = (texto) => DIAS.find((d) => d.n === diaDeSemana(texto)).nombre;

// "06:15" -> "6:15", y con hora de fin "7:00 a 7:40".
export const horario = ({ desde, hasta }) =>
  [desde, hasta].filter(Boolean).map((h) => h.replace(/^0/, '')).join(' a ');

export const diaYMes = (texto, conAnio = true) =>
  aFecha(texto).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: conAnio ? 'numeric' : undefined });
