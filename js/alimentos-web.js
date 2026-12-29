// Busca productos en Open Food Facts, una base gratuita y colaborativa.
// Sus límites: 15 lecturas y 10 búsquedas por minuto. Acá usamos un poco menos.
// Los navegadores no dejan cambiar el User-Agent, así que la app se presenta en la dirección.
const QUIEN_SOY = 'app_name=DiarioPersonal&app_version=1.0';

const usos = { leer: [], buscar: [] };
const LIMITE = { leer: 12, buscar: 8 };
const yaVistos = new Map(); // para no pedir dos veces lo mismo

async function pedir(tipo, url) {
  if (yaVistos.has(url)) return yaVistos.get(url);
  const ahora = Date.now();
  usos[tipo] = usos[tipo].filter((t) => ahora - t < 60000);
  if (usos[tipo].length >= LIMITE[tipo]) throw new Error('Hiciste muchas búsquedas seguidas. Esperá un minutito y probá otra vez.');
  usos[tipo].push(ahora);

  let respuesta;
  const corte = new AbortController();
  const reloj = setTimeout(() => corte.abort(), 15000);
  try {
    respuesta = await fetch(url, { signal: corte.signal });
    if (respuesta.status === 404) return null;
    if (!respuesta.ok) throw new Error();
    const datos = await respuesta.json();
    yaVistos.set(url, datos);
    return datos;
  } catch {
    throw new Error(respuesta
      ? 'La base de alimentos no está respondiendo. Probá en un rato o cargalo a mano.'
      : 'No pude conectarme. Para buscar necesitás internet; también podés cargarlo a mano.');
  } finally {
    clearTimeout(reloj);
  }
}

const cantidadOnada = (n) => (n != null && n !== '' && Number.isFinite(Number(n)) && Number(n) >= 0 ? Math.round(Number(n) * 100) / 100 : null);

function aAlimento({ codigo, nombre, marca, porcion, medida, kcal, kj, prot, carb, gras }) {
  const energia = cantidadOnada(kcal) ?? (cantidadOnada(kj) === null ? null : Math.round(kj / 4.184));
  return {
    nombre: nombre || 'Producto sin nombre',
    marca: marca || '',
    codigo: codigo || '',
    medida: medida === 'ml' ? 'ml' : 'g',
    porcion: cantidadOnada(porcion) || null,
    kcal: energia,
    prot: cantidadOnada(prot),
    carb: cantidadOnada(carb),
    gras: cantidadOnada(gras),
  };
}

// Devuelve el producto, o null si no está en la base.
export async function buscarCodigo(codigo) {
  const campos = 'code,product_name,product_name_es,brands,serving_quantity,nutrition';
  const datos = await pedir('leer', `https://world.openfoodfacts.org/api/v3.6/product/${codigo}.json?fields=${campos}&${QUIEN_SOY}`);
  const producto = datos?.product;
  if (!producto) return null;
  const tabla = producto.nutrition?.aggregated_set;
  // Solo sirven los valores cada 100 g o 100 ml.
  const cada100 = /^100/.test(tabla?.per ?? '') ? tabla.nutrients ?? {} : {};
  return aAlimento({
    codigo,
    nombre: producto.product_name_es || producto.product_name,
    marca: producto.brands,
    porcion: producto.serving_quantity,
    medida: tabla?.per === '100ml' ? 'ml' : 'g',
    kcal: cada100['energy-kcal']?.value,
    kj: cada100['energy-kj']?.value ?? cada100.energy?.value,
    prot: cada100.proteins?.value,
    carb: cada100.carbohydrates?.value,
    gras: cada100.fat?.value,
  });
}

// Busca por nombre. Los códigos que empiezan con 779 son de Argentina.
export async function buscarNombre(texto, soloArgentina) {
  const limpio = texto.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!limpio) return [];
  const consulta = soloArgentina ? `(${limpio}) AND code:779*` : limpio;
  const campos = 'code,product_name,product_name_es,brands,serving_quantity,nutriments';
  const datos = await pedir('buscar', `https://search.openfoodfacts.org/search?langs=es&page_size=20&fields=${campos}&q=${encodeURIComponent(consulta)}`);
  return (datos?.hits ?? []).map((p) => aAlimento({
    codigo: p.code,
    nombre: p.product_name_es || p.product_name,
    marca: [p.brands ?? []].flat().map((m) => m.replace(/^[a-z]{2}:/, '')).join(', '),
    porcion: p.serving_quantity,
    kcal: p.nutriments?.['energy-kcal_100g'],
    kj: p.nutriments?.['energy-kj_100g'],
    prot: p.nutriments?.proteins_100g,
    carb: p.nutriments?.carbohydrates_100g,
    gras: p.nutriments?.fat_100g,
  })).filter((a) => a.kcal !== null);
}
