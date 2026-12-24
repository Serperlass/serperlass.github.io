/* Página de Eventos · Ser Perlass: visor de fotos, videos, reproductor y efectos */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const safe = (fn, n) => { try { fn(); } catch (e) { console.warn("[eventos] " + n, e); } };

  /* AUDIOS DEL ENCUENTRO: cuando estén listos, agregalos acá.
     Ejemplo: { titulo: "Meditación de apertura", tipo: "Meditación", src: "assets/eventos/2026-12-perlas/audio-apertura.mp3" } */
  const AUDIOS = [
    { titulo: "Diciembre mágico", tipo: "Palabras de Gri", src: "assets/eventos/2026-12-perlas/audio-diciembre-magico.mp3" }
  ];

  // Aparición suave de las fotos de la galería al bajar
  function initTiles() {
    const tiles = $$(".evx-tile");
    if (!("IntersectionObserver" in window)) { tiles.forEach(t => t.classList.add("is-in")); return; }
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
    tiles.forEach((t, i) => { t.style.transitionDelay = (i % 3) * 90 + "ms"; io.observe(t); });
    setTimeout(() => tiles.forEach(t => t.classList.add("is-in")), 6000);
  }

  // Visor de fotos: flechas, teclado y deslizar con el dedo
  function initLightbox() {
    const dlg = $("[data-lightbox]"); if (!dlg) return;
    const imgEl = $("[data-lb-img]", dlg), cap = $("[data-lb-cap]", dlg), count = $("[data-lb-count]", dlg);
    const tiles = $$("[data-lb-index]");
    const items = tiles.map(t => { const im = $("img", t); return { src: im.dataset.full, alt: im.alt }; });
    let i = 0;
    function show(n) {
      i = (n + items.length) % items.length;
      imgEl.style.opacity = 0;
      const pre = new Image(); pre.onload = pre.onerror = () => { imgEl.src = items[i].src; imgEl.alt = items[i].alt; imgEl.style.opacity = 1; };
      pre.src = items[i].src;
      cap.textContent = items[i].alt; count.textContent = (i + 1) + " / " + items.length;
      [i - 1, i + 1].forEach(k => { const p = new Image(); p.src = items[(k + items.length) % items.length].src; });
    }
    tiles.forEach(t => t.addEventListener("click", () => { show(+t.dataset.lbIndex); dlg.showModal(); }));
    $("[data-lb-close]", dlg).addEventListener("click", () => dlg.close());
    $("[data-lb-prev]", dlg).addEventListener("click", () => show(i - 1));
    $("[data-lb-next]", dlg).addEventListener("click", () => show(i + 1));
    dlg.addEventListener("click", e => { if (e.target === dlg || e.target.classList.contains("evx-lb-fig")) dlg.close(); });
    dlg.addEventListener("keydown", e => { if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
    let x0 = null;
    dlg.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(dx < 0 ? i + 1 : i - 1); x0 = null; });
  }

  // Videos: se reproducen sin sonido al verse; tocar activa el sonido
  function initVideos() {
    const boxes = $$("[data-video]");
    const vids = boxes.map(b => $("video", b));
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        const v = e.target;
        if (e.isIntersecting) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause();
      }), { threshold: 0.35 });
      vids.forEach(v => io.observe(v));
    }
    boxes.forEach(b => b.addEventListener("click", () => {
      const v = $("video", b), on = v.muted;
      vids.forEach((o, k) => { o.muted = true; boxes[k].classList.remove("is-sound"); });
      v.muted = !on; b.classList.toggle("is-sound", on);
      if (on) { v.currentTime = 0; v.play().catch(() => {}); }
    }));
  }

  // Reproductor de audios del encuentro
  function initPlayer() {
    const box = $("[data-player]"); if (!box) return;
    const audio = $("[data-audio]", box), list = $("[data-tracks]", box), play = $("[data-play]", box);
    const fill = $("[data-fill]", box), bar = $("[data-bar]", box), time = $("[data-time]", box);
    const nowK = $("[data-now-k]", box), nowT = $("[data-now-t]", box), soon = $("[data-soon]", box);
    if (!AUDIOS.length) return;
    soon.hidden = true; play.disabled = false;
    let cur = -1;
    const fmt = s => isFinite(s) ? Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0") : "0:00";
    AUDIOS.forEach((a, k) => {
      const li = document.createElement("li");
      li.innerHTML = '<button type="button"><span>' + String(k + 1).padStart(2, "0") + '</span><span></span><small></small></button>';
      li.querySelector("span:nth-child(2)").textContent = a.titulo;
      li.querySelector("small").textContent = a.tipo || "";
      li.firstChild.addEventListener("click", () => load(k, true));
      list.appendChild(li);
    });
    function load(k, autoplay) {
      cur = k; audio.src = AUDIOS[k].src; nowK.textContent = AUDIOS[k].tipo || "Audio"; nowT.textContent = AUDIOS[k].titulo;
      $$("button", list).forEach((b, n) => b.classList.toggle("is-on", n === k));
      if (autoplay) audio.play().catch(() => {});
    }
    play.addEventListener("click", () => { if (cur < 0) return load(0, true); audio.paused ? audio.play() : audio.pause(); });
    audio.addEventListener("play", () => box.classList.add("is-playing"));
    audio.addEventListener("pause", () => box.classList.remove("is-playing"));
    audio.addEventListener("timeupdate", () => { fill.style.width = (audio.currentTime / audio.duration * 100 || 0) + "%"; time.textContent = fmt(audio.currentTime); });
    audio.addEventListener("ended", () => { if (cur < AUDIOS.length - 1) load(cur + 1, true); });
    bar.addEventListener("click", e => { if (!audio.duration) return; const r = bar.getBoundingClientRect(); audio.currentTime = (e.clientX - r.left) / r.width * audio.duration; });
    load(0, false);
  }

  // Ventanas que se inclinan apenas siguiendo el mouse (efecto cristal 3D)
  function initTilt() {
    if (!matchMedia("(hover: hover)").matches) return;
    $$("[data-tilt]").forEach(w => {
      w.addEventListener("pointermove", e => {
        const r = w.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        w.style.transform = "perspective(1200px) rotateY(" + (x * 5) + "deg) rotateX(" + (-y * 4) + "deg) translateY(-4px)";
      });
      w.addEventListener("pointerleave", () => { w.style.transform = ""; });
    });
    const stack = $(".evx-stack");
    if (stack) addEventListener("pointermove", e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      stack.style.transform = "perspective(1400px) rotateY(" + (x * 6) + "deg) rotateX(" + (-y * 5) + "deg)";
    }, { passive: true });
  }

  function boot() { safe(initTiles, "tiles"); safe(initLightbox, "lightbox"); safe(initVideos, "videos"); safe(initPlayer, "player"); safe(initTilt, "tilt"); }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot) : boot();
})();
