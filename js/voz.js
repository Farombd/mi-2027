// Voz, plan A: el reconocimiento que trae el navegador (Web Speech API).
// El plan B (grabar y transcribir por el servidor) llega en la Fase 8.

const Reconocedor = () => window.SpeechRecognition ?? window.webkitSpeechRecognition;

export const hayVoz = () => Boolean(Reconocedor());

const PROBLEMAS = {
  'not-allowed': 'No tengo permiso para usar el micrófono. Podés activarlo en los ajustes del iPhone, o escribirlo abajo.',
  'service-not-allowed': 'El iPhone no deja usar la voz acá. Fijate que Dictado esté activado en Ajustes > General > Teclado, o escribilo abajo.',
  'audio-capture': 'No encontré el micrófono. Escribilo abajo.',
  network: 'Para escucharte necesito internet. Mientras tanto, escribilo abajo.',
  'no-speech': 'No te escuché. Tocá el micrófono y probá otra vez.',
  'language-not-supported': 'La voz en español no está disponible en este dispositivo. Escribilo abajo.',
};

// Empieza a escuchar. alTexto recibe lo que vas diciendo; alFin, la frase completa.
// Devuelve una función para cortar.
export function escuchar({ alTexto, alFin, alProblema }) {
  const oido = new (Reconocedor())();
  oido.lang = 'es-AR';
  oido.interimResults = true;
  oido.continuous = false;
  let frase = '';
  let problema = '';

  oido.onresult = (evento) => {
    frase = Array.from(evento.results, (r) => r[0].transcript).join(' ').replace(/\s+/g, ' ').trim();
    alTexto(frase);
  };
  oido.onerror = (evento) => {
    if (evento.error !== 'aborted') problema = PROBLEMAS[evento.error] ?? 'No pude escucharte. Probá otra vez o escribilo abajo.';
  };
  // Safari a veces no avisa que la frase terminó: al cortar usamos lo último que oyó.
  oido.onend = () => {
    if (frase) alFin(frase);
    else alProblema(problema || PROBLEMAS['no-speech']);
  };
  try {
    oido.start();
  } catch {
    alProblema(PROBLEMAS['service-not-allowed']);
  }
  return () => oido.stop();
}
