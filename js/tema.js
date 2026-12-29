// Modo claro, nocturno o automático. Se carga antes que todo para que no parpadee al abrir.
(() => {
  const sistema = matchMedia('(prefers-color-scheme: dark)');
  let elegido = 'auto';
  try { elegido = localStorage.getItem('tema') ?? 'auto'; } catch { /* sin permiso: queda automático */ }
  const esOscuro = () => elegido === 'oscuro' || (elegido === 'auto' && sistema.matches);
  const aplicar = () => {
    document.documentElement.dataset.tema = esOscuro() ? 'oscuro' : 'claro';
    document.querySelector('meta[name="theme-color"]').content = esOscuro() ? '#191629' : '#f6f2fc';
  };
  sistema.addEventListener('change', aplicar);
  window.tema = {
    esOscuro,
    elegido: () => elegido,
    elegir(cual) {
      elegido = cual;
      try { localStorage.setItem('tema', cual); } catch { /* dura hasta cerrar la app */ }
      aplicar();
    },
  };
  aplicar();
})();
