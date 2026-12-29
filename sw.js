// Guarda los archivos de la app en el teléfono para que abra sin internet.
// IMPORTANTE: cada vez que cambia algún archivo, hay que subir el número de VERSION.
const VERSION = 13;
const CACHE = `mi2027-v${VERSION}`;

const ARCHIVOS = [
  './',
  'manifest.webmanifest',
  'css/agenda.css',
  'css/comidas.css',
  'css/dibujos.css',
  'css/entreno.css',
  'css/estilos.css',
  'css/estudio.css',
  'css/progreso.css',
  'css/vida.css',
  'css/dia.css',
  'iconos/icono-180.png',
  'iconos/icono-192.png',
  'iconos/icono-512.png',
  'js/agenda.js',
  'js/alimentos-web.js',
  'js/app.js',
  'js/codigo-barras.js',
  'js/cofre.js',
  'js/comidas.js',
  'js/copia.js',
  'js/datos-iniciales.js',
  'js/db.js',
  'js/dibujos.js',
  'js/dragona.js',
  'js/ejercicios.js',
  'js/entreno.js',
  'js/estado.js',
  'js/estilo-habitos.js',
  'js/estudio.js',
  'js/fechas.js',
  'js/gastos.js',
  'js/grafico.js',
  'js/interpretar.js',
  'js/nutricion.js',
  'js/progreso.js',
  'js/ayuno.js',
  'js/ropa.js',
  'js/tema.js',
  'js/ui.js',
  'js/voz.js',
  'js/secciones/ajustes.js',
  'js/secciones/aprender.js',
  'js/secciones/asistente.js',
  'js/secciones/comidas.js',
  'js/secciones/entreno.js',
  'js/secciones/estudio.js',
  'js/secciones/gastos.js',
  'js/secciones/hoy.js',
  'js/secciones/mas.js',
  'js/secciones/progreso.js',
  'js/secciones/proxima.js',
  'js/secciones/registro.js',
  'js/secciones/ropa.js',
  'js/secciones/semana.js',
  'js/secciones/simulacro.js',
  'js/secciones/suplementos.js',
];

self.addEventListener('install', (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(ARCHIVOS.map((archivo) => new Request(archivo, { cache: 'reload' })))));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(caches.keys()
    .then((nombres) => Promise.all(nombres
      .filter((n) => n.startsWith('mi2027-') && n !== CACHE)
      .map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// La app nos avisa cuando tocaste "Actualizar".
self.addEventListener('message', (evento) => {
  if (evento.data === 'actualizar') self.skipWaiting();
});

self.addEventListener('fetch', (evento) => {
  const { request } = evento;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const buscado = request.mode === 'navigate' ? './' : request;
  evento.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(buscado))
    .then((guardado) => guardado ?? fetch(request)));
});
