/* CÓMODO · Ponte cómodo
   Sin dependencias. Las posiciones se miden al cargar y al cambiar de tamaño;
   en cada fotograma solo se lee scrollY y se escriben transform. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const mqFine = matchMedia('(hover: hover) and (pointer: fine)');
  const mqMovil = matchMedia('(max-width: 759px)');
  let reduce = mqReduce.matches;

  const cabecera = $('.cabecera');
  const boton = $('.nav__boton');
  const lista = $('#menu');
  const enlaces = $$('.nav__enlace');
  const carta = $('.carta');
  const indice = $$('.indice a');
  const anclas = $$('.ancla[data-plato]');
  const capas = {};
  $$('[data-capa]').forEach((el) => { capas[el.dataset.capa] = el; });
  const gestos = {};
  $$('[data-gesto]').forEach((el) => { gestos[el.dataset.gesto] = el; });

  /* ---------- Menú en teléfono ---------- */

  const enfocables = () => [boton, ...$$('a', lista)];

  function abrirMenu() {
    cabecera.dataset.menu = 'abierto';
    boton.setAttribute('aria-expanded', 'true');
    boton.textContent = 'Cerrar';
    document.documentElement.style.overflow = 'hidden';
    const primero = $('a', lista);
    // espera a que el panel sea visible para poder enfocarlo
    requestAnimationFrame(() => primero && primero.focus());
  }

  function cerrarMenu(devolverFoco = true) {
    if (cabecera.dataset.menu !== 'abierto') return;
    delete cabecera.dataset.menu;
    boton.setAttribute('aria-expanded', 'false');
    boton.textContent = 'Menú';
    document.documentElement.style.overflow = '';
    if (devolverFoco) boton.focus();
  }

  boton.addEventListener('click', () => {
    if (cabecera.dataset.menu === 'abierto') cerrarMenu();
    else abrirMenu();
  });

  document.addEventListener('keydown', (e) => {
    if (cabecera.dataset.menu !== 'abierto') return;
    if (e.key === 'Escape') { e.preventDefault(); cerrarMenu(); return; }
    if (e.key === 'Tab') {
      const f = enfocables();
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });

  $$('a', lista).forEach((a) => a.addEventListener('click', () => cerrarMenu(false)));
  mqMovil.addEventListener('change', () => cerrarMenu(false));

  /* ---------- Franja ---------- */

  const franja = $('.franja');
  const pausa = $('.franja__pausa');
  pausa.addEventListener('click', () => {
    const pausada = franja.hasAttribute('data-pausada');
    franja.toggleAttribute('data-pausada', !pausada);
    pausa.setAttribute('aria-pressed', String(!pausada));
    pausa.textContent = pausada ? 'Pausar' : 'Reanudar';
  });

  /* ---------- Medidas (solo al cargar y al redimensionar) ---------- */

  let vh = innerHeight;
  let cabH = 64;
  let tramos = [];    // [{top, tono, seccion, plato}]
  let platos = [];    // [{top, nombre}]

  const docTop = (el) => el.getBoundingClientRect().top + scrollY;

  function medir() {
    vh = innerHeight;
    cabH = cabecera.offsetHeight;
    platos = anclas.map((a) => ({ top: docTop(a), nombre: a.dataset.plato }));

    tramos = [];
    const add = (el, extra) => tramos.push(Object.assign({ top: docTop(el), tono: el.dataset.tono }, extra));
    tramos.push({ top: 0, tono: 'leche', seccion: null });   // la portada es sticky: su origen es siempre 0
    add($('#manifiesto'), { seccion: null });
    $$('.plato').forEach((p, i) => tramos.push({ top: platos[i].top, tono: p.dataset.tono, seccion: 'carta', plato: platos[i].nombre }));
    add($('#lugar'), { seccion: 'lugar' });
    add($('#manos'), { seccion: 'manos' });
    add($('#sin-prisa'), { seccion: 'sin-prisa' });
    tramos.sort((a, b) => a.top - b.top);

    lugarTop = docTop($('#lugar'));
    lugarH = $('#lugar').offsetHeight;
    manosTop = docTop($('#manos'));
    manosH = $('#manos').offsetHeight;
  }
  let lugarTop = 0, lugarH = 1, manosTop = 0, manosH = 1;

  /* ---------- Estado de lectura: cabecera, sección y plato activos ---------- */

  let tonoActual = null, seccionActual, platoActual = null;

  function estado(y) {
    // una sola línea de lectura: el borde inferior de la cabecera
    const linea = y + cabH + 2;
    let t = tramos[0];
    for (const tr of tramos) { if (tr.top <= linea) t = tr; else break; }
    if (t.tono !== tonoActual) { tonoActual = t.tono; cabecera.dataset.tono = t.tono; }
    if (t.seccion !== seccionActual) {
      seccionActual = t.seccion;
      enlaces.forEach((a) => {
        if (a.dataset.seccion === seccionActual) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
    // plato activo: el que ocupa la línea de lectura bajo el índice
    let p = platos[0];
    for (const pl of platos) { if (pl.top <= linea) p = pl; }
    if (p && p.nombre !== platoActual) {
      platoActual = p.nombre;
      carta.dataset.activo = p.nombre;
      indice.forEach((a) => {
        if (a.dataset.plato === platoActual) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
  }

  /* ---------- Movimiento: la energía baja conforme avanza la página ---------- */

  // puntero (solo en la portada, con puntero preciso)
  let px = 0, py = 0, tx = 0, ty = 0, punteroVivo = false, quieto;

  function portada(y) {
    const h = clamp(y / vh);           // 0 arriba, 1 cuando el manifiesto la cubre
    const sep = easeOut(h);
    const ancho = innerWidth / 100;
    const ex = px * 1, ey = py * 1;
    if (capas.ponte) capas.ponte.style.transform = `translate3d(${(-sep * 4 * ancho + ex * -4).toFixed(1)}px, ${(ey * -3).toFixed(1)}px, 0)`;
    if (capas.comodo) capas.comodo.style.transform = `translate3d(${(sep * 4 * ancho + ex * 5).toFixed(1)}px, ${(ey * 3).toFixed(1)}px, 0)`;
    if (capas.vaso) capas.vaso.style.transform = `translate3d(${(ex * 8).toFixed(1)}px, ${(-sep * 7 * vh / 100 + ey * 6).toFixed(1)}px, 0)`;
    if (capas.galleta) capas.galleta.style.transform = `translate3d(${(ex * 10).toFixed(1)}px, ${(sep * 6 * vh / 100 + ey * 8).toFixed(1)}px, 0)`;
    if (capas.croissant) capas.croissant.style.transform = `translate3d(${(ex * 12).toFixed(1)}px, ${(-sep * 10 * vh / 100 + ey * 9).toFixed(1)}px, 0)`;
  }

  // progreso de llegada de cada cartel: 0 cuando asoma por abajo, 1 cuando toca arriba
  const llegada = (top, y) => easeOut(clamp((y - (top - vh)) / vh));

  function carteles(y) {
    const P = {};
    platos.forEach((p) => { P[p.nombre] = llegada(p.top, y); });
    const g = gestos;
    // amplitud decreciente: 1 · .8 · .65 · .5
    if (g.latte) g.latte.style.transform = `translate3d(0, ${((1 - P.latte) * 24).toFixed(2)}%, 0)`;
    if (g.cappuccino) {
      const k = P.cappuccino, a = 0.8;
      g.cappuccino.style.transform = `rotate(${((1 - k) * -11 * a).toFixed(2)}deg) scale(${(1 - (1 - k) * 0.14 * a).toFixed(4)})`;
    }
    if (g.croissant) {
      const k = P.croissant, a = 0.65;
      g.croissant.style.transform = `translate3d(${((1 - k) * -34 * a).toFixed(2)}%, 0, 0) rotate(${((1 - k) * -5 * a).toFixed(2)}deg)`;
    }
    if (g.galleta) {
      const k = P.galleta, a = 0.5;
      g.galleta.style.transform = `scale(${(1 - (1 - k) * 0.12 * a).toFixed(4)})`;
    }
    // El lugar: un empuje breve y lento hacia el muro
    if (g.lugar) {
      const k = clamp((y + vh - lugarTop) / (lugarH + vh));
      g.lugar.style.transform = `scale(${(1 + k * 0.05).toFixed(4)})`;
    }
    // Las manos: llega un poco más cerca y se asienta; luego nada se mueve
    if (g.manos) {
      const k = easeOut(clamp((y + vh - manosTop) / (vh * 0.9)));
      g.manos.style.transform = `scale(${(1.04 - k * 0.04).toFixed(4)})`;
    }
  }

  function limpiarMovimiento() {
    Object.values(capas).forEach((el) => { el.style.transform = ''; });
    Object.values(gestos).forEach((el) => { el.style.transform = ''; });
  }

  /* ---------- Bucle ---------- */

  let pedido = false;
  function fotograma() {
    pedido = false;
    const y = scrollY;
    estado(y);
    if (reduce) return;
    if (y < vh * 1.2) portada(y);
    carteles(y);
    if (punteroVivo) {
      // muelle suave hacia el objetivo; se detiene al asentarse
      px += (tx - px) * 0.09;
      py += (ty - py) * 0.09;
      if (Math.abs(tx - px) < 0.002 && Math.abs(ty - py) < 0.002) { px = tx; py = ty; punteroVivo = false; portada(y); }
      else pedir();
    }
  }
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(fotograma); } };

  const portadaEl = $('.portada');
  portadaEl.addEventListener('pointermove', (e) => {
    if (reduce || !mqFine.matches || e.pointerType !== 'mouse') return;
    tx = (e.clientX / innerWidth - 0.5) * 2;
    ty = (e.clientY / vh - 0.5) * 2;
    punteroVivo = true;
    clearTimeout(quieto);
    // al dejar de mover el puntero, las piezas vuelven a su sitio
    quieto = setTimeout(() => { tx = 0; ty = 0; punteroVivo = true; pedir(); }, 1200);
    pedir();
  });
  portadaEl.addEventListener('pointerleave', () => { tx = 0; ty = 0; punteroVivo = true; pedir(); });

  mqReduce.addEventListener('change', () => {
    reduce = mqReduce.matches;
    if (reduce) limpiarMovimiento();
    rehacer();
  });

  let rz;
  function rehacer() { medir(); pedir(); }
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(rehacer); });
  addEventListener('orientationchange', () => setTimeout(rehacer, 250));
  addEventListener('load', rehacer);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rehacer);
  // las imágenes diferidas tienen dimensiones reservadas, pero se vuelve a medir por si cambian fuentes o barras del navegador
  if ('ResizeObserver' in window) new ResizeObserver(() => { cancelAnimationFrame(rz); rz = requestAnimationFrame(rehacer); }).observe(document.body);

  rehacer();
})();
