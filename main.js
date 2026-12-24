(function () {
  "use strict";

  const $ = (sel, scope) => (scope || document).querySelector(sel);
  const $$ = (sel, scope) => Array.from((scope || document).querySelectorAll(sel));
  const escHTML = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  function safe(fn, name) { try { fn(); } catch (e) { console.warn("[" + name + "]", e); } }

  // Bienvenida con el colibrí: se va sola (CSS a los 4.5 s) o antes con JS
  function initSplash() {
    const splash = $("[data-splash]");
    if (!splash) return;
    // La bienvenida se muestra una sola vez por visita
    let seen = false;
    try { seen = !!sessionStorage.getItem("sp-bienvenida"); sessionStorage.setItem("sp-bienvenida", "1"); } catch (_) {}
    if (seen) { splash.remove(); setTimeout(() => document.dispatchEvent(new Event("sp:entrada")), 300); return; }
    const video = $("[data-splash-video]", splash);
    const flash = $("[data-splash-flash]");
    const reduced = false; // Windows trae "reducir movimiento" activado: no se apaga la bienvenida
    const NEAR_AT = 5.6;   // el colibrí se acerca: los textos se retiran
    const FLASH_AT = 7.5;  // el destello del colibrí: entrada a la web
    let done = false, raf = 0;

    function enter() {
      if (done) return; done = true;
      cancelAnimationFrame(raf);
      if (reduced || !flash) { splash.classList.add("is-out"); document.dispatchEvent(new Event("sp:entrada")); return; }
      flash.classList.add("is-on");
      setTimeout(() => {
        splash.classList.add("is-gone");
        document.body.classList.add("is-entering");
        document.dispatchEvent(new Event("sp:entrada"));
        setTimeout(() => document.body.classList.remove("is-entering"), 2500);
        if (video) video.pause();
      }, 520);
      setTimeout(() => flash.classList.remove("is-on"), 2000);
    }

    function tick() {
      raf = requestAnimationFrame(tick);
      const t = video ? video.currentTime : 0;
      if (t >= NEAR_AT) splash.classList.add("is-near");
      if (t >= FLASH_AT) enter();
    }

    splash.addEventListener("click", enter);
    addEventListener("keydown", e => { if (e.key === "Escape" || e.key === "Enter") enter(); });

    if (reduced || !video) { setTimeout(enter, 3500); return; }
    let fallback = setTimeout(enter, 4500);          // si el video no arranca
    const onPlaying = () => { clearTimeout(fallback); fallback = setTimeout(enter, 12000); splash.classList.add("is-playing"); };
    if (!video.paused && video.readyState > 2) onPlaying();
    else video.addEventListener("playing", onPlaying, { once: true });
    video.addEventListener("ended", enter);
    const p = video.play && video.play();
    if (p && p.catch) p.catch(() => { clearTimeout(fallback); fallback = setTimeout(enter, 4000); });
    raf = requestAnimationFrame(tick);
    setTimeout(enter, 14000);
  }

  // Reserva / consulta: formulario corto que arma el mensaje de WhatsApp
  function initWhatsApp() {
    const dlg = $("[data-wa]"), form = $("[data-wa-form]");
    if (!dlg || !form || !dlg.showModal) return;
    const NUM = "5493571619184";
    const preview = $("[data-wa-preview]", form);
    const TERAPIAS = ["Registros Akáshicos", "Biodecodificación", "Barras de Access", "Reiki Chamánico", "PNL", "Hipnosis y meditación", "hipnosis y meditación", "Mujer Medicina", "Rituales para el alma", "Reiki para niños", "Reiki"];
    const val = n => { const el = form.elements[n]; if (!el) return ""; if (el.length && !el.tagName) { const c = [...el].find(r => r.checked); return c ? c.value : ""; } return (el.value || "").trim(); };

    function build() {
      const m = val("motivo"), nombre = val("nombre"), ter = val("terapia"), mod = val("modalidad"),
            hor = val("horario"), msg = val("mensaje"), lug = val("lugares"), para = val("para");
      const L = [];
      L.push("Hola Gri" + (nombre ? ", soy " + nombre : "") + ".");
      if (m === "reserva") {
        L.push(ter ? "Me gustaría reservar una sesión de " + ter + "." : "Me gustaría reservar una sesión y que me orientes sobre qué terapia es mejor para mí.");
        if (mod) L.push("• Modalidad: " + mod);
        if (hor) L.push("• Días y horarios: " + hor);
      } else if (m === "consulta") {
        L.push(ter ? "Quería hacerte una consulta sobre " + ter + "." : "Quería hacerte una consulta sobre las sesiones.");
        if (mod) L.push("• Modalidad que me interesa: " + mod);
      } else if (m === "evento") {
        L.push("Quiero reservar " + (lug === "1" ? "1 lugar" : lug + " lugares") + " para el encuentro Perlas en Movimiento (martes 22 de diciembre, 20 hs).");
      } else if (m === "gift") {
        L.push("Me gustaría regalar una gift card de Ser Perlass" + (ter ? " para una sesión de " + ter : "") + ".");
        if (para) L.push("• Es para: " + para);
        L.push("¿Cómo funciona?");
      }
      if (msg) L.push("", msg);
      L.push("", "Te escribo desde la web de Ser Perlass.");
      return L.join("\n");
    }
    function refresh() {
      const m = val("motivo");
      $$("[data-show]", form).forEach(el => { el.hidden = !el.dataset.show.split(" ").includes(m); });
      preview.textContent = build();
    }
    function infer(text) {
      const t = (text || "").toLowerCase();
      let motivo = "consulta", ter = "";
      if (t.includes("gift card")) motivo = "gift";
      else if (t.includes("perlas en movimiento")) motivo = "evento";
      else if (t.includes("reservar")) motivo = "reserva";
      for (const name of TERAPIAS) if (t.includes(name.toLowerCase())) { ter = name.charAt(0).toUpperCase() + name.slice(1); break; }
      return { motivo, ter };
    }
    function open(opts) {
      const r = form.querySelector('input[name="motivo"][value="' + opts.motivo + '"]'); if (r) r.checked = true;
      form.elements.terapia.value = opts.ter || "";
      try { const n = localStorage.getItem("sp-nombre"); if (n && !form.elements.nombre.value) form.elements.nombre.value = n; } catch (_) {}
      refresh();
      dlg.showModal();
      setTimeout(() => { const n = form.elements.nombre; if (!n.value && matchMedia("(pointer: fine)").matches) n.focus(); }, 60);
    }
    const close = () => {
      if (!dlg.open || dlg.classList.contains("is-closing")) return;
      dlg.classList.add("is-closing");
      setTimeout(() => { dlg.classList.remove("is-closing"); dlg.close(); }, 280);
    };

    document.addEventListener("click", e => {
      const a = e.target.closest && e.target.closest("[data-wa-text]");
      if (!a || dlg.contains(a)) return;
      e.preventDefault(); e.stopPropagation();
      const text = a.getAttribute("data-wa-text") || "";
      const others = $$("dialog[open]").filter(d => d !== dlg); others.forEach(d => d.close());
      open(infer(text));
    }, true);
    form.addEventListener("input", refresh);
    form.addEventListener("change", refresh);
    $$("[data-wa-close]", dlg).forEach(b => b.addEventListener("click", close));
    dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
    dlg.addEventListener("cancel", e => { e.preventDefault(); close(); });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const n = form.elements.nombre;
      if (!n.value.trim()) { n.classList.add("is-invalid"); n.focus(); n.placeholder = "Escribí tu nombre para que Gri sepa quién sos"; return; }
      n.classList.remove("is-invalid");
      try { localStorage.setItem("sp-nombre", n.value.trim()); } catch (_) {}
      const url = "https://wa.me/" + NUM + "?text=" + encodeURIComponent(build());
      const w = window.open(url, "_blank");
      if (w) { try { w.opener = null; } catch (_) {} } else location.href = url;
      close();
    });
  }

  // Panel "Perlas de bienestar"
  function initFeed() {
    const dlg = $("[data-feed]");
    if (!dlg || !dlg.showModal) return;
    const open = () => { if (!dlg.open) { dlg.showModal(); dlg.scrollTop = 0; } };
    const close = () => {
      if (!dlg.open || dlg.classList.contains("is-closing")) return;
      dlg.classList.add("is-closing");
      setTimeout(() => { dlg.classList.remove("is-closing"); dlg.close(); if (location.hash === "#perlas") history.replaceState(null, "", location.pathname + location.search); }, 280);
    };
    $$("[data-feed-open]").forEach(a => a.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); const nav = $("[data-nav]"); if (nav) nav.classList.remove("is-open"); open(); }));
    $$("[data-feed-close]", dlg).forEach(b => b.addEventListener("click", close));
    dlg.addEventListener("cancel", e => { e.preventDefault(); close(); });
    if (location.hash === "#perlas") open();
  }

  // Ventana emergente "Nuestras redes"
  function initRedes() {
    const dlg = $("[data-redes]");
    if (!dlg || !dlg.showModal) return;
    const close = () => {
      if (!dlg.open || dlg.classList.contains("is-closing")) return;
      dlg.classList.add("is-closing");
      setTimeout(() => { dlg.classList.remove("is-closing"); dlg.close(); }, 280);
    };
    $$("[data-redes-open]").forEach(b => b.addEventListener("click", () => dlg.showModal()));
    $$("[data-redes-close]", dlg).forEach(b => b.addEventListener("click", close));
    dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
    dlg.addEventListener("cancel", e => { e.preventDefault(); close(); });
  }

  // Botón Ser Perlass: abajo te sube al inicio; arriba abre "Nuestra esencia"
  function initBrand() {
    const brand = $("[data-brand]"), dlg = $("[data-esencia]");
    if (!brand) return;
    const shine = () => { brand.classList.remove("is-shine"); void brand.offsetWidth; brand.classList.add("is-shine"); };
    const close = () => {
      if (!dlg || !dlg.open || dlg.classList.contains("is-closing")) return;
      dlg.classList.add("is-closing");
      setTimeout(() => { dlg.classList.remove("is-closing"); dlg.close(); }, 280);
    };
    brand.addEventListener("click", e => {
      e.preventDefault(); e.stopPropagation();
      shine();
      const nav = $("[data-nav]"); if (nav) nav.classList.remove("is-open");
      if (scrollY > 200 || !dlg || !dlg.showModal) { scrollTo({ top: 0, behavior: "smooth" }); return; }
      setTimeout(() => dlg.showModal(), 250);
    });
    if (!dlg) return;
    $$("[data-esencia-close]", dlg).forEach(b => b.addEventListener("click", close));
    dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
    dlg.addEventListener("cancel", e => { e.preventDefault(); close(); });
    const replay = $("[data-esencia-replay]", dlg);
    if (replay) replay.addEventListener("click", () => {
      try { sessionStorage.removeItem("sp-bienvenida"); } catch (_) {}
      try { history.replaceState(null, "", location.pathname + location.search); } catch (_) {}
      try { history.scrollRestoration = "manual"; } catch (_) {}
      scrollTo(0, 0);
      location.reload();
    });
  }

  // Menú sobre la portada oscura: botones más luminosos
  function initNavTone() {
    const nav = $("[data-nav]"), hero = $(".band-hero");
    if (!nav || !hero || !("IntersectionObserver" in window)) return;
    new IntersectionObserver(([e]) => nav.classList.toggle("on-hero", e.isIntersecting && e.boundingClientRect.bottom > 90),
      { threshold: [0, .05, .1, .2, .4, .6, .8, 1], rootMargin: "-80px 0px 0px 0px" }).observe(hero);
    nav.classList.add("on-hero");
  }

  // Menú del celular
  function initMenu() {
    const nav = $("[data-nav]"), btn = $("[data-nav-toggle]");
    if (!nav || !btn) return;
    const set = open => { nav.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", open); btn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú"); };
    btn.addEventListener("click", e => { e.stopPropagation(); set(!nav.classList.contains("is-open")); });
    $$(".nav-links a", nav).forEach(a => a.addEventListener("click", () => set(false)));
    document.addEventListener("click", e => { if (!nav.contains(e.target)) set(false); });
    addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
  }

  // Anclas con scroll nativo suave
  function initAnchors() {
    document.addEventListener("click", e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - 90, behavior: "smooth" });
    });
  }

  // Aparición suave al entrar en pantalla
  function initReveals() {
    const els = $$("[data-reveal]");
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("is-revealed"); io.unobserve(e.target); }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -2% 0px" });
    els.forEach((el, i) => { el.style.transitionDelay = (i % 4) * 0.08 + "s"; io.observe(el); });
    setTimeout(() => {
      $$("[data-reveal]:not(.is-revealed)").forEach(el => {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-revealed");
      });
    }, 6000);
  }

  // Títulos palabra por palabra (conserva <em> y <br>)
  function splitWords(el) {
    el.setAttribute("aria-label", el.textContent.trim().replace(/\s+/g, " "));
    const wrap = text => text.split(/(\s+)/).map(w =>
      /^\s+$/.test(w) || !w ? w : '<span class="split-word" aria-hidden="true">' + escHTML(w) + "</span>"
    ).join("");
    el.innerHTML = Array.from(el.childNodes).map(node => {
      if (node.nodeType === 3) return wrap(node.textContent);
      if (node.nodeName === "BR") return "<br>";
      if (node.nodeType === 1) {
        const tag = node.tagName.toLowerCase();
        return "<" + tag + ">" + wrap(node.textContent) + "</" + tag + ">";
      }
      return "";
    }).join("");
    return $$(".split-word", el);
  }

  function initSplitText() {
    $$("[data-split]").forEach(el => {
      const parts = splitWords(el);
      gsap.set(parts, { y: 28, opacity: 0, filter: "blur(8px)" });
      gsap.to(parts, {
        y: 0, opacity: 1, filter: "blur(0px)", duration: 1, stagger: 0.05, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true }
      });
    });
  }

  // Imágenes que llegan desenfocadas y se enfocan en el centro de la pantalla
  function initFocus() {
    $$("[data-focus]").forEach(img => {
      gsap.fromTo(img,
        { filter: "blur(14px) saturate(.8)", scale: 1.06 },
        { filter: "blur(0px) saturate(1)", scale: 1, ease: "none",
          scrollTrigger: { trigger: img, start: "top bottom", end: "center 55%", scrub: 0.6 } });
    });
  }

  // Leve flotación del héroe al bajar
  function initHeroParallax() {
    gsap.to(".hero-visual", { yPercent: -10, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  // Luz suave que sigue al mouse + brillo del cristal bajo el cursor
  function initCursorLight() {
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const light = $(".cursor-light");
    if (!light) return;
    let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty, lit = null, raf = null;
    window.addEventListener("pointermove", e => {
      tx = e.clientX; ty = e.clientY;
      light.classList.add("is-on");
      const g = e.target.closest && e.target.closest(".glass");
      if (lit && lit !== g) lit.classList.remove("is-lit");
      if (g) {
        const r = g.getBoundingClientRect();
        g.style.setProperty("--gx", (e.clientX - r.left) + "px");
        g.style.setProperty("--gy", (e.clientY - r.top) + "px");
        g.classList.add("is-lit");
      }
      lit = g;
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener("pointerleave", () => light.classList.remove("is-on"));
    function loop() {
      x += (tx - x) * 0.14; y += (ty - y) * 0.14;
      light.style.setProperty("--lx", x + "px");
      light.style.setProperty("--ly", y + "px");
      raf = (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3) ? requestAnimationFrame(loop) : null;
    }
  }

  // Textos e imágenes que se completan de izquierda a derecha cada vez que entran en pantalla
  function initWipe() {
    if (!("IntersectionObserver" in window)) return;
    const TEXT = ["main .kicker", "main h2", "main h3", "main .lead", "main .hero-title", "main .hero-sub", "main .pill",
      "main .section-head p", "main .card p", "main .therapy-body p", "main .therapy-body small", "main .therapy-mini p", "main .therapy-more-title",
      "main .ev-tagline", "main .ev-text", "main .ev-meta li", "main .ev-date", "main .about-card p", "main .step p", "main .faq summary",
      "main .cred-year", "main .cred p", "main .chips li", "main .gift p", "main .final-card p", "main .hero-stats li", "main .space p",
      "main .evx-title", "main .evx-say", "main .evx-facts-title", "main .evx-sub", "main .evx-quote", "main .evx-note", "main .evx-facts li", "main .evx-index-body b", "main .evx-index-body small"];
    const IMG = ["main .window img", "main .ev-poster img", "main .hero-mini img", "main .feed-card img"];
    const els = new Set();
    TEXT.forEach(q => $$(q).forEach(e => { if (!e.closest(".splash")) { e.classList.add("wipe"); els.add(e); } }));
    IMG.forEach(q => $$(q).forEach(e => { e.classList.add("wipe", "wipe-img"); els.add(e); }));
    // escalonado dentro de cada bloque
    const groups = new Map();
    els.forEach(e => { const g = e.closest("article, li.cred, .section-head, .hero-text, .about-card, details, figure, section") || document.body;
      const i = groups.get(g) || 0; groups.set(g, i + 1); e.style.setProperty("--wd", Math.min(i, 6) * 90 + "ms"); });
    const list = [...els];
    let ticking = false, lastY = scrollY, lastT = performance.now(), fastUntil = 0;
    const root = document.documentElement;
    function check() {
      ticking = false;
      const now = performance.now(), y = scrollY;
      const v = Math.abs(y - lastY) / Math.max(16, now - lastT);   // px por ms
      lastY = y; lastT = now;
      if (v > 3.2) fastUntil = now + 350;                           // scroll rápido: modo anticipado
      const fast = now < fastUntil;
      root.classList.toggle("wipe-fast", fast);
      const h = innerHeight, ahead = fast ? 1.25 : 0.92;
      for (const e of list) {
        const r = e.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.top < h * ahead && r.bottom > (fast ? -h * 0.5 : h * 0.04)) e.classList.add("is-in");
        else if (!fast && (r.top > h || r.bottom < 0)) e.classList.remove("is-in");
      }
      if (fast) {
        $$("[data-reveal]:not(.is-revealed)").forEach(e => { const r = e.getBoundingClientRect(); if (r.top < h * 1.25 && r.bottom > -h) e.classList.add("is-revealed"); });
        setTimeout(req, 370);
      }
    }
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(check); } };
    addEventListener("scroll", req, { passive: true });
    addEventListener("resize", req);
    document.addEventListener("sp:entrada", req);
    setTimeout(req, 50);
    document.documentElement.classList.add("wipe-ready");
  }

  // Recorrido automático al entrar: baja suave y se cancela al tocar
  function initAutoScroll() {
    const hint = document.createElement("div");
    hint.className = "auto-hint";
    hint.setAttribute("role", "status");
    hint.innerHTML = '<span class="ah-dot"></span>Recorrido automático · tocá para detener';
    document.body.appendChild(hint);
    let raf = 0, running = false, y = 0, last = 0, t0 = 0, prevBehavior = "";
    const speed = matchMedia("(max-width: 640px)").matches ? 46 : 62; // px por segundo
    const STOP_EVENTS = ["pointerdown", "touchstart", "wheel", "keydown"];
    function stop() {
      if (!running) return;
      running = false; cancelAnimationFrame(raf);
      document.documentElement.style.scrollBehavior = prevBehavior;
      hint.classList.remove("is-on");
      STOP_EVENTS.forEach(ev => removeEventListener(ev, stop, true));
    }
    function step(now) {
      if (!running) return;
      if (document.querySelector("dialog[open]")) return stop();
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const ease = Math.min(1, (now - t0) / 2500);          // arranca despacito
      y += speed * dt * (ease * ease * (3 - 2 * ease));
      const max = document.documentElement.scrollHeight - innerHeight;
      if (y >= max - 2) { scrollTo(0, max); return stop(); }
      scrollTo(0, y);
      raf = requestAnimationFrame(step);
    }
    function start() {
      if (running || scrollY > 60) return;
      prevBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = "auto";
      running = true; y = scrollY; last = t0 = performance.now();
      hint.classList.add("is-on");
      STOP_EVENTS.forEach(ev => addEventListener(ev, stop, { capture: true, passive: true }));
      raf = requestAnimationFrame(step);
    }
    document.addEventListener("sp:entrada", () => setTimeout(start, 2200), { once: true });
  }

  // Frase de portada: cambia en cada visita y no repite la anterior
  const FRASES = [
    ["Soltá lo que pesa,", "volvé a brillar"],
    ["Lo que hoy duele", "puede volverse perla"],
    ["Tu calma", "ya está en vos"],
    ["Detenete, respirá,", "volvé a vos"],
    ["El cuerpo habla", "lo que el alma calla"],
    ["Dentro tuyo hay", "una perla única"],
    ["Un espacio para", "volver a encontrarte"],
    ["Sanar también es", "animarse a soltar"],
    ["Liviana como", "un colibrí"],
    ["Tu esencia", "conoce el camino"],
    ["Regalate una pausa,", "te la merecés"],
    ["Sentí, escuchá,", "liberá, gozá"],
    ["Cada herida puede", "transformarse en luz"],
    ["Volvé a tu centro,", "volvé a brillar"]
  ];
  function initFrase() {
    const h1 = $(".hero-title");
    if (!h1) return;
    let last = -1;
    try { last = parseInt(localStorage.getItem("sp-frase"), 10); } catch (_) {}
    let i = Math.floor(Math.random() * FRASES.length);
    if (i === last) i = (i + 1 + Math.floor(Math.random() * (FRASES.length - 1))) % FRASES.length;
    try { localStorage.setItem("sp-frase", String(i)); } catch (_) {}
    const f = FRASES[i];
    h1.innerHTML = escHTML(f[0]) + " <em>" + escHTML(f[1]) + "</em>";
  }

  function boot() {
    safe(initFrase, "initFrase");
    safe(initAutoScroll, "initAutoScroll");
    safe(initWipe, "initWipe");
    safe(initSplash, "initSplash");
    safe(initAnchors, "initAnchors");
    safe(initMenu, "initMenu");
    safe(initNavTone, "initNavTone");
    safe(initBrand, "initBrand");
    safe(initRedes, "initRedes");
    safe(initFeed, "initFeed");
    safe(initWhatsApp, "initWhatsApp");
    safe(initReveals, "initReveals");
    safe(initCursorLight, "initCursorLight");
    if (window.gsap && window.ScrollTrigger) {
      try { gsap.registerPlugin(ScrollTrigger); } catch (_) {}
      safe(initSplitText, "initSplitText");
      safe(initFocus, "initFocus");
      safe(initHeroParallax, "initHeroParallax");
    }
    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
