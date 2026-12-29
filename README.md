# Mi 2027

App personal para ordenar el día, pensada para iPhone. HTML, CSS y JavaScript, sin frameworks.

## Verla en la compu

```powershell
powershell -ExecutionPolicy Bypass -File herramientas\servidor.ps1
```

Después abrí http://localhost:8027

## Dónde está cada cosa

- `index.html`: la página que se abre.
- `css/estilos.css`: colores y diseño, en claro y oscuro.
- `css/dibujos.css`: paleta de colores, paisajes y animaciones.
- `js/dragona.js`: Brisa, la mascota.
- `js/dibujos.js`: los paisajes, los garabatos y los pétalos.
- `js/estilo-habitos.js`: emojis y colores de cada cosa.
- `js/app.js`: arranque y pestañas.
- `js/secciones/`: un archivo por sección.
- `js/datos-iniciales.js`: una rutina y hábitos de ejemplo. Los datos propios se cargan con Importar copia.
- `js/estado.js`: puntaje, racha y lo que se tilda.
- `js/agenda.js`: pendientes y notas.
- `js/interpretar.js`: entiende "mañana a las 15" y frases parecidas.
- `js/ejercicios.js`: los ejercicios, la técnica y las series según la fecha.
- `js/entreno.js`: pesos, tildes y natación de cada día.
- `js/nutricion.js` y `js/comidas.js`: cuentas de la calculadora y registro de comidas.
- `js/alimentos-web.js`: buscador de Open Food Facts. `js/codigo-barras.js`: lector con la cámara.
- `js/progreso.js` y `js/grafico.js`: peso, medidas, fotos y el gráfico.
- `js/estudio.js`: materias, repaso espaciado, plan de unidades y sorteo del bolillero.
- `js/tema.js`: modo claro, nocturno o automático.
- `js/ayuno.js`: horarios de ayuno y qué lo corta.
- `js/ropa.js`: ideas de ropa, combinaciones y bolso.
- `js/gastos.js`: montos, meses y categorías.
- `js/cofre.js`: cifra datos con una llave que sale de un PIN.
- `js/voz.js`: el micrófono (plan A).
- `js/db.js` y `js/copia.js`: datos guardados y copia de seguridad.
- `sw.js`: hace que ande sin internet. **Al cambiar cualquier archivo hay que subir `VERSION`**, y al agregar uno, sumarlo a la lista.

La clave de la API de Claude nunca va en este repositorio.
