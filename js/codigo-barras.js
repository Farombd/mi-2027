// Lee códigos de barras EAN (los de los productos) con la cámara, sin mandar nada a internet.

// Ancho de las 4 barras de cada número, del 0 al 9.
const ANCHOS = ['3211', '2221', '2122', '1411', '1132', '1231', '1114', '1312', '1213', '3112']
  .map((t) => [...t].map(Number));
const AL_REVES = ANCHOS.map((a) => [...a].reverse());
// El primer número de un EAN-13 está escondido en qué juego usa cada cifra de la izquierda.
const PRIMERA = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

// La última cifra es un control: sirve para saber si el código se leyó bien.
export function codigoValido(codigo) {
  if (!/^(\d{8}|\d{12,14})$/.test(codigo)) return false;
  const cifras = [...codigo].map(Number).reverse();
  return cifras.reduce((suma, c, i) => suma + c * (i % 2 ? 3 : 1), 0) % 10 === 0;
}

// Convierte una línea de brillos en tramos claros y oscuros.
function tramosDe(brillos) {
  const n = brillos.length;
  const acumulado = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) acumulado[i + 1] = acumulado[i] + brillos[i];
  const radio = Math.max(8, Math.round(n / 20));
  const tramos = [];
  let oscuro = null;
  let antes = 0;
  let borde = 0;
  let cruce = 0;
  for (let i = 0; i < n; i++) {
    const desde = Math.max(0, i - radio);
    const hasta = Math.min(n, i + radio + 1);
    // Oscuro es estar por debajo del brillo promedio de alrededor.
    const ahora = brillos[i] - (acumulado[hasta] - acumulado[desde]) / (hasta - desde);
    // El borde exacto está entre dos puntos: lo calculamos con decimales.
    if (i && antes * ahora <= 0 && antes !== ahora) cruce = i - 1 + antes / (antes - ahora);
    antes = ahora;
    // Los saltitos chicos son ruido de la cámara, no barras.
    if (Math.abs(ahora) < 6 || (ahora < 0) === oscuro) continue;
    if (oscuro !== null) tramos.push({ oscuro, largo: cruce - borde });
    oscuro = ahora < 0;
    borde = cruce;
  }
  tramos.push({ oscuro, largo: n - borde });
  return tramos;
}
function leerCifra(largos, conReves) {
  const total = largos.reduce((a, b) => a + b, 0);
  let mejor = { error: 1.9 };
  const probar = (juego, letra) => juego.forEach((patron, cifra) => {
    const error = patron.reduce((suma, ancho, i) => suma + Math.abs((largos[i] * 7) / total - ancho), 0);
    if (error < mejor.error) mejor = { cifra, letra, error };
  });
  probar(ANCHOS, 'L');
  if (conReves) probar(AL_REVES, 'G');
  return mejor.cifra === undefined ? null : mejor;
}

function leerDesde(largos, porLado) {
  const total = largos.reduce((a, b) => a + b, 0);
  const modulo = total / (porLado * 14 + 11);
  const esGuarda = (desde, cuantos) =>
    largos.slice(desde, desde + cuantos).every((l) => l > modulo * 0.3 && l < modulo * 2);
  const centro = 3 + porLado * 4;
  if (!esGuarda(0, 3) || !esGuarda(centro, 5) || !esGuarda(largos.length - 3, 3)) return null;

  let cifras = '';
  let letras = '';
  let dudas = 0;
  for (let i = 0; i < porLado * 2; i++) {
    const izquierda = i < porLado;
    const inicio = (izquierda ? 3 : 8) + i * 4;
    const leida = leerCifra(largos.slice(inicio, inicio + 4), izquierda && porLado === 6);
    if (!leida) return null;
    cifras += leida.cifra;
    dudas += leida.error;
    if (izquierda) letras += leida.letra;
  }
  // Si en promedio las barras no calzan bien, mejor seguir mirando que leer mal.
  if (dudas / (porLado * 2) > 0.75) return null;
  if (porLado === 6) {
    const primera = PRIMERA.indexOf(letras);
    if (primera < 0) return null;
    cifras = primera + cifras;
  }
  return codigoValido(cifras) ? cifras : null;
}

// Marca más los bordes, para cuando la cámara no llegó a enfocar.
const enfocar = (brillos, d) => Array.from(brillos, (b, i) =>
  b * 3 - (brillos[i - d] ?? b) - (brillos[i + d] ?? b));

export function leerLinea(brillos) {
  const enfocadas = [0, 4, 7].map((d) => (d ? enfocar(brillos, d) : brillos));
  for (const linea of enfocadas.flatMap((l) => [l, Array.from(l).reverse()])) {
    const tramos = tramosDe(linea);
    for (let i = 0; i < tramos.length; i++) {
      if (!tramos[i].oscuro) continue;
      for (const [cuantos, porLado] of [[59, 6], [43, 4]]) {
        if (i + cuantos > tramos.length) continue;
        const codigo = leerDesde(tramos.slice(i, i + cuantos).map((t) => t.largo), porLado);
        if (codigo) return codigo;
      }
    }
  }
  return null;
}

const FILAS = 8; // promediar varias filas saca ruido

// Prueba varias alturas de la imagen y devuelve el código, o null.
export function leerImagen(contexto, ancho, alto) {
  for (const altura of [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65]) {
    const { data } = contexto.getImageData(0, Math.floor(alto * altura), ancho, FILAS);
    const brillos = new Float32Array(ancho);
    for (let i = 0; i < data.length; i += 4) {
      brillos[(i / 4) % ancho] += (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / FILAS;
    }
    const codigo = leerLinea(brillos);
    if (codigo) return codigo;
  }
  return null;
}

// Abre la cámara de atrás en el video. Devuelve una función para apagarla.
export function escanear(video, { alLeer, alProblema }) {
  let camara = null;
  let apagada = false;
  let reloj;
  const apagar = () => {
    apagada = true;
    clearTimeout(reloj);
    camara?.getTracks().forEach((t) => t.stop());
  };

  (async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error();
      camara = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (apagada) { apagar(); return; }
      video.srcObject = camara;
      await video.play();
    } catch (error) {
      if (apagada) return;
      alProblema(error.name === 'NotAllowedError'
        ? 'No tengo permiso para usar la cámara. Podés escribir el número abajo.'
        : 'No pude abrir la cámara. Podés escribir el número abajo.');
      return;
    }
    const lienzo = document.createElement('canvas');
    const contexto = lienzo.getContext('2d', { willReadFrequently: true });
    let anterior = null;
    const mirar = () => {
      if (apagada) return;
      if (video.videoWidth) {
        lienzo.width = video.videoWidth;
        lienzo.height = video.videoHeight;
        contexto.drawImage(video, 0, 0);
        const codigo = leerImagen(contexto, lienzo.width, lienzo.height);
        // Lo damos por bueno cuando sale igual dos veces.
        if (codigo && codigo === anterior) {
          apagar();
          alLeer(codigo);
          return;
        }
        anterior = codigo ?? anterior;
      }
      reloj = setTimeout(mirar, 120);
    };
    mirar();
  })();
  return apagar;
}
