/* nassville® v2 — interacción de la web (sin dependencias). */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var D = window.NASS;
  var IMG = "assets/img/";
  var VID = "assets/video/";
  // fotos en WebP: la entera para carrusel y vistas ampliadas, la de 480 px
  // para miniaturas (álbum del hilo, índice de drops, feed, la que vuela a la bolsa)
  function photo(src) { return IMG + src.replace(/\.jpg$/, ".webp"); }
  function thumb(src) { return IMG + src.replace(/\.jpg$/, "-480.webp"); }
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // sonidos de la interfaz (js/sfx.js); si no está cargado, no pasa nada
  function sfx(name, opts) { if (window.Sfx) window.Sfx.play(name, opts); }
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "class") node.className = attrs[k];
        else if (k === "text") node.textContent = attrs[k];
        else if (k === "html") node.innerHTML = attrs[k];
        else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }

  var euro = function (n) { return n.toLocaleString("es-ES", n % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {}) + " €"; };

  var ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z"/></svg>',
    read: '<svg viewBox="0 0 22 14" aria-hidden="true"><path d="M1 7.5 5 11.5 13 2.5M9 11.5l.5.5L18 2.5"/></svg>'
  };

  /* ---------- Logo inline (emblema y wordmark) ---------- */
  function paintLogos() {
    var L = window.NASS_LOGO;
    if (!L) return;
    // los trazados van una sola vez en un sprite; cada logo los reutiliza con <use>
    if (!document.getElementById("logo-sprite")) {
      var sprite = '<svg id="logo-sprite" width="0" height="0" style="position:absolute" aria-hidden="true">';
      Object.keys(L).forEach(function (k) {
        sprite += '<symbol id="logo-' + k + '" viewBox="' + L[k].viewBox + '"><path fill-rule="evenodd" d="' + L[k].paths.join(" ") + '"/></symbol>';
      });
      document.body.insertAdjacentHTML("afterbegin", sprite + "</svg>");
    }
    $$("[data-logo]:not([data-painted])").forEach(function (slot) {
      var key = slot.getAttribute("data-logo");
      if (!L[key]) return;
      slot.innerHTML = '<svg viewBox="' + L[key].viewBox + '" aria-hidden="true" focusable="false"><use href="#logo-' + key + '"/></svg>';
      slot.setAttribute("data-painted", "");
    });
  }

  /* ---------- Llegada de mensajes ---------- */
  /* ---------- Carga diferida: fotos y pósters solo cuando se acercan ---------- */
  // root: la ventana del chat (sus fotos están dentro de un scroll propio) o la página
  var nearObservers = [];
  function whenNear(node, fn, root) {
    if (!("IntersectionObserver" in window)) { fn(); return; }
    var entry = nearObservers.filter(function (o) { return o.root === (root || null); })[0];
    if (!entry) {
      entry = { root: root || null, io: new IntersectionObserver(function (list, io) {
        list.forEach(function (e) {
          if (!e.isIntersecting) return;
          io.unobserve(e.target);
          var f = e.target._near; e.target._near = null;
          if (f) f();
        });
      }, { root: root || null, rootMargin: root ? "100% 0px" : "600px 0px" }) };
      nearObservers.push(entry);
    }
    node._near = fn;
    entry.io.observe(node);
  }
  function wake(scope) {
    $$("[data-src]:not(video)", scope).forEach(function (im) { im.src = im.dataset.src; im.removeAttribute("data-src"); });
    $$("video[data-poster]", scope).forEach(function (v) { v.poster = v.dataset.poster; v.removeAttribute("data-poster"); });
  }

  var revealObserver = null;
  function setupReveal(nodes) {
    if (reduceMotion || !("IntersectionObserver" in window)) return;
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          revealObserver.unobserve(entry.target);
          arrive(entry.target);
        });
      }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
    }
    // solo esconder lo que está por debajo del viewport: lo visible nunca parpadea.
    // Se mide todo de una vez y después se marca: medir y escribir alternando
    // obligaba a recolocar la página entera por cada elemento al cargar.
    var limit = window.innerHeight * 0.9;
    var below = nodes.filter(function (n) { return n.getBoundingClientRect().top >= limit; });
    below.forEach(function (n) {
      n.classList.add("is-pending");
      revealObserver.observe(n);
    });
  }
  function arrive(node) {
    node.classList.remove("is-pending");
  }

  /* ---------- Vídeos: cargar y reproducir solo cuando se ven ----------
     Lo que se reproduce solo (hilo y notas) es la versión ligera «-sm» (540 px,
     sin audio, misma duración); al tocar, el reproductor abre el original. */
  var videoObserver = null;
  function autoplayInView(video) {
    if (reduceMotion) return; // con movimiento reducido se quedan en su póster
    if (!("IntersectionObserver" in window)) return;
    if (!videoObserver) {
      videoObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var v = entry.target;
          if (entry.isIntersecting) {
            if (v.dataset.src && !v.getAttribute("src")) v.setAttribute("src", v.dataset.src);
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
            v.closest(".note") && v.closest(".note").classList.add("is-playing");
          } else {
            v.pause();
            v.closest(".note") && v.closest(".note").classList.remove("is-playing");
          }
        });
      }, { threshold: 0.35 });
    }
    videoObserver.observe(video);
  }

  /* ---------- Tienda ---------- */
  // la bolsa vive en js/bag-store.js (compartida con carrito.html)
  var Bag = window.NassBag;

  // stock por talla: número = unidades reales, 0 = agotada, null = sin confirmar
  function stockState(stock) {
    var total = 0, ask = false;
    Object.keys(stock).forEach(function (k) {
      var n = stock[k];
      if (n === null || n === undefined) ask = true; else total += n;
    });
    if (total === 0) return ask ? "ask" : "out";
    if (total <= 8) return "low";
    return "in";
  }
  function productState(p) {
    var states = p.colorways.map(function (c) { return stockState(c.stock); });
    if (states.indexOf("in") > -1) return "in";
    if (states.indexOf("low") > -1) return "low";
    if (states.indexOf("ask") > -1) return "ask";
    return "out";
  }


  /* ---------- Movimiento compartido: texto que cambia, marca de talla, vuelo a la bolsa ---------- */
  var ENTER = "cubic-bezier(0.22, 1, 0.36, 1)";

  // Cambia el texto en el sitio: sale hacia arriba con un leve desenfoque y el
  // nuevo entra desde abajo (receta "text state swap"). Interrumpible.
  // En un botón solo se mueve su texto (en una etiqueta interior): animar el
  // botón entero lo hacía desaparecer, fondo incluido, a mitad del cambio.
  function labelOf(node) {
    if (node.tagName !== "BUTTON" || node.querySelector("svg")) return node;
    var label = node.firstElementChild;
    if (!label || !label.classList.contains("btn__label") || node.childNodes.length !== 1) {
      label = el("span", { class: "btn__label", text: node.textContent });
      node.textContent = "";
      node.appendChild(label);
    }
    return label;
  }
  function swapText(node, text) {
    if (node && node._slot) node._slot();
    if (!node || node.textContent === text) return;
    if (reduceMotion || !node.animate || !node.isConnected) { node.textContent = text; return; }
    var token = (node._swap || 0) + 1;
    node._swap = token;
    var host = node;
    node = labelOf(host);
    var out = node.animate([
      { opacity: 1, transform: "translateY(0)", filter: "blur(0)" },
      { opacity: 0, transform: "translateY(-6px)", filter: "blur(3px)" }
    ], { duration: 110, easing: "ease-in", fill: "forwards" });
    out.onfinish = function () {
      if (host._swap !== token) return;
      out.cancel();
      if (!host.contains(node)) { host.textContent = text; return; } // el botón se reescribió entretanto
      node.textContent = text;
      node.animate([
        { opacity: 0, transform: "translateY(6px)", filter: "blur(3px)" },
        { opacity: 1, transform: "translateY(0)", filter: "blur(0)" }
      ], { duration: 200, easing: ENTER });
    };
  }

  // Cambio de talla: el botón entero gira como el rodillo de una tragaperras.
  // Dos copias del botón giran juntas sobre un mismo eje situado detrás de
  // ellas (un cubo): la cara actual sube y se va hacia atrás y la nueva llega
  // siempre desde abajo, con un pequeño golpe al encajar. El botón real cambia
  // su texto al instante (lectores de pantalla) y solo se oculta durante el giro.
  var SLOT_MS = 560;
  function rgbOf(c) { var m = (c || "").match(/[\d.]+/g) || [0, 0, 0]; return [+m[0], +m[1], +m[2], m[3] === undefined ? 1 : +m[3]]; }
  function mixRgb(a, b, t) { return "rgb(" + [0, 1, 2].map(function (i) { return Math.round(a[i] * t + b[i] * (1 - t)); }).join(",") + ")"; }
  // color de fondo real sobre el que está pintado un elemento
  function behind(node) {
    for (var n = node.parentElement; n; n = n.parentElement) {
      var c = getComputedStyle(n).backgroundColor;
      if (rgbOf(c)[3] > 0.5) return c;
    }
    return getComputedStyle(document.body).backgroundColor;
  }
  function slotButton(button, text) {
    if (!button) return;
    if (button._slot) button._slot();
    if (button.textContent === text) return;
    sfx("reel");
    button._swap = (button._swap || 0) + 1; // anula un cambio de texto suave a medias
    button.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
    if (reduceMotion || !button.animate || !button.offsetParent) { button.textContent = text; return; }
    var h = button.offsetHeight, w = button.offsetWidth;
    var bcs = getComputedStyle(button);
    // Ventana con la forma exacta del botón (tamaño, redondeo y sombra): no
    // cambia en ningún momento. Dentro gira el rodillo, como en una
    // tragaperras: la cara actual sube y se aleja y la nueva llega desde abajo.
    // (Un bloque que gira entero cambia de silueta: en diagonal es más alto y
    // el borde crecía y se reajustaba al terminar.)
    var win = el("span", { class: "slot-window", "aria-hidden": "true" });
    win.style.cssText = "position:absolute;margin:0;z-index:2;pointer-events:none;overflow:hidden;" +
      "left:" + button.offsetLeft + "px;top:" + button.offsetTop + "px;width:" + w + "px;height:" + h + "px;" +
      "border-radius:" + bcs.borderTopLeftRadius + ";box-shadow:" + bcs.boxShadow + ";";
    var place = "position:absolute;left:0;top:0;margin:0;width:" + w + "px;height:" + h + "px;" +
      "border-radius:0;box-shadow:none;transition:none;pointer-events:none;" +
      "-webkit-backface-visibility:hidden;backface-visibility:hidden;";
    function face(label, active) {
      var f = button.cloneNode(true);
      Array.prototype.slice.call(f.attributes).forEach(function (a) {
        if (/^(id|data-|aria-)/.test(a.name) && !(a.name === "aria-disabled" && !active)) f.removeAttribute(a.name);
      });
      f.setAttribute("aria-hidden", "true");
      f.tabIndex = -1;
      f.textContent = label;
      f.classList.add("slot-face");
      f.style.cssText += place;
      win.appendChild(f);
      return f;
    }
    // la cara que se va conserva su aspecto (atenuada si aún no había talla);
    // la nueva llega ya activa: elegir talla siempre habilita el botón
    var old = face(button.textContent, false), next = face(text, true);
    button.parentNode.insertBefore(win, button.nextSibling);
    // atenuado = semitransparente: en el rodillo se vería la otra cara a
    // través. La cara se pinta opaca con el color que tenía atenuada.
    if (old.getAttribute("aria-disabled") === "true") {
      var o = parseFloat(getComputedStyle(old).opacity), under = rgbOf(behind(button));
      var cs = getComputedStyle(old);
      old.style.opacity = "1";
      old.style.backgroundColor = mixRgb(rgbOf(cs.backgroundColor), under, o);
      old.style.color = mixRgb(rgbOf(cs.color), under, o);
    }
    // fondo de la ventana: el tambor en sombra (lo que asoma entre caras)
    win.style.backgroundColor = mixRgb(rgbOf(getComputedStyle(next).backgroundColor), [0, 0, 0], 0.55);
    // sombra del rodillo arriba y abajo de la ventana mientras gira
    var shade = el("span", { "aria-hidden": "true" });
    shade.style.cssText = "position:absolute;inset:0;pointer-events:none;" +
      "background:linear-gradient(180deg, rgba(0,0,0,0.32), rgba(0,0,0,0) 38%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.32));";
    win.appendChild(shade);
    button.textContent = text;
    // se oculta y se recupera sin transición: con el fundido de opacidad del
    // botón quedaba un hueco oscuro entre que se quitan las caras y reaparece
    button.style.transition = "none";
    button.style.opacity = "0";
    // coge un poco de impulso, gira y encaja con un rebote, como un rodillo
    var opt = { duration: SLOT_MS, easing: "cubic-bezier(0.5, -0.1, 0.25, 1.35)", fill: "both" };
    // eje del rodillo a media altura por detrás de las caras; en reposo la
    // cara coincide exactamente con el botón
    function roll(deg) { return "perspective(500px) translateZ(" + (-h / 2) + "px) rotateX(" + deg + "deg) translateZ(" + (h / 2) + "px)"; }
    old.animate([
      { transform: roll(0), filter: "brightness(1)" },
      { transform: roll(90), filter: "brightness(0.5)" }
    ], opt);
    var spin = next.animate([
      { transform: roll(-90), filter: "brightness(0.5)" },
      { transform: roll(0), filter: "brightness(1)" }
    ], opt);
    shade.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }],
      { duration: SLOT_MS, easing: "linear", fill: "both" });
    button._slot = function () {
      button._slot = null;
      button.style.opacity = "";
      void button.offsetWidth; // aplica la opacidad ya, antes de devolver la transición
      button.style.transition = "";
      win.remove();
    };
    spin.onfinish = function () { if (button._slot) button._slot(); };
  }

  // Marca de la talla elegida que se desliza entre tallas (como un selector segmentado)
  function sizeThumb(fieldset) {
    var thumb = el("span", { class: "sizes__thumb no-anim", "aria-hidden": "true" });
    // al final: el <legend> tiene que seguir siendo el primer hijo del <fieldset>
    fieldset.appendChild(thumb);
    // origen real de la marca en pantalla (en un <fieldset> con <legend> su
    // offsetTop no coincide con donde se pinta), medido una vez sin transform
    var origin = null;
    function measureOrigin() {
      var f = fieldset.getBoundingClientRect(), t = thumb.getBoundingClientRect();
      origin = { x: t.left - f.left, y: t.top - f.top };
    }
    function move(instant) {
      var input = $("input:checked", fieldset);
      if (!input) { thumb.classList.remove("is-on"); return; }
      var label = input.closest(".size");
      var first = !thumb.classList.contains("is-on");
      thumb.classList.toggle("no-anim", !!instant || first || reduceMotion);
      thumb.style.width = label.offsetWidth + "px";
      thumb.style.height = label.offsetHeight + "px";
      if (!origin) measureOrigin();
      var f = fieldset.getBoundingClientRect(), l = label.getBoundingClientRect();
      thumb.style.transform = "translate(" + (l.left - f.left - origin.x) + "px, " + (l.top - f.top - origin.y) + "px)";
      void thumb.offsetWidth;
      thumb.classList.remove("no-anim");
      thumb.classList.add("is-on");
      // la primera vez aparece con un pequeño crecimiento en su sitio
      if (first && !instant && !reduceMotion && thumb.animate) {
        thumb.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
      }
    }
    fieldset.addEventListener("change", function () { move(false); });
    move(true);
    return move;
  }

  // La prenda vuela en arco desde el botón hasta la bolsa; al llegar, la bolsa
  // "la recoge" y el número sube. Dos ejes con curvas distintas dibujan el arco.
  function flyToBag(fromEl, imgSrc, done) {
    var inViewer = pv.dialog && pv.dialog.open;
    var target = inViewer ? $(".pview__bag", pv.dialog) : $(".chatbar [data-bag-button]");
    if (reduceMotion || !fromEl || !target || !document.body.animate) { done(); return; }
    var a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
    var x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
    var dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0;
    var img = el("span", { class: "fly__img" }, [el("img", { src: imgSrc, alt: "" })]);
    var yAxis = el("span", { class: "fly__y" }, [img]);
    var fly = el("div", { class: "fly", "aria-hidden": "true", style: "transform: translate(" + x0 + "px, " + y0 + "px)" }, [yAxis]);
    (inViewer ? pv.dialog : document.body).appendChild(fly);
    var D = 720;
    // horizontal: arranca despacio y acelera; vertical: sube rápido y se asienta → arco
    fly.animate([{ transform: "translate(" + x0 + "px, " + y0 + "px)" }, { transform: "translate(" + (x0 + dx) + "px, " + y0 + "px)" }],
      { duration: D, easing: "cubic-bezier(0.5, 0, 0.9, 1)", fill: "forwards" });
    yAxis.animate([{ transform: "translateY(0)" }, { transform: "translateY(" + dy + "px)" }],
      { duration: D, easing: "cubic-bezier(0.1, 0.65, 0.3, 1)", fill: "forwards" });
    var last = img.animate([
      { transform: "scale(0.6)", opacity: 0 },
      { transform: "scale(1.08)", opacity: 1, offset: 0.16 },
      { transform: "scale(0.9)", opacity: 1, offset: 0.55 },
      { transform: "scale(0.3)", opacity: 0.85 }
    ], { duration: D, easing: "linear", fill: "forwards" });
    last.onfinish = function () { fly.remove(); done(); };
  }

  // Confirmación en el propio botón ("Añadido ✓") y vuelta a su texto
  function confirmOn(button, restore) {
    swapText(button, "Añadido ✓");
    button.classList.add("is-done");
    clearTimeout(button._confirm);
    button._confirm = setTimeout(function () { button.classList.remove("is-done"); restore(); }, 1300);
  }

  // Falta la talla: las tallas se sacuden en el sitio, se marcan un instante y
  // el aviso aparece junto a ellas (receta "error state shake"), sin toast
  function nudgeSizes(fieldset, note) {
    sfx("deny");
    if (note) swapText(note, "Elige una talla primero.");
    if (!reduceMotion && fieldset.animate) {
      fieldset.animate([
        { transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" },
        { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }
      ], { duration: 320, easing: "ease-out" });
    }
    fieldset.classList.add("is-nudged");
    clearTimeout(fieldset._nudge);
    fieldset._nudge = setTimeout(function () { fieldset.classList.remove("is-nudged"); }, 900);
    var first = $("input:not(:disabled)", fieldset);
    if (first) first.focus({ preventScroll: true });
  }

  /* ---------- Tienda v2 (propuesta A1 «Escaparate») ----------
     El último lanzamiento ocupa una fila entera; el resto de la colección,
     disponible o agotada, va mezclada en la misma rejilla y al mismo tamaño.
     Lo agotado lleva el sello de tinta. Sin filtros. Cada tarjeta lleva a la
     ficha de la prenda (producto.html?id=…). */
  function productUrl(p, ci) { return "producto.html?id=" + encodeURIComponent(p.id) + (ci ? "&color=" + ci : ""); }
  function productById(id) { return D.products.filter(function (p) { return p.id === id; })[0] || null; }
  function dropById(id) { return D.drops.filter(function (d) { return d.id === id; })[0] || null; }
  // el color que se enseña primero: el primero que se puede comprar
  function firstColor(p) {
    var i = p.colorways.findIndex(function (c) { var s = stockState(c.stock); return s === "in" || s === "low"; });
    if (i < 0) i = p.colorways.findIndex(function (c) { return stockState(c.stock) === "ask"; });
    return i < 0 ? 0 : i;
  }
  // estado de cada talla sumando todos los colores de la prenda
  function sizeSummary(p) {
    return Object.keys(p.colorways[0].stock).map(function (k) {
      var vals = p.colorways.map(function (c) { return c.stock[k]; });
      var s = vals.some(function (n) { return n > 0; }) ? "in" : vals.some(function (n) { return n === null; }) ? "ask" : "out";
      return { size: k, state: s };
    });
  }
  function sizesRow(p) {
    var sum = sizeSummary(p);
    var said = { in: [], ask: [], out: [] };
    sum.forEach(function (s) { said[s.state].push(s.size); });
    var label = "Tallas: " + [
      said.in.length ? said.in.join(", ") + " disponibles" : "",
      said.ask.length ? said.ask.join(", ") + " a consultar" : "",
      said.out.length ? said.out.join(", ") + " agotadas" : ""
    ].filter(Boolean).join("; ");
    return el("span", { class: "card__sizes", role: "img", "aria-label": label }, sum.map(function (s) {
      return s.state === "out" ? el("s", { text: s.size }) : el("span", { class: s.state === "ask" ? "is-ask" : null, text: s.size });
    }));
  }
  function cardImg(src, alt, eager) {
    return el("img", { src: photo(src), srcset: thumb(src) + " 480w, " + photo(src) + " 1120w", sizes: "(max-width: 720px) 50vw, 32vw", alt: alt || "", loading: eager ? "eager" : "lazy", decoding: "async" });
  }

  function shopCard(p) {
    var st = productState(p), ci = firstColor(p), c = p.colorways[ci];
    var media = el("span", { class: "card__media" }, [cardImg(c.images[0], p.name + ", " + p.type)]);
    // en ordenador, al pasar el ratón se ve la segunda foto
    if (c.images[1]) media.appendChild(el("span", { class: "card__alt", "aria-hidden": "true" }, [cardImg(c.images[1])]));
    var flag = st === "low" ? "Últimas unidades" : st === "ask" ? "Consultar tallas" : null;
    if (flag) media.appendChild(el("span", { class: "card__flag", text: flag }));
    if (st === "out") media.appendChild(el("span", { class: "sold-stamp", "aria-hidden": "true", text: "Agotado" }));
    var colors = p.colorways.length > 1 ? " · " + p.colorways.length + " colores" : "";
    var link = el("a", { class: "card__link", href: productUrl(p, ci) }, [
      media,
      el("span", { class: "card__row" }, [
        el("span", { class: "card__id" }, [
          el("h3", { class: "card__name", text: p.name }),
          el("span", { class: "card__type", text: p.type + colors })
        ]),
        el("span", { class: "card__price", text: euro(p.price) })
      ]),
      el("span", { class: "card__foot" }, [
        sizesRow(p),
        st === "out" ? el("span", { class: "card__state", text: "Agotado" }) : null
      ])
    ]);
    return el("li", { class: "card reveal" + (st === "out" ? " is-out" : ""), id: "product-" + p.id }, [link]);
  }

  /* la fila del último lanzamiento: fotos y el panel perla.
     En ordenador se ven dos fotos fijas (una por color, o las dos primeras).
     En móvil y tablet es la galería deslizable de la v1: todas las fotos de
     la prenda, una por gesto (scroll-snap-stop), con rayas de posición y la
     etiqueta del color. El deslizamiento es nativo en horizontal, así que el
     scroll vertical de la página no se toca. Un toque abre la ficha. */
  function leadGallery(p, ci) {
    var shots = [];
    p.colorways.forEach(function (c, k) {
      c.images.forEach(function (src, i) { shots.push({ src: src, color: c.name, k: k, i: i }); });
    });
    // las dos que se ven en ordenador
    var pair = p.colorways.length > 1
      ? p.colorways.slice(0, 2).map(function (c) { return c.images[0]; })
      : p.colorways[ci].images.slice(0, 2);
    var many = p.colorways.length > 1;
    var track = el("div", { class: "lead__track", "aria-label": "Fotos de " + p.name + ". Desliza para ver más" });
    var bars = el("span", { class: "editions lead__bars", "aria-hidden": "true" });
    var tag = many ? el("span", { class: "lead__tag", "aria-hidden": "true" }) : null;
    shots.forEach(function (s2, n) {
      var im = cardImg(s2.src, n === 0 ? p.name + ", " + p.type : "", n === 0);
      im.draggable = false;
      if (pair.indexOf(s2.src) > -1 && (!many || s2.i === 0)) im.classList.add("is-pair");
      im.dataset.color = s2.color;
      track.appendChild(im);
      bars.appendChild(el("button", { type: "button", tabindex: "-1" }));
    });
    var at = -1;
    function paint(i) {
      if (i === at) return;
      at = i;
      $$("button", bars).forEach(function (b, k) { b.classList.toggle("is-on", k === i); });
      if (tag) tag.textContent = shots[i].color;
    }
    paint(0);
    track.addEventListener("scroll", function () {
      paint(Math.max(0, Math.min(shots.length - 1, Math.round(track.scrollLeft / Math.max(track.clientWidth, 1)))));
    }, { passive: true });
    // un toque (sin deslizar) lleva a la ficha, en el color de la foto
    var down = null;
    track.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY }; });
    track.addEventListener("click", function (e) {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
      location.href = productUrl(p, shots[Math.max(at, 0)].k);
    });
    // pista de que hay más fotos: la primera vez que se ve en móvil, la
    // galería asoma la siguiente foto y vuelve
    if ("IntersectionObserver" in window && !reduceMotion) {
      var hint = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        hint.disconnect();
        if (track.scrollWidth <= track.clientWidth + 4 || track.scrollLeft > 0) return;
        setTimeout(function () {
          if (track.scrollLeft > 0) return;
          track.classList.add("is-hinting");
          var imgs = $$("img", track).slice(0, 2);
          imgs.forEach(function (im) {
            im.animate([{ transform: "none" }, { transform: "translateX(-14%)" }, { transform: "none" }], { duration: 1100, easing: "cubic-bezier(0.45, 0, 0.2, 1)" });
          });
          setTimeout(function () { track.classList.remove("is-hinting"); }, 1150);
        }, 500);
      }, { threshold: 0.6 });
      hint.observe(track);
    }
    return el("div", { class: "lead__media" + (many ? " has-colors" : "") }, [track, tag, bars]);
  }

  function leadCard(p) {
    var ci = firstColor(p);
    var parts = p.name.split(" & ");
    var title = el("h3", { class: "lead__name" });
    parts.forEach(function (t, i) {
      title.appendChild(document.createTextNode(t + (i < parts.length - 1 ? " &" : "")));
      if (i < parts.length - 1) title.appendChild(el("br"));
    });
    var chips = p.colorways.length > 1 ? el("span", { class: "lead__cw", role: "group", "aria-label": "Colores" }, p.colorways.map(function (c, i) {
      var out = stockState(c.stock) === "out";
      return el("a", { href: productUrl(p, i), class: out ? "is-out" : null, text: c.name + (out ? " · agotado" : "") });
    })) : null;
    var drop = p.drop ? dropById(p.drop) : null;
    return el("li", { class: "lead reveal", id: "product-" + p.id }, [
      leadGallery(p, ci),
      el("div", { class: "lead__body" }, [
        el("p", { class: "lead__kick", text: "Último lanzamiento" }),
        title,
        el("p", { class: "lead__type", text: p.type }),
        chips,
        el("p", { class: "lead__price", text: euro(p.price) }),
        sizesRow(p),
        el("a", { class: "btn lead__cta", href: productUrl(p, ci), text: "Ver y elegir talla" }),
        drop ? el("a", { class: "lead__drop", href: "#drop-" + drop.id, text: "La historia del drop →" }) : null
      ])
    ]);
  }

  function renderShop() {
    var grid = $("[data-products]");
    if (!grid) return;
    var lead = D.products.filter(function (p) { return p.isNew; })[0];
    if (lead) grid.appendChild(leadCard(lead));
    D.products.forEach(function (p) { if (p !== lead) grid.appendChild(shopCard(p)); });

    // el sello «Agotado» cae y se estampa la primera vez que se ve la tarjeta
    var sold = $$(".card.is-out", grid);
    sold.forEach(function (c, i) { c.style.setProperty("--d", (i % 3) * 160 + "ms"); });
    if ("IntersectionObserver" in window && !reduceMotion) {
      var stampObs = new IntersectionObserver(function (entries) {
        var k = 0;
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          stampObs.unobserve(e.target);
          e.target.classList.add("is-stamped");
          var d = parseFloat(e.target.style.getPropertyValue("--d")) || 0;
          sfx("stamp", { delay: d + 300, gain: Math.max(0.45, 1 - k++ * 0.18) });
        });
      }, { threshold: 0.55 });
      sold.forEach(function (c) { stampObs.observe(c); });
    } else {
      sold.forEach(function (c) { c.classList.add("is-stamped"); });
    }
  }

  // quiet: al cargar la página (o si cambia en otra pestaña) el número se
  // pone sin el golpe de «la bolsa recoge la prenda»
  function updateBag(quiet) {
    var n = Bag.count();
    $$("[data-bag-button]").forEach(function (btn) {
      btn.classList.toggle("has-items", n > 0);
      btn.setAttribute("aria-label", "Bolsa, " + n + (n === 1 ? " prenda" : " prendas"));
      if (quiet === true) return;
      btn.classList.remove("bump");
      void btn.offsetWidth;
      btn.classList.add("bump");
    });
    // el número sube rodando (o baja, si algún día se quitan prendas)
    $$("[data-bag-count]").forEach(function (count) {
      var prev = +count.dataset.n || 0;
      count.dataset.n = n;
      if (quiet === true) { count.textContent = n; return; }
      count.innerHTML = '<span class="bag__digit" style="--dir:' + (n >= prev ? 1 : -1) + '">' + n + "</span>";
    });
  }

  // la bolsa es un enlace a carrito.html; aquí solo se pinta su número
  function setupBagButton() {
    if (!Bag) return;
    updateBag(true);
    Bag.onExternalChange(function () { updateBag(true); });
  }

  /* ---------- Vídeo del inicio: solo se descarga el que toca a esta pantalla ---------- */
  function setupHeroVideo() {
    var wide = $(".hero__video--wide"), tall = $(".hero__video--tall");
    if (!wide || !tall) return;
    var mq = window.matchMedia("(max-width: 720px)");
    function pick() {
      var on = mq.matches ? tall : wide, off = mq.matches ? wide : tall;
      off.pause();
      on.preload = "auto";
      var p = on.play(); if (p && p.catch) p.catch(function () {});
    }
    if (mq.addEventListener) mq.addEventListener("change", pick);
    pick();
  }

  /* ---------- Notas de vídeo y películas ---------- */
  function renderVideos() {
    var notes = $("[data-notes]");
    var films = $("[data-films]");
    if (!notes || !films) return;
    D.notes.forEach(function (src) {
      var b = el("button", { class: "note", type: "button", "aria-label": "Reproducir nota de vídeo con sonido" });
      var v = el("video", { muted: "", loop: "", playsinline: "", preload: "none", "data-poster": VID + src + ".jpg", "data-src": VID + src + "-sm.mp4" });
      whenNear(b, function () { wake(b); });
      v.muted = true;
      v.addEventListener("loadedmetadata", function () {
        var s = Math.round(v.duration);
        time.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
      });
      var time = el("span", { class: "note__time", text: "" });
      b.appendChild(v);
      b.appendChild(time);
      b.addEventListener("click", function () { openPlayer(VID + src + ".mp4", VID + src + ".jpg"); });
      notes.appendChild(el("li", null, [b]));
      autoplayInView(v);
    });

    D.films.forEach(function (f, i) {
      var b = el("button", { class: "film" + (i === 0 ? " film--wide" : ""), type: "button", "aria-label": "Ver " + f.title });
      b.appendChild(el("img", { src: VID + f.src + ".jpg", alt: "", loading: "lazy" }));
      b.appendChild(el("span", { class: "film__info" }, [
        el("span", null, [
          el("span", { class: "film__title", text: f.title }),
          el("span", { class: "film__note", text: f.note })
        ]),
        el("span", { class: "film__play", html: ICON.play })
      ]));
      b.addEventListener("click", function () { openPlayer(VID + f.src + ".mp4", VID + f.src + ".jpg"); });
      films.appendChild(el("li", null, [b]));
    });
  }

  /* ---------- Reproductor y visor ---------- */
  var player = $("[data-player]");
  var playerVideo = $("[data-player-video]");
  var lastFocus = null;

  function openPlayer(src, poster) {
    lastFocus = document.activeElement;
    playerVideo.poster = poster || "";
    playerVideo.src = src;
    if (typeof player.showModal === "function") player.showModal(); else player.setAttribute("open", "");
    var p = playerVideo.play();
    if (p && p.catch) p.catch(function () {});
  }
  function closePlayer() {
    playerVideo.pause();
    playerVideo.removeAttribute("src");
    playerVideo.load();
    if (player.open) player.close();
    if (lastFocus) lastFocus.focus();
  }
  if (player) {
    $("[data-player-close]").addEventListener("click", closePlayer);
    player.addEventListener("click", function (e) { if (e.target === player) closePlayer(); });
    player.addEventListener("cancel", function (e) { e.preventDefault(); closePlayer(); });
  }

  var viewer = $("[data-viewer]");
  var viewerImg = $("[data-viewer-img]");
  var gallery = { list: [], i: 0, title: "" };
  function openViewer(list, i, title) {
    lastFocus = document.activeElement;
    gallery = { list: list, i: i, title: title };
    showInViewer();
    if (typeof viewer.showModal === "function") viewer.showModal(); else viewer.setAttribute("open", "");
  }
  function showInViewer() {
    viewerImg.src = photo(gallery.list[gallery.i]);
    viewerImg.alt = gallery.title + ", foto " + (gallery.i + 1) + " de " + gallery.list.length;
  }
  function closeViewer() { if (viewer.open) viewer.close(); if (lastFocus) lastFocus.focus(); }
  if (viewer) {
    $("[data-viewer-close]").addEventListener("click", closeViewer);
    viewer.addEventListener("click", function (e) {
      if (e.target === viewer) return closeViewer();
      if (e.target === viewerImg) { gallery.i = (gallery.i + 1) % gallery.list.length; showInViewer(); }
    });
    viewer.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { gallery.i = (gallery.i + 1) % gallery.list.length; showInViewer(); }
      if (e.key === "ArrowLeft") { gallery.i = (gallery.i - 1 + gallery.list.length) % gallery.list.length; showInViewer(); }
    });
  }

  /* ---------- Toast ---------- */
  var toastEl = $("[data-toast]");
  var toastTimer = null;
  function toast(html) {
    toastEl.innerHTML = html;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 3200);
  }

  /* ---------- Redes ---------- */
  function renderSocial() {
    var feed = $("[data-feed]");
    if (!feed) return;
    D.social.feed.forEach(function (src) {
      feed.appendChild(el("li", null, [
        el("a", { href: D.social.instagram, target: "_blank", rel: "noopener", "aria-label": "Abrir Instagram de nassville" }, [
          el("img", { src: thumb(src), alt: "", loading: "lazy", decoding: "async" })
        ])
      ]));
    });
  }

  /* ---------- Barra de escribir (email) ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* ---------- Barra superior y menú ---------- */
  function setupChrome() {
    var bar = $("[data-chatbar]");
    var hero = $(".hero");
    var menuBtn = $("[data-menu-button]");
    var sheet = $("[data-menu]");
    if (!bar || !menuBtn || !sheet) return;

    // sin vídeo de portada (ficha, bolsa) la barra va siempre opaca
    var onScroll = function () {
      bar.classList.toggle("is-solid", !hero || window.scrollY > hero.offsetHeight * 0.6);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    function setMenu(open) {
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      sheet.hidden = !open;
      if (open) bar.classList.add("is-solid"); else onScroll();
    }
    menuBtn.addEventListener("click", function () { setMenu(sheet.hidden); });
    $$("a", sheet).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !sheet.hidden) { setMenu(false); menuBtn.focus(); } });

    // sección actual en la navegación
    if ("IntersectionObserver" in window) {
      var links = $$(".chatbar__nav a");
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          links.forEach(function (a) { a.classList.toggle("is-current", a.getAttribute("href").split("#")[1] === e.target.id); });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      ["shop", "drops", "about"].forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
    }
  }

  /* ---------- Anclas: llegar al principio real de cada sección ----------
     El salto nativo calcula el destino al empezar; si por el camino se cargan
     fotos (lazy) la sección se desplaza y el scroll se queda a medias. Aquí
     el destino se recalcula al terminar y se corrige hasta que encaja.
     Destino: el borde superior del contenido de la sección (su padding
     superior es aire de separación con la anterior) menos la cabecera fija y
     un respiro de 24 px. Si la persona toca, rueda o pulsa una tecla, se
     deja de corregir. */
  var ANCHOR_AIR = 24;
  function barHeight() {
    var bar = $("[data-chatbar]");
    return bar ? bar.getBoundingClientRect().height : 0;
  }
  function anchorY(node) {
    var pad = node.tagName === "SECTION" ? parseFloat(getComputedStyle(node).paddingTop) || 0 : 0;
    var air = Math.min(ANCHOR_AIR, pad);
    var y = node.getBoundingClientRect().top + window.scrollY + pad - air - barHeight();
    return Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
  }
  var goToken = 0;
  function goTo(node, smooth, done) {
    if (!node) return;
    var token = ++goToken, fixes = 0, quiet = null;
    var behavior = smooth && !reduceMotion ? "smooth" : "instant";
    function stop() { goToken++; cleanup(); }
    function cleanup() {
      clearTimeout(quiet);
      window.removeEventListener("scroll", onScroll);
      ["wheel", "touchstart", "keydown"].forEach(function (t) { window.removeEventListener(t, stop, true); });
    }
    function settle() {
      if (token !== goToken) return;
      var y = anchorY(node), off = Math.abs(window.scrollY - y);
      if (off > 2 && fixes++ < 4) {
        var b = off > window.innerHeight ? behavior : "instant";
        window.scrollTo({ top: y, behavior: b });
        if (b === "instant") arm(120);
        return;
      }
      cleanup();
      if (done) done();
    }
    function arm(ms) { clearTimeout(quiet); quiet = setTimeout(settle, ms); }
    function onScroll() { arm(140); }
    window.addEventListener("scroll", onScroll, { passive: true });
    ["wheel", "touchstart", "keydown"].forEach(function (t) { window.addEventListener(t, stop, { capture: true, passive: true }); });
    var y0 = anchorY(node);
    if (Math.abs(window.scrollY - y0) < 2) { arm(0); return; }
    window.scrollTo({ top: y0, behavior: behavior });
    arm(behavior === "smooth" ? 400 : 60);
  }
  function setupAnchors() {
    document.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      var url = new URL(a.getAttribute("href"), location.href);
      if (!url.hash || url.pathname !== location.pathname || url.search !== location.search) return;
      var id = decodeURIComponent(url.hash.slice(1));
      if (/^drop-/.test(id)) return; // los capítulos los gestiona renderDrops
      var node = id === "top" ? document.body : document.getElementById(id);
      if (!node) return;
      e.preventDefault();
      if (location.hash !== url.hash) history.pushState(null, "", url.hash);
      if (id === "top") { window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" }); return; }
      goTo(node, true, function () {
        // el foco va a la sección, para el teclado y los lectores de pantalla
        if (!node.hasAttribute("tabindex")) node.setAttribute("tabindex", "-1");
        node.focus({ preventScroll: true });
      });
    });
    // al entrar con #seccion en la dirección, se recoloca cuando cargan las fotos
    var touched = false;
    ["wheel", "touchstart", "keydown"].forEach(function (t) { window.addEventListener(t, function () { touched = true; }, { once: true, passive: true }); });
    function fromLoad() {
      if (touched) return;
      var id = location.hash.slice(1);
      var node = id && document.getElementById(/^drop-/.test(id) ? "drops" : decodeURIComponent(id));
      if (node && node.tagName === "SECTION") goTo(node, false);
    }
    fromLoad();
    window.addEventListener("load", fromLoad);
  }

  /* ---------- Aviso del último lanzamiento: C1 en móvil, C3 en ordenador ----------
     Llega a los 4 s (2,2 s en móvil), se va solo a los 10 s y lleva a la
     novedad en la tienda. En móvil es una notificación arriba (C1); en
     ordenador, una tarjeta con la prenda en la esquina con su barra de tiempo
     (C3). Las dos dicen «Ya en la tienda».
     - Una vez por visita: si salió hace menos de 30 min no se repite. Se
       guarda en localStorage con la hora (en el móvil una pestaña vive días y
       sessionStorage lo bloquearía para siempre).
     - Si en ese momento la prenda anunciada ya está en pantalla, sobra: se
       espera a que deje de verse y sale entonces (no se cancela).
     - ?aviso en la dirección lo fuerza siempre (para enseñarlo o probarlo). */
  function launchNotice() {
    var host = $("[data-launch]");
    var cfg = D.store && D.store.launch;
    var p = cfg && productById(cfg.product);
    if (!host || !p) return;
    var SEEN = "nass-launch-seen", VISIT = 30 * 60 * 1000;
    var force = /[?&]aviso(?:[=&#]|$)/.test(location.search);
    try {
      var last = parseInt(localStorage.getItem(SEEN), 10);
      if (!force && last && Date.now() - last < VISIT) return;
    } catch (e) {}
    var c = p.colorways[firstColor(p)];
    var price = euro(p.price);
    var shortType = p.type.split(" · ")[0];
    var href = "#product-" + p.id;

    // C1 · móvil: notificación arriba. Se cierra con la ×, deslizándola hacia
    // arriba o sola a los 10 s
    var pushX = el("button", { class: "launch__x", type: "button", "aria-label": "Cerrar aviso", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>' });
    var push = el("div", { class: "launch launch--push" }, [
      el("a", { class: "launch__hit", href: href }, [
        el("span", { class: "launch__ava", "data-logo": "emblem", "aria-hidden": "true" }),
        el("span", { class: "launch__txt" }, [
          el("span", { class: "launch__from" }, [el("b", { text: "nassville" }), el("small", { text: "ahora" })]),
          el("span", { html: "Ya en la tienda: <strong></strong>. Toca para verla." })
        ]),
        el("img", { class: "launch__thumb", src: thumb(c.images[0]), alt: "" })
      ]),
      pushX,
      el("span", { class: "launch__grab", "aria-hidden": "true" })
    ]);
    $("strong", push).textContent = p.name;

    // C3 · ordenador: tarjeta con producto
    var close = el("button", { class: "launch__close", type: "button", "aria-label": "Cerrar aviso", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' });
    var timer = el("span", { class: "launch__timer", "aria-hidden": "true" }, [el("i")]);
    var card = el("div", { class: "launch launch--card" }, [
      close,
      el("div", { class: "launch__row" }, [
        el("img", { class: "launch__pic", src: thumb(c.images[0]), alt: "" }),
        el("div", null, [
          el("p", { class: "launch__kick", text: "Ya en la tienda" }),
          el("p", { class: "launch__name", text: p.name }),
          el("p", { class: "launch__meta", text: shortType + " · " + price })
        ])
      ]),
      el("a", { class: "launch__go", href: href, html: "Ver en la tienda <span aria-hidden=\"true\">→</span>" }),
      timer
    ]);
    host.appendChild(push);
    host.appendChild(card);
    host.style.setProperty("--life", cfg.duration + "ms");
    paintLogos();

    var mobile = window.matchMedia("(max-width: 720px)").matches;
    var hideTimer = null, left = cfg.duration, started = 0;
    function hide() {
      clearTimeout(hideTimer);
      host.classList.remove("is-in");
      host.classList.add("is-out");
      setTimeout(function () { host.hidden = true; }, 400);
    }
    function run() { started = Date.now(); hideTimer = setTimeout(hide, left); host.classList.remove("is-paused"); }
    function pause() { if (host.classList.contains("is-paused")) return; clearTimeout(hideTimer); left -= Date.now() - started; host.classList.add("is-paused"); }
    close.addEventListener("click", hide);
    pushX.addEventListener("click", hide);
    // deslizar hacia arriba la descarta (como las notificaciones del móvil)
    var sw = null;
    push.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" || e.target.closest(".launch__x")) return;
      sw = { y: e.clientY, dy: 0, id: e.pointerId };
      push.style.transition = "none";
      pause();
    });
    push.addEventListener("pointermove", function (e) {
      if (!sw || e.pointerId !== sw.id) return;
      sw.dy = Math.min(0, e.clientY - sw.y);
      if (sw.dy < -4) push.classList.add("is-dragging");
      push.style.transform = "translate(-50%, " + (sw.dy < 0 ? sw.dy : sw.dy * 0.2) + "px)";
    });
    function swEnd(e) {
      if (!sw || (e && e.pointerId !== sw.id)) return;
      var dy = sw.dy; sw = null;
      push.style.transition = "";
      if (dy < -36) {
        push.style.transform = "translate(-50%, calc(-100% - 90px))";
        setTimeout(hide, 220);
      } else {
        push.style.transform = "";
        run();
      }
      setTimeout(function () { push.classList.remove("is-dragging"); }, 0);
    }
    push.addEventListener("pointerup", swEnd);
    push.addEventListener("pointercancel", swEnd);
    // un deslizamiento no debe abrir el enlace
    push.addEventListener("click", function (e) { if (push.classList.contains("is-dragging")) { e.preventDefault(); e.stopPropagation(); } }, true);
    $$("a", host).forEach(function (a) { a.addEventListener("click", hide); });
    // con el ratón encima o el foco dentro no se va
    host.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") pause(); });
    host.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") run(); });
    host.addEventListener("focusin", pause);
    host.addEventListener("focusout", function (e) { if (!host.contains(e.relatedTarget)) run(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && host.classList.contains("is-in")) hide(); });

    var target = $("#product-" + p.id);
    function inView() {
      if (!target) return false;
      var r = target.getBoundingClientRect();
      return r.bottom > window.innerHeight * 0.15 && r.top < window.innerHeight * 0.85;
    }
    function show() {
      if (!host.hidden) return;
      try { localStorage.setItem(SEEN, String(Date.now())); } catch (e) {}
      host.hidden = false;
      void host.offsetWidth;
      host.classList.add("is-in");
      // el sonido solo si el navegador ya deja (tras un primer toque); si no,
      // suena en el primer toque mientras el aviso siga a la vista
      if (window.Sfx && window.Sfx.playSoon) {
        window.Sfx.playSoon("notify", cfg.duration, function () { return host.classList.contains("is-in"); });
      }
      run();
    }
    function tryShow() {
      if (!inView()) { show(); return; }
      // la prenda ya se está viendo: el aviso sale cuando deje de verse
      var wait = function () {
        if (inView()) return;
        window.removeEventListener("scroll", wait);
        setTimeout(function () { if (!inView()) show(); else window.addEventListener("scroll", wait, { passive: true }); }, 900);
      };
      window.addEventListener("scroll", wait, { passive: true });
    }
    setTimeout(tryShow, reduceMotion ? 300 : (mobile ? (cfg.delayMobile || cfg.delay) : cfg.delay));
  }

  /* ---------- Drops (propuesta B1 «Capítulos») ----------
     Índice de todos los drops y un capítulo por drop: número, nombre, fecha,
     historia, inspiración, collage de fotos y vídeo. Solo se pinta lo que el
     cliente ha confirmado; los huecos vacíos se ven solo con ?huecos en la
     dirección (para presentar la estructura). */
  var SHOW_SLOTS = /[?&]huecos\b/.test(location.search);
  if (SHOW_SLOTS) document.documentElement.classList.add("show-slots");
  function slot(text) { return SHOW_SLOTS ? el("span", { class: "slot", text: text }) : null; }
  function pad(n) { return String(n).padStart(2, "0"); }

  function renderDrops() {
    var index = $("[data-drops-index]");
    var stage = $("[data-drops-stage]");
    var section = $("#drops");
    if (!index || !stage || !section) return;
    var list = D.drops.map(function (d, i) { return { d: d, n: i + 1 }; }).reverse(); // el último, primero
    var links = {};
    var EASE_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";   // salida rápida y frenada larga
    var EASE_IN = "cubic-bezier(0.55, 0, 1, 0.45)";

    // marcador del drop activo: una raya que viaja por el índice (ordenador)
    var marker = el("li", { class: "drops__marker", "aria-hidden": "true" });
    index.appendChild(marker);
    list.forEach(function (it) {
      var a = el("a", { href: "#drop-" + it.d.id, "data-drop": it.d.id }, [
        el("span", { class: "drops__n", text: pad(it.n) }),
        el("span", { class: "drops__t", text: it.d.title })
      ]);
      a.addEventListener("click", function (e) {
        e.preventDefault();
        go(it.d.id);
      });
      links[it.d.id] = a;
      index.appendChild(el("li", null, [a]));
    });
    function placeMarker(instant) {
      var a = current && links[current];
      if (!a) return;
      instant = instant || !marker._placed;
      marker._placed = true;
      if (instant) marker.style.transition = "none";
      marker.style.transform = "translateY(" + a.offsetTop + "px)";
      marker.style.height = a.offsetHeight + "px";
      if (instant) { void marker.offsetWidth; marker.style.transition = ""; }
    }
    window.addEventListener("resize", function () { placeMarker(true); });

    function collage(d) {
      var box = el("div", { class: "collage" });
      var imgs = d.images.slice();
      var name = d.title;
      function fig(cls, src, i) {
        var f = el("figure", { class: cls }, [el("img", { src: photo(src), srcset: thumb(src) + " 480w, " + photo(src) + " 1120w", sizes: "(max-width: 720px) 92vw, 50vw", alt: i === 0 ? name + ", drop de nassville" : "", loading: "lazy", decoding: "async" })]);
        f.addEventListener("click", function () { openViewer(d.images, d.images.indexOf(src), name); });
        return f;
      }
      ["c1", "c2", "c3"].forEach(function (cls, i) { if (imgs[i]) box.appendChild(fig(cls, imgs[i], i)); });
      var rest = imgs.slice(3);
      if (d.video) {
        var v = el("button", { class: "c4 collage__video", type: "button", "aria-label": "Ver el vídeo del drop " + name }, [
          el("img", { src: VID + d.video.src + ".jpg", alt: "", loading: "lazy" }),
          el("span", { class: "collage__play", html: ICON.play })
        ]);
        v.addEventListener("click", function () { openPlayer(VID + d.video.src + ".mp4", VID + d.video.src + ".jpg"); });
        box.appendChild(v);
      } else if (rest.length > 3) {
        box.appendChild(fig("c4", rest.shift(), 3));
      } else if (SHOW_SLOTS && d.featured) {
        box.appendChild(el("div", { class: "c4 collage__empty" }, [slot("Vídeo del drop")]));
      }
      var last = rest.slice(0, 3);
      last.forEach(function (src, i) {
        var f = fig("c5", src, 4 + i);
        f.style.gridColumn = "span " + 12 / last.length;
        box.appendChild(f);
      });
      return box;
    }

    // botón al drop vecino: dir 1 = más antiguo, -1 = más reciente
    function stepLink(it, dir) {
      var a = el("a", { class: "chapter__step chapter__step--" + (dir > 0 ? "older" : "newer"), href: "#drop-" + it.d.id }, [
        el("span", { class: "chapter__step-k serif", text: dir > 0 ? "Drop anterior" : "Drop siguiente" }),
        el("b", null, [
          dir < 0 ? el("span", { class: "chapter__arrow", "aria-hidden": "true", text: "←" }) : null,
          el("span", { text: it.d.title }),
          dir > 0 ? el("span", { class: "chapter__arrow", "aria-hidden": "true", text: "→" }) : null
        ])
      ]);
      a.addEventListener("click", function (e) { e.preventDefault(); go(it.d.id); });
      return a;
    }

    function chapter(k) {
      var it = list[k], d = it.d;
      var p = d.product ? productById(d.product) : null;
      // cada línea del título va en su máscara para la entrada
      var title = el("h3", { class: "chapter__title", id: "drop-title-" + d.id, tabindex: "-1" });
      var parts = d.title.split(" & ");
      parts.forEach(function (t, i) {
        title.appendChild(el("span", { class: "chapter__line" }, [el("span", { text: t + (i < parts.length - 1 ? " &" : "") })]));
      });
      if (d.concept) title.appendChild(el("span", { class: "serif chapter__concept", text: d.concept }));
      else { var s = slot("Concepto en una frase"); if (s) title.appendChild(s); }

      var facts = el("dl", { class: "chapter__facts" });
      function fact(k2, v) { facts.appendChild(el("div", null, [el("dt", { text: k2 }), el("dd", null, [typeof v === "string" ? document.createTextNode(v) : v])])); }
      if (d.date) fact("Lanzamiento", d.date);
      if (d.inspiration) fact("Inspiración", d.inspiration);
      if (p) {
        var st = productState(p);
        fact("En la tienda", el("a", { class: "chapter__shop", href: productUrl(p), text: st === "out" ? "Ver la prenda · agotada" : "Ver la prenda →" }));
      }
      if (SHOW_SLOTS) {
        if (!d.date) fact("Lanzamiento", slot("Fecha"));
        if (!d.inspiration) fact("Inspiración", slot("Inspiración"));
      }
      var intro = el("div", { class: "chapter__intro" }, [
        d.story ? el("p", { class: "chapter__story", text: d.story }) : slot("Historia del drop: qué representa, de dónde sale"),
        facts.children.length ? facts : null
      ]);
      var kick = el("p", { class: "chapter__kick" }, [
        el("b", { text: "Drop " + pad(it.n) }),
        el("span", { class: "chapter__of", text: pad(it.n) + " / " + pad(list.length) }),
        d.kicker ? el("span", { text: d.kicker }) : null,
        d.date ? el("span", { text: d.date }) : null
      ]);
      var steps = el("nav", { class: "chapter__steps", "aria-label": "Otros drops" }, [
        list[k - 1] ? stepLink(list[k - 1], -1) : el("span"),
        list[k + 1] ? stepLink(list[k + 1], 1) : null
      ]);
      return el("article", { class: "chapter" + (d.featured ? " is-featured" : ""), id: "drop-" + d.id, "aria-labelledby": "drop-title-" + d.id }, [
        el("span", { class: "chapter__num", "aria-hidden": "true", text: pad(it.n) }),
        kick, title, intro.children.length ? intro : null, collage(d), steps
      ]);
    }

    /* ---- movimiento ----
       Entrada del capítulo: el número grande se desliza desde el lado por el
       que se viaja, el título sube línea a línea desde su máscara y las fotos
       se destapan (cortinilla + la foto se asienta) a medida que entran en
       pantalla. Salida: el capítulo se aparta hacia el lado contrario. */
    function anim(node, frames, opts) { return node && node.animate ? node.animate(frames, opts) : null; }
    var figObs = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        figObs.unobserve(e.target);
        uncover(e.target, 0);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }) : null;
    function uncover(f, delay) {
      f.classList.remove("is-veiled");
      if (reduceMotion) return;
      anim(f, [{ clipPath: "inset(100% 0 0 0 round 8px)", opacity: 1 }, { clipPath: "inset(0 0 0 0 round 8px)", opacity: 1 }], { duration: 760, delay: delay, easing: EASE_OUT, fill: "backwards" });
      anim($("img", f), [{ transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 1100, delay: delay, easing: EASE_OUT, fill: "backwards" });
    }
    function enter(node, dir) {
      var figs = $$(".collage > *", node);
      if (reduceMotion || !node.animate) { return; }
      dir = dir || 1;
      anim($(".chapter__num", node), [{ opacity: 0, transform: "translateX(" + 12 * dir + "%)" }, { opacity: 1, transform: "none" }], { duration: 900, easing: EASE_OUT, fill: "backwards" });
      anim($(".chapter__kick", node), [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 500, easing: EASE_OUT, fill: "backwards" });
      $$(".chapter__line > span", node).forEach(function (s, i) {
        anim(s, [{ transform: "translateY(105%)" }, { transform: "none" }], { duration: 760, delay: 80 + i * 90, easing: EASE_OUT, fill: "backwards" });
      });
      anim($(".chapter__intro", node), [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: 260, easing: EASE_OUT, fill: "backwards" });
      // las fotos que ya se ven se destapan en cadena; las de abajo, al llegar
      var vh = window.innerHeight, k = 0;
      figs.forEach(function (f) {
        f.classList.add("is-veiled");
        var r = f.getBoundingClientRect();
        if (r.top < vh * 0.92) uncover(f, 220 + k++ * 90);
        else if (figObs) figObs.observe(f);
        else f.classList.remove("is-veiled");
      });
    }
    function leave(node, dir) {
      if (!node || reduceMotion || !node.animate) return Promise.resolve();
      var a = anim(node, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(" + (-40 * dir) + "px)" }], { duration: 240, easing: EASE_IN, fill: "forwards" });
      return a.finished.catch(function () {});
    }

    var current = null, busy = false, queued = null;
    function mark(id) {
      Object.keys(links).forEach(function (key) {
        links[key].classList.toggle("is-on", key === id);
        if (key === id) links[key].setAttribute("aria-current", "true"); else links[key].removeAttribute("aria-current");
      });
      placeMarker(false);
    }
    function mount(k) {
      var node = chapter(k);
      stage.innerHTML = "";
      stage.appendChild(node);
      return node;
    }
    // cambio de drop pedido por la persona: aparta el capítulo, vuelve al
    // principio de la sección (con el escenario vacío, así el salto no se ve)
    // y trae el nuevo. Si llega otro clic a mitad, se atiende el último.
    function go(id) {
      if (busy) { queued = id; return; }
      var k = list.findIndex(function (it) { return it.d.id === id; });
      if (k < 0 || list[k].d.id === current) return;
      var from = list.findIndex(function (it) { return it.d.id === current; });
      var dir = k > from ? 1 : -1;
      busy = true;
      var old = stage.firstElementChild;
      current = list[k].d.id;
      mark(current);
      history.replaceState(null, "", "#drop-" + current);
      sfx("deal");
      links[current].scrollIntoView({ block: "nearest", inline: "center", behavior: reduceMotion ? "instant" : "smooth" });
      leave(old, dir).then(function () {
        stage.style.minHeight = stage.offsetHeight + "px"; // sin saltos mientras se cambia
        var far = Math.abs(window.scrollY - anchorY(section)) > 2;
        var node = mount(k);
        if (far) window.scrollTo({ top: anchorY(section), behavior: "instant" });
        stage.style.minHeight = "";
        enter(node, dir);
        $(".chapter__title", node).focus({ preventScroll: true });
        // las fotos de arriba cargan después del salto: se recoloca si se mueve
        if (far) goTo(section, false);
        busy = false;
        if (queued) { var q = queued; queued = null; go(q); }
      });
    }

    // al llegar con #drop-… (desde la tienda o la ficha) o al cambiar la dirección
    function fromHash(initial) {
      var m = location.hash.match(/^#drop-(.+)$/);
      if (!m) return false;
      var id = decodeURIComponent(m[1]);
      if (initial || current === null) {
        var k = Math.max(0, list.findIndex(function (it) { return it.d.id === id; }));
        current = list[k].d.id;
        mark(current);
        mount(k);
        goTo(section, false);
      } else go(id);
      return true;
    }
    if (!fromHash(true)) {
      var k0 = Math.max(0, list.findIndex(function (it) { return it.d.featured; }));
      current = list[k0].d.id;
      mark(current);
      mount(k0);
    }
    window.addEventListener("hashchange", function () { fromHash(false); });

    // la primera vez que se ve el capítulo, entra con su animación
    if ("IntersectionObserver" in window && !reduceMotion) {
      var first = stage.firstElementChild;
      $$(".collage > *", first).forEach(function (f) { f.classList.add("is-veiled"); });
      var seen = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        seen.disconnect();
        if (stage.firstElementChild === first) enter(first, 1);
      }, { threshold: 0.12 });
      seen.observe(stage);
    }
  }

  /* ---------- Ficha de producto (propuesta F1 «Mosaico + panel blanco») ----------
     Dos tercios de fotos en mosaico y un tercio de panel blanco que se queda
     fijo. Tallas siempre a la vista: las agotadas, tachadas; las que el
     cliente aún no ha confirmado, «a consultar» por email. En móvil: fotos
     deslizables arriba, el panel debajo y una barra de compra fija. */
  function mailto(subject) {
    var mail = D.store && D.store.email;
    return mail ? "mailto:" + mail + "?subject=" + encodeURIComponent(subject) : null;
  }

  function renderProductPage() {
    var root = $("[data-pdp]");
    if (!root) return;
    var q = new URLSearchParams(location.search);
    var p = productById(q.get("id"));
    if (!p) {
      root.innerHTML = "";
      root.classList.add("pdp--missing");
      root.appendChild(el("div", { class: "pdp__missing" }, [
        el("h1", { class: "display", text: "Esta prenda no está" }),
        el("p", { class: "lede", text: "Puede que el enlace esté mal o que la prenda ya no forme parte de la tienda." }),
        el("a", { class: "btn btn--primary", href: "./#shop", text: "Ver la tienda" })
      ]));
      return;
    }
    document.title = p.name + " · " + p.type + " — nassville®";
    var ci = parseInt(q.get("color"), 10);
    var state = { color: p.colorways[ci] ? ci : firstColor(p), size: null };

    var gal = $("[data-pdp-gallery]");
    var count = $("[data-pdp-count]");
    var panel = $("[data-pdp-panel]");
    var buy = $("[data-pdp-buybar]");

    var name = el("h1", { class: "pdp__name", text: p.name });
    var meta = el("p", { class: "pdp__type", text: p.type });
    var price = el("p", { class: "pdp__price", text: euro(p.price) });
    var status = el("p", { class: "pdp__status", "aria-live": "polite" });
    var colors = null;
    if (p.colorways.length > 1) {
      colors = el("div", { class: "pdp__colors", role: "group", "aria-label": "Color" });
      p.colorways.forEach(function (c, i) {
        var out = stockState(c.stock) === "out";
        var b = el("button", { type: "button", class: "pdp__color" + (out ? " is-out" : ""), "aria-pressed": "false", text: c.name + (out ? " · agotado" : "") });
        b.addEventListener("click", function () {
          if (state.color === i) return;
          state.color = i; state.size = null; paint(true);
          history.replaceState(null, "", productUrl(p, i));
        });
        colors.appendChild(b);
      });
    }
    var sizes = el("fieldset", { class: "sizes pdp__sizes" });
    var guideBtn = el("button", { class: "pdp__guide", type: "button", text: "Guía de tallas" });
    var sizeHead = el("div", { class: "pdp__label" }, [el("span", { text: "Talla" }), guideBtn]);
    var ask = el("p", { class: "pdp__ask" });
    var cta = el("button", { class: "btn pdp__cta", type: "button" });
    var note = el("p", { class: "pdp__note", "aria-live": "polite" });
    var buyCta = $("[data-pdp-buy]", buy);
    var buyPrice = $("[data-pdp-buy-price]", buy);

    // información de compra: solo lo confirmado por el cliente
    var S = D.store || {};
    var info = el("dl", { class: "pdp__info" });
    function row(k, v) { info.appendChild(el("div", null, [el("dt", { text: k }), el("dd", { html: v })])); }
    if (S.shipping) {
      row("Envío", S.shipping.zones.map(function (z) { return z.name + " " + euro(z.price); }).join(" · ") +
        "<br>Gratis en pedidos de más de " + euro(S.shipping.freeFrom) + ". <a href=\"ayuda.html#envios\">Detalles</a>");
    }
    if (S.returns) row("Devoluciones", S.returns.days + " días. Los cambios de talla se hacen con una devolución y un pedido nuevo. <a href=\"ayuda.html#devoluciones\">Cómo devolver</a>");
    if (S.payments) row("Pago", S.payments.methods.join(" · "));
    var drop = p.drop ? dropById(p.drop) : null;

    panel.appendChild(el("nav", { class: "pdp__crumb", "aria-label": "Estás en" }, [el("a", { href: "./#shop", text: "Shop" }), el("span", { "aria-hidden": "true", text: " / " }), el("span", { text: p.type.split(" · ")[0] })]));
    panel.appendChild(el("div", { class: "pdp__head" }, [name, meta]));
    panel.appendChild(el("div", { class: "pdp__priceline" }, [price, status]));
    if (colors) panel.appendChild(colors);
    panel.appendChild(el("div", null, [sizeHead, sizes, ask]));
    panel.appendChild(cta);
    panel.appendChild(note);
    panel.appendChild(info);
    if (drop) panel.appendChild(el("a", { class: "pdp__drop", href: "./#drop-" + drop.id, text: "La historia del drop " + drop.title + " →" }));

    var imgs = [];
    function paintGallery() {
      var c = p.colorways[state.color];
      gal.innerHTML = "";
      imgs = c.images.map(function (src, i) {
        var im = el("img", { src: photo(src), alt: p.name + " " + c.name + ", foto " + (i + 1) + " de " + c.images.length, loading: i < 2 ? "eager" : "lazy", decoding: "async", draggable: "false" });
        var b = el("button", { class: "pdp__shot", type: "button", "aria-label": "Ampliar foto " + (i + 1) }, [im]);
        b.addEventListener("click", function () { if (!gal._dragged) openProductViewer(p, state.color, i, im, function () { return im; }); });
        gal.appendChild(b);
        return im;
      });
      // ordenador: escaparate de tres fotos; si hay más, la tercera lo dice
      // y abre el visor, donde se ven todas
      if (imgs.length > 3) {
        var third = gal.children[2];
        third.appendChild(el("span", { class: "pdp__more", "aria-hidden": "true", text: "+" + (imgs.length - 3) + (imgs.length - 3 === 1 ? " foto" : " fotos") }));
        third.setAttribute("aria-label", "Ampliar foto 3 y ver las " + imgs.length + " fotos");
      }
      gal.dataset.n = Math.min(imgs.length, 3);
      gal.scrollLeft = 0;
      count.textContent = "1 / " + imgs.length;
      count.hidden = imgs.length < 2;
    }
    gal.addEventListener("scroll", function () {
      var i = Math.round(gal.scrollLeft / Math.max(gal.clientWidth, 1));
      count.textContent = (i + 1) + " / " + imgs.length;
    }, { passive: true });

    function paint(colorChanged) {
      var c = p.colorways[state.color];
      var st = stockState(c.stock);
      if (colorChanged !== false) paintGallery();
      document.documentElement.style.setProperty("--tint", c.tint || "#262c57");
      if (colors) $$(".pdp__color", colors).forEach(function (b, i) {
        b.classList.toggle("is-on", i === state.color);
        b.setAttribute("aria-pressed", i === state.color ? "true" : "false");
      });
      status.className = "pdp__status is-" + st;
      status.textContent = st === "out" ? (p.colorways.length > 1 ? "Agotado en " + c.name : "Agotado")
        : st === "ask" ? "Tallas a consultar" : st === "low" ? "Últimas unidades" : "Disponible";

      sizes.innerHTML = "";
      sizes.appendChild(el("legend", { class: "sr-only", text: "Talla" }));
      var asking = [];
      Object.keys(c.stock).forEach(function (s) {
        var n = c.stock[s];
        var can = n > 0;
        if (n === null) asking.push(s);
        var input = el("input", { type: "radio", name: "pdp-size", value: s, disabled: can ? null : "" });
        input.addEventListener("change", function () { var was = state.size; state.size = s; paintCta(was !== s); });
        var label = el("label", { class: "size" + (n === null ? " is-ask" : ""), title: n === 0 ? "Agotada" : n === null ? "A consultar" : n <= 3 ? "Quedan " + n : "" }, [input, el("span", { text: s })]);
        if (can && n <= 3) label.appendChild(el("i", { class: "size__low", "aria-hidden": "true" }));
        label.appendChild(el("span", { class: "sr-only", text: n === 0 ? " agotada" : n === null ? " a consultar" : n <= 3 ? " últimas unidades" : "" }));
        sizes.appendChild(label);
      });
      sizeThumb(sizes);
      ask.innerHTML = "";
      var link = mailto(p.name + " " + c.name + " · talla " + asking.join("/"));
      if (asking.length && link) {
        ask.appendChild(document.createTextNode("¿Buscas la " + asking.join(" o la ") + "? "));
        ask.appendChild(el("a", { href: link, text: "Escríbenos y te decimos si queda" }));
        ask.appendChild(document.createTextNode("."));
      }
      ask.hidden = !ask.childNodes.length;
      paintCta();
    }

    function setCta(text, mode, disabled, slot) {
      [cta, buyCta].forEach(function (b, k) {
        if (k === 0) (slot ? slotButton : swapText)(b, text); else b.textContent = text;
        b.dataset.mode = mode;
        if (disabled) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");
      });
    }
    function paintCta(slot) {
      var c = p.colorways[state.color];
      var st = stockState(c.stock);
      buyPrice.textContent = euro(p.price);
      if (st === "out") {
        setCta(p.colorways.length > 1 ? "Agotado en " + c.name : "Agotado", "none", true);
        swapText(note, "Síguenos en Instagram para enterarte del próximo drop.");
        return;
      }
      if (st === "ask") {
        setCta("Consultar disponibilidad", "ask", false);
        swapText(note, "");
        return;
      }
      if (!state.size) {
        setCta("Elige tu talla", "add", true);
        swapText(note, "");
        return;
      }
      var left = c.stock[state.size];
      setCta("Añadir a la bolsa · " + state.size, "add", false, slot);
      swapText(note, left <= 3 ? "Quedan " + left + " en " + state.size + "." : "Disponible en " + state.size + ".");
    }

    function onBuy(btn) {
      var c = p.colorways[state.color];
      if (btn.dataset.mode === "none") { sfx("deny"); return; }
      if (btn.dataset.mode === "ask") { var l = mailto(p.name + " " + c.name); if (l) location.href = l; return; }
      if (!state.size) {
        nudgeSizes(sizes, note);
        if (btn === buyCta) sizes.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        return;
      }
      var left = c.stock[state.size];
      if (Bag.add({ id: p.id, color: c.name, size: state.size }, left).capped) {
        sfx("deny");
        swapText(note, "Ya tienes en la bolsa " + (left === 1 ? "la única" : "las " + left) + " que " + (left === 1 ? "queda" : "quedan") + " en " + state.size + ".");
        return;
      }
      flyToBag(btn, thumb(c.images[0]), updateBag);
      sfx("register", { land: reduceMotion ? 120 : 700 });
      if (btn === cta) confirmOn(cta, paintCta); else paintCta();
      toast("<strong>" + p.name + "</strong> · " + c.name + " · " + state.size + " a tu bolsa. <a href=\"carrito.html\">Ver bolsa</a>");
    }
    cta.addEventListener("click", function () { onBuy(cta); });
    buyCta.addEventListener("click", function () { onBuy(buyCta); });
    guideBtn.addEventListener("click", openSizeGuide);

    // ratón: arrastrar la galería en pantallas estrechas no debe ampliar la foto
    gal.addEventListener("pointerdown", function (e) { gal._x = e.clientX; gal._dragged = false; });
    gal.addEventListener("pointermove", function (e) { if (gal._x !== undefined && Math.abs(e.clientX - gal._x) > 8) gal._dragged = true; });
    gal.addEventListener("pointerup", function () { gal._x = undefined; setTimeout(function () { gal._dragged = false; }, 0); });

    paint(true);
  }

  /* ---------- Guía de tallas ----------
     Largo de la prenda, ancho de pecho y largo de manga por talla. Mientras el
     cliente no pase las medidas (sizeGuide: null) la tabla sale con guiones y
     una forma de pedirlas, nunca con medidas inventadas. */
  function sizeGuideTable() {
    var G = D.sizeGuide;
    var sizes = ["S", "M", "L", "XL"];
    var cols = [["length", "Largo"], ["chest", "Ancho de pecho"], ["sleeve", "Largo de manga"]];
    var table = el("table", { class: "guide__table" }, [
      el("caption", { class: "sr-only", text: "Medidas de la prenda en centímetros" }),
      el("thead", null, [el("tr", null, [el("th", { scope: "col", text: "Talla" })].concat(cols.map(function (c) { return el("th", { scope: "col", text: c[1] }); })))]),
      el("tbody", null, sizes.map(function (s) {
        return el("tr", null, [el("th", { scope: "row", text: s })].concat(cols.map(function (c) {
          var v = G && G[s] && G[s][c[0]];
          return el("td", { text: v ? v + " cm" : "—" });
        })));
      }))
    ]);
    var wrap = el("div", { class: "guide__body" }, [
      el("figure", { class: "guide__fig", "aria-hidden": "true", html: '<svg viewBox="0 0 200 160"><path d="M62 18 40 26 12 60l22 16 14-14v86h104V62l14 14 22-16-28-34-22-8c-4 12-18 20-38 20S66 30 62 18Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M48 66h104" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/><path d="M164 30v118" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/><path d="M114 22 178 64" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/><text x="100" y="60" text-anchor="middle">pecho</text><text x="176" y="100" text-anchor="middle" transform="rotate(90 176 100)">largo</text><text x="150" y="18" text-anchor="middle">manga</text></svg>' }),
      table
    ]);
    if (!G) {
      var link = mailto("Medidas de una prenda");
      var p = el("p", { class: "guide__note" }, [document.createTextNode("Estamos midiendo cada prenda talla a talla. Mientras tanto, ")]);
      p.appendChild(link ? el("a", { href: link, text: "escríbenos" }) : document.createTextNode("escríbenos"));
      p.appendChild(document.createTextNode(" y te pasamos las medidas de la que te interese."));
      wrap.appendChild(p);
    }
    return wrap;
  }
  function renderSizeGuides() {
    $$("[data-size-guide]").forEach(function (box) { box.innerHTML = ""; box.appendChild(sizeGuideTable()); });
  }
  function openSizeGuide() {
    var dlg = $("[data-guide]");
    if (!dlg) return;
    lastFocus = document.activeElement;
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  function setupSizeGuide() {
    renderSizeGuides();
    var dlg = $("[data-guide]");
    if (!dlg) return;
    $("[data-guide-close]", dlg).addEventListener("click", function () { dlg.close(); if (lastFocus) lastFocus.focus(); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  }

  /* ---------- Newsletter ----------
     Aún no se sabe qué herramienta usa el cliente (Mailchimp, Brevo…). Hasta
     entonces el pie invita a seguir la cuenta de Instagram y NO hay ningún
     formulario que aparente apuntar a nadie. Para activarla: poner el
     proveedor en NASS.store.newsletter, conectar el envío real y mostrar el
     bloque [data-newsletter-form] del pie. */
  function setupNewsletter() {
    var form = $("[data-newsletter-form]");
    var follow = $("[data-newsletter-follow]");
    var live = !!(D.store && D.store.newsletter && D.store.newsletter.provider);
    if (form) form.hidden = !live;
    if (follow) follow.hidden = live;
  }

  /* ---------- Vista ampliada de producto: cartas que se voltean ---------- */
  // La foto activa es la carta del centro, boca arriba; las de los lados están
  // boca abajo. Al pasar de foto, la del centro se voltea y se va a un lado y
  // la siguiente se voltea al llegar al centro.
  var pv = {
    dialog: $("[data-pview]"),
    stage: $("[data-pview-stage]"),
    deck: $("[data-pview-deck]"),
    video: $("[data-pview-video]"),
    name: $("[data-pview-name]"),
    meta: $("[data-pview-meta]"),
    count: $("[data-pview-count]"),
    cta: $("[data-pview-cta]"),
    stamp: $("[data-pview-stamp]"),
    prev: $("[data-pview-prev]"),
    next: $("[data-pview-next]"),
    product: null, colorway: null, cards: [], i: 0, opener: null
  };

  function pvOffset(k) {
    var n = pv.cards.length;
    var o = ((k - pv.i) % n + n) % n;
    if (o > n / 2) o -= n;
    return o;
  }

  // Pose de una carta según su distancia al centro (o puede ser fraccionaria
  // mientras se arrastra): se desplaza, se aleja, gira y encoge a la vez, así
  // que la carta va volteándose con el dedo y al soltar sigue desde ahí.
  var MOVE_EASE = "transform 760ms cubic-bezier(0.65, 0, 0.35, 1)";   // flechas, teclado, clic
  var RELEASE_EASE = "transform 640ms cubic-bezier(0.22, 1, 0.36, 1)"; // al soltar: continúa y frena
  function pvGap() {
    var w = pv.cards[0] ? pv.cards[0].offsetWidth : 300;
    return w * (window.innerWidth <= 720 ? 0.86 : 0.8);
  }
  function pvPose(card, o, gap) {
    var a = Math.min(Math.abs(o), 2), s = o < 0 ? -1 : 1;
    var near = Math.min(a, 1), far = Math.max(a - 1, 0);
    var x = s * gap * (near + far * 0.7);
    var z = -180 * near - 180 * far;
    var rot = -180 * s * near;          // derecha boca abajo hacia un lado, izquierda hacia el otro
    var scale = 1 - 0.16 * near - 0.14 * far;
    card.style.transform = "translate(-50%, -50%) translateX(" + x.toFixed(1) + "px) translateZ(" + z.toFixed(1) + "px) rotateY(" + rot.toFixed(2) + "deg) scale(" + scale.toFixed(3) + ")";
    card.style.setProperty("--face-o", Math.abs(o) <= 1.35 ? 1 : Math.max(0, 1 - (Math.abs(o) - 1.35) / 0.5));
    card.style.zIndex = String(10 - Math.round(Math.abs(o) * 2));
  }

  // progress: fracción del paso en curso al arrastrar (positivo = hacia la siguiente)
  function pvLayout(instant, progress, transition) {
    var n = pv.cards.length;
    var gap = pvGap();
    progress = progress || 0;
    pv.cards.forEach(function (card, k) {
      var base = pvOffset(k);
      var o = base - progress;
      // una carta que da la vuelta al mazo (de un extremo al otro) no se anima
      var jump = card._o !== undefined && Math.abs(o - card._o) > 1.5;
      var still = reduceMotion || instant || jump;
      card.style.transition = still ? "none" : (transition || MOVE_EASE);
      // sin animación tampoco se anima la transparencia de las caras: así las
      // cartas de reserva no se ven un instante al abrir y luego se desvanecen
      card.classList.toggle("no-anim", !!still);
      pvPose(card, o, gap);
      card._o = o;
      card.dataset.pos = String(Math.max(-2, Math.min(2, base)));
      card.setAttribute("aria-hidden", base === 0 ? "false" : "true");
      card.tabIndex = Math.abs(base) === 1 ? 0 : -1;
    });
    pv.count.textContent = (pv.i + 1) + " / " + n;
    pv.prev.disabled = pv.next.disabled = n < 2;
  }

  function pvGo(step, transition) {
    pvEndEmerge(); // si se mueve el mazo mientras aún llega, la llegada termina ya
    var n = pv.cards.length;
    if (n < 2) return;
    sfx("card");
    pv.i = (pv.i + step + n) % n;
    pvLayout(false, 0, transition);
  }

  // La foto tocada crece hasta ser la carta central y las demás cartas se
  // abren en abanico desde detrás de ella; al cerrar, la carta vuelve a
  // encogerse sobre su foto. Solo se animan transform y opacity (van en la
  // GPU), así que el vídeo o las fotos que se cargan no lo entrecortan.
  var FLY_EASE = "cubic-bezier(0.3, 0, 0.1, 1)"; // arranca suave, frena largo y sin quedarse colgado
  var FLY_MS = 480;
  function pvVisible(node) {
    if (!node || !node.isConnected) return null;
    var r = node.getBoundingClientRect();
    if (r.width < 8 || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return null;
    return r;
  }
  // Marco con la esquina y la sombra de la carta, colocado en "box" y que
  // arranca transformado sobre "far". La foto de dentro se recalcula a cada
  // 10 % del viaje para cubrir siempre el marco sin deformarse, aunque la foto
  // de origen tenga otra proporción que la carta.
  function pvGhost(src, natural, filter, box, far) {
    var sx = far.width / box.width, sy = far.height / box.height;
    var W = natural.w || box.width, H = natural.h || box.height;
    var base = Math.max(box.width / W, box.height / H); // la foto cubriendo el marco sin escalar
    // la foto a su proporción real, centrada y cubriendo el marco
    var fit = "left:" + (box.width - W * base) / 2 + "px;top:" + (box.height - H * base) / 2 + "px;width:" + W * base + "px;height:" + H * base + "px";
    var colour = el("img", { src: src, alt: "", style: fit });
    var grey = filter ? el("img", { src: src, alt: "", style: fit + ";filter:" + filter }) : null;
    var ghost = el("div", { class: "pv-ghost", "aria-hidden": "true",
      style: "left:" + box.left + "px;top:" + box.top + "px;width:" + box.width + "px;height:" + box.height + "px" }, grey ? [grey, colour] : [colour]);
    var dx = (far.left + far.width / 2) - (box.left + box.width / 2), dy = (far.top + far.height / 2) - (box.top + box.height / 2);
    // p = 0 en "far", 1 en "box"
    var boxK = [], imgK = [];
    for (var i = 0; i <= 10; i++) {
      var p = i / 10;
      var bx = sx + (1 - sx) * p, by = sy + (1 - sy) * p;
      var cover = Math.max(bx * box.width / W, by * box.height / H) / base;
      boxK.push({ offset: p, transform: "translate(" + (dx * (1 - p)) + "px, " + (dy * (1 - p)) + "px) scale(" + bx + ", " + by + ")" });
      imgK.push({ offset: p, transform: "scale(" + (cover / bx) + ", " + (cover / by) + ")" });
    }
    return { el: ghost, imgs: grey ? [grey, colour] : [colour], colour: colour, grey: grey, boxK: boxK, imgK: imgK };
  }
  function pvFly(g, toFar, opt) {
    function flip(k) { return k.map(function (f) { return { offset: 1 - f.offset, transform: f.transform }; }).reverse(); }
    g.imgs.forEach(function (im) { im.animate(toFar ? flip(g.imgK) : g.imgK, opt); });
    return g.el.animate(toFar ? flip(g.boxK) : g.boxK, opt);
  }
  function natural(img) { return { w: img.naturalWidth, h: img.naturalHeight }; }
  function greyOf(img) { var f = getComputedStyle(img).filter; return f && f !== "none" ? f : ""; }

  function pvEmerge(origin) {
    var from = pvVisible(origin);
    var center = pv.cards[pv.i];
    if (!from || !center || reduceMotion || !center.animate) return false;
    var to = center.getBoundingClientRect();
    var g = pvGhost(origin.currentSrc || origin.src, natural(origin), greyOf(origin), to, from);
    pv.dialog.appendChild(g.el);
    pv.dialog.classList.add("is-emerging");
    var opt = { duration: FLY_MS, easing: FLY_EASE, fill: "both" };
    var fly = pvFly(g, false, opt);
    sfx("deal", { delay: FLY_MS * 0.4 });
    if (g.grey) g.colour.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FLY_MS, easing: "ease-in-out", fill: "both" });
    // mesa vacía mientras la foto viaja; las demás salen de detrás cuando ya la tapa
    var centerT = center.style.transform;
    pv.cards.forEach(function (card) { card.style.visibility = "hidden"; });
    pv.emerge = { ghost: g.el, timer: setTimeout(function () {
      pv.cards.forEach(function (card, k) {
        var o = pvOffset(k);
        if (o === 0) return;
        card.style.visibility = "";
        card.animate([{ transform: centerT + " scale(0.92)" }, { transform: card.style.transform }],
          { duration: 420, delay: (Math.abs(o) - 1) * 50, easing: ENTER, fill: "backwards", id: "emerge" });
      });
    }, FLY_MS * 0.45) };
    fly.onfinish = pvEndEmerge;
    return true;
  }
  // termina la llegada (al aterrizar, o antes si se mueve el mazo o se cierra)
  function pvEndEmerge() {
    var e = pv.emerge;
    if (!e) return;
    pv.emerge = null;
    clearTimeout(e.timer);
    pv.cards.forEach(function (card) {
      card.style.visibility = "";
      card.getAnimations().forEach(function (a) { if (a.id === "emerge") a.finish(); });
    });
    e.ghost.remove();
    // "is-emerging" se queda hasta cerrar: quitarlo reiniciaba el fundido
    // general de la ventana y se veía un parpadeo en negro al terminar
    if (!pv.closing) pvAfterOpen();
  }
  // lo pesado (vídeo de fondo y el resto de fotos) espera a que la carta aterrice
  function pvAfterOpen() {
    $$("img[data-src]", pv.deck).forEach(function (im) { im.src = im.dataset.src; im.removeAttribute("data-src"); });
    var v = pv.video;
    if (v.dataset.src && !reduceMotion) {
      v.src = v.dataset.src;
      v.removeAttribute("data-src");
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    }
  }

  function openProductViewer(p, ci, start, origin, onReturn) {
    var c = p.colorways[ci];
    var st = stockState(c.stock);
    pv.product = p; pv.colorway = ci; pv.i = start || 0;
    pv.opener = document.activeElement;
    pv.origin = origin || null;
    pv.onReturn = onReturn || null;
    pv.dialog.style.setProperty("--tint", c.tint || "#262c57");
    pv.name.textContent = p.name;
    pv.meta.textContent = p.colorways.length > 1 ? c.name : "";
    pv.stamp.hidden = st !== "out";
    pv.cta.textContent = st === "out" ? "Avísame si vuelve" : "Elegir talla";
    pv.cta.className = "btn pview__cta " + (st === "out" ? "btn--ghost" : "btn--primary");
    pv.cta.dataset.mode = st === "out" ? "notify" : "sizes";
    pv.cta.setAttribute("aria-controls", st === "out" ? "pview-notify" : "pview-sheet");
    pvNotify(false, true);
    pvSheet(false);
    pv.size = null;
    pvRenderSizes();

    // fondo: vídeo de la prenda con el filtro de su color. Es un clip propio
    // («-bg»: 14 s desde «start», sin audio, 960 px) y no la película entera:
    // detrás del tinte no se nota y pesa una fracción (el corto: 19 MB → 0,6 MB)
    if (c.video) {
      pv.video.poster = VID + c.video.src + "-bg.jpg";
      pv.video.dataset.src = VID + c.video.src + "-bg.mp4";
      pv.video._start = 0;
    }

    pv.deck.innerHTML = "";
    var n = c.images.length;
    pv.cards = c.images.map(function (src, k) {
      // la central y sus vecinas ya; las de reserva cuando la carta aterriza
      var o = ((k - pv.i) % n + n) % n; if (o > n / 2) o -= n;
      var near = Math.abs(o) <= 1;
      var card = el("div", { class: "pcard", role: "group", "aria-roledescription": "carta", "aria-label": "Foto " + (k + 1) + " de " + n }, [
        el("div", { class: "pcard__face pcard__front" }, [
          el("img", { src: near ? photo(src) : null, "data-src": near ? null : photo(src), alt: k === 0 ? p.name + " " + p.type + ", " + c.name : "", decoding: "async" })
        ]),
        el("div", { class: "pcard__face pcard__back", "aria-hidden": "true" }, [
          el("span", { class: "pcard__emblem", "data-logo": "emblem" }),
          el("span", { class: "pcard__word", "data-logo": "word" })
        ])
      ]);
      // tocar una carta lateral la trae al centro
      card.addEventListener("click", function () { var o = pvOffset(k); if (o !== 0 && !pv.dragged) pvGo(o); });
      card.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); var o = pvOffset(k); if (o) pvGo(o); } });
      pv.deck.appendChild(card);
      return card;
    });
    paintLogos();

    // al bloquear el scroll desaparece la barra: se compensa su ancho para que
    // la página no se recoloque (la foto de origen sigue en su sitio al cerrar)
    var bar = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.style.paddingRight = bar > 0 ? bar + "px" : "";
    document.documentElement.classList.add("is-locked");
    if (typeof pv.dialog.showModal === "function") pv.dialog.showModal(); else pv.dialog.setAttribute("open", "");
    // colocar las cartas con la ventana ya visible: con ella oculta las cartas
    // miden 0 px y los dorsos laterales quedaban escondidos tras la central
    pvLayout(true);
    if (!pvEmerge(pv.origin)) pvAfterOpen();
    $("[data-pview-close]").focus();
  }

  /* Panel de tallas dentro de la vista ampliada */
  pv.sheet = $("[data-pview-sheet]");
  pv.sizes = $("[data-pview-sizes]");
  pv.add = $("[data-pview-add]");
  pv.legend = $("[data-pview-legend]");
  pv.sheetMeta = $("[data-pview-sheet-meta]");

  function pvSheetOpen() { return pv.sheet.dataset.open === "true"; }
  function pvSheet(open) {
    pv.sheet.dataset.open = open ? "true" : "false";
    pv.sheet.setAttribute("aria-hidden", open ? "false" : "true");
    pv.sheet.inert = !open;
    pv.cta.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      var first = $("input:not(:disabled)", pv.sizes);
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 60);
    }
  }

  function pvRenderSizes() {
    var p = pv.product, c = p.colorways[pv.colorway];
    pv.sheetMeta.textContent = c.name + " · " + euro(p.price);
    pv.sizes.innerHTML = "";
    pv.sizes.appendChild(el("legend", { class: "sr-only", text: "Talla" }));
    Object.keys(c.stock).forEach(function (s) {
      var n = c.stock[s];
      var input = el("input", { type: "radio", name: "pview-size", value: s, disabled: n > 0 ? null : "" });
      input.addEventListener("change", function () { var was = pv.size; pv.size = s; pvPaintAdd(was !== s); });
      var label = el("label", { class: "size", title: n === 0 ? "Agotada" : n <= 3 ? "Quedan " + n : "" }, [input, el("span", { text: s })]);
      if (n > 0 && n <= 3) label.appendChild(el("i", { class: "size__low", "aria-hidden": "true" }));
      if (n === 0) label.appendChild(el("span", { class: "sr-only", text: " agotada" }));
      else if (n <= 3) label.appendChild(el("span", { class: "sr-only", text: " últimas unidades" }));
      pv.sizes.appendChild(label);
    });
    pv.legend.hidden = !Object.keys(c.stock).some(function (k) { return c.stock[k] > 0 && c.stock[k] <= 3; });
    sizeThumb(pv.sizes);
    pvPaintAdd();
  }

  function pvPaintAdd(slot) {
    var c = pv.product.colorways[pv.colorway];
    if (!pv.size) {
      swapText(pv.add, "Elige una talla");
      pv.add.setAttribute("aria-disabled", "true");
    } else {
      var left = c.stock[pv.size];
      (slot ? slotButton : swapText)(pv.add, "Añadir a la bolsa · " + pv.size + (left <= 3 ? " (quedan " + left + ")" : ""));
      pv.add.removeAttribute("aria-disabled");
    }
  }

  /* Agotado: el aviso por email brota del botón, dentro de la vista ampliada
     (el toast y el pie de la página quedan tapados por el diálogo) */
  pv.notify = $("[data-pview-notify]");
  pv.notifyMeta = $("[data-pview-notify-meta]");
  pv.notifyEmail = $("#pview-email");
  pv.notifyConsent = $("[data-pview-notify-consent]");
  pv.notifyError = $("[data-pview-notify-error]");
  pv.notifyDone = $("[data-pview-notify-done]");
  pv.notifySend = $(".composer__send", pv.notify);

  function pvNotifyOpen() { return pv.notify.dataset.open === "true"; }
  function pvNotifyReset() {
    pv.notify.classList.remove("is-done");
    pv.notifyDone.textContent = "";
    pv.notifyError.hidden = true;
    pv.notifyError.dataset.kind = "";
    pv.notifyEmail.removeAttribute("aria-invalid");
    pv.notifySend.classList.remove("is-sent");
    pv.notifySend.setAttribute("aria-label", "Avisarme");
  }
  function pvNotifySet(open) {
    pv.notify.dataset.open = open ? "true" : "false";
    pv.notify.setAttribute("aria-hidden", open ? "false" : "true");
    pv.notify.inert = !open;
    pv.cta.setAttribute("aria-expanded", open ? "true" : "false");
  }
  // abrir: la burbuja sale del botón con un rebote (escala desde el punto del
  // botón, la cola apuntándole), el contenido llega en cascada y suena la campana
  function pvNotify(open, instant) {
    clearTimeout(pv.notifyTimer);
    (pv.notifyAnims || []).forEach(function (a) { a.cancel(); });
    pv.notifyAnims = [];
    if (!open) {
      if (!pvNotifyOpen()) return;
      if (instant || reduceMotion || !pv.notify.animate) { pvNotifySet(false); return; }
      pv.cta.setAttribute("aria-expanded", "false");
      var out = pv.notify.animate([
        { transform: "translateX(-50%)", opacity: 1, filter: "blur(0)" },
        { transform: "translateX(-50%) translateY(10px) scale(0.55)", opacity: 0, filter: "blur(4px)" }
      ], { duration: 200, easing: "cubic-bezier(0.4, 0, 1, 1)" });
      pv.notifyAnims.push(out);
      out.onfinish = function () { pvNotifySet(false); };
      return;
    }
    var p = pv.product, c = p.colorways[pv.colorway];
    pv.notifyMeta.textContent = p.name + " · " + c.name;
    pvNotifyReset();
    pvSheet(false);
    pvNotifySet(true);
    // la escala nace en el centro del botón (en móvil el botón ocupa todo el
    // ancho y la burbuja sale de su centro; en escritorio, de su lado)
    var box = pv.notify.getBoundingClientRect(), b = pv.cta.getBoundingClientRect();
    var ox = Math.max(28, Math.min(box.width - 28, b.left + b.width / 2 - box.left));
    pv.notify.style.setProperty("--ox", ox + "px");
    setTimeout(function () { if (pvNotifyOpen()) pv.notifyEmail.focus({ preventScroll: true }); }, reduceMotion ? 0 : 260);
    if (reduceMotion || !pv.notify.animate) return;
    var T = "translateX(-50%) ";
    pv.notifyAnims.push(pv.notify.animate([
      { transform: T + "translateY(18px) scale(0.2)", opacity: 0, filter: "blur(8px)", easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
      { transform: T + "translateY(-4px) scale(1.045)", opacity: 1, filter: "blur(0)", offset: 0.5, easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
      { transform: T + "translateY(1px) scale(0.99)", offset: 0.75, easing: "cubic-bezier(0.4, 0, 0.6, 1)" },
      { transform: T + "translateY(0) scale(1)", opacity: 1, filter: "blur(0)" }
    ], { duration: 560 }));
    // el botón acusa el golpe, como si empujara la burbuja hacia arriba
    pv.notifyAnims.push(pv.cta.animate([
      { transform: "scale(1)" }, { transform: "scale(0.94)", offset: 0.3 }, { transform: "scale(1.02)", offset: 0.65 }, { transform: "scale(1)" }
    ], { duration: 420, easing: "ease-out" }));
    $$(".pview__notify-head > div, .pview__notify-close, .pview__notify-row, .pview__notify-consent", pv.notify).forEach(function (n, k) {
      pv.notifyAnims.push(n.animate([
        { transform: "translateY(10px)", opacity: 0 }, { transform: "none", opacity: 1 }
      ], { duration: 360, delay: 110 + k * 45, easing: ENTER, fill: "backwards" }));
    });
    var bell = $(".pview__bell", pv.notify);
    pv.notifyAnims.push(bell.animate([
      { transform: "scale(0) rotate(0)" }, { transform: "scale(1.15) rotate(0)", offset: 0.22 },
      { transform: "scale(1) rotate(-18deg)", offset: 0.38 }, { transform: "rotate(14deg)", offset: 0.52 },
      { transform: "rotate(-9deg)", offset: 0.66 }, { transform: "rotate(5deg)", offset: 0.8 }, { transform: "scale(1) rotate(0)" }
    ], { duration: 900, delay: 90, easing: "ease-out", fill: "backwards" }));
  }

  function pvNotifySubmit(e) {
    e.preventDefault();
    // sin herramienta de email conectada no se apunta a nadie (ni se finge)
    if (!(D.store && D.store.newsletter && D.store.newsletter.provider)) return;
    var v = pv.notifyEmail.value.trim();
    var err = pv.notifyError;
    if (!EMAIL_RE.test(v)) {
      err.textContent = v ? "Ese email no parece correcto. Revisa que tenga @ y dominio." : "Escribe tu email para que te avisemos.";
      err.dataset.kind = "email";
      err.hidden = false;
      pv.notifyEmail.setAttribute("aria-invalid", "true");
      pv.notifyEmail.focus({ preventScroll: true });
      if (!reduceMotion) $(".pview__notify-row", pv.notify).animate([
        { transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" },
        { transform: "translateX(-4px)" }, { transform: "translateX(4px)" }, { transform: "translateX(0)" }
      ], { duration: 320, easing: "ease-out" });
      return;
    }
    // el consentimiento tiene que ser expreso, igual que en la barra del pie
    if (!pv.notifyConsent.checked) {
      err.textContent = "Marca la casilla para que podamos escribirte.";
      err.dataset.kind = "consent";
      err.hidden = false;
      pv.notifyEmail.removeAttribute("aria-invalid");
      pv.notifyConsent.focus({ preventScroll: true });
      return;
    }
    var p = pv.product, c = p.colorways[pv.colorway];
    err.hidden = true;
    pv.notifyEmail.removeAttribute("aria-invalid");
    pv.notifySend.classList.add("is-sent");
    pv.notifySend.setAttribute("aria-label", "Enviado");
    sfx("send");
    pv.notifyEmail.value = "";
    pv.notifyConsent.checked = false; // cada aviso necesita su propio consentimiento
    // la flecha pasa a check y la burbuja se convierte en la confirmación
    pv.notifyTimer = setTimeout(function () {
      pv.notify.classList.add("is-done");
      pv.notifyDone.textContent = "Apuntado. Te escribimos en cuanto vuelva " + p.name + " · " + c.name + ".";
      if (!reduceMotion) pv.notifyDone.animate([
        { transform: "translateY(8px) scale(0.96)", opacity: 0 }, { transform: "none", opacity: 1 }
      ], { duration: 340, easing: ENTER });
      pv.notifyTimer = setTimeout(function () {
        pvNotify(false);
        pv.cta.focus({ preventScroll: true });
      }, 2400);
    }, reduceMotion ? 0 : 420);
  }

  // Al cerrar, todo ocurre dentro de la vista ampliada (que va dejando ver la
  // página) y solo al final se cierra de verdad: así no hay un corte seco.
  function closeProductViewer() {
    if (!pv.dialog.open || pv.closing) return;
    pv.closing = true;
    sfx("card", { gain: 0.6 });
    pvEndEmerge();
    // la tarjeta de la tienda pasa a la foto en la que se ha quedado la vista
    // y la carta vuelve justo a esa foto
    if (pv.onReturn) { var back = pv.onReturn(pv.i); if (back) pv.origin = back; }
    var center = pv.cards[pv.i];
    var to = pvVisible(pv.origin);
    var img = center && $(".pcard__front img", center);
    if (reduceMotion || !to || !img || !img.src || !center.animate) { pvFinishClose(); return; }
    var from = center.getBoundingClientRect();
    var src = img.currentSrc || img.src;
    var g = pvGhost(src, natural(img), greyOf(pv.origin), to, from);
    pv.dialog.appendChild(g.el);
    center.style.visibility = "hidden";
    pv.dialog.classList.add("is-closing");
    // vídeo de fondo, cabecera y pie se funden aquí (la entrada los dejaba
    // fijados a opacidad 1 y la regla de CSS no podía con ello: el fondo tapaba
    // la página durante todo el cierre y desaparecía de golpe al final)
    pv.closeFades = $$(".pview__bg, .pview__head, .pview__foot", pv.dialog).map(function (n) {
      return n.animate([{ opacity: getComputedStyle(n).opacity }, { opacity: 0 }], { duration: 220, easing: "ease-out", fill: "forwards" });
    });
    var ms = 380, opt = { duration: ms, easing: "cubic-bezier(0.4, 0, 0.1, 1)", fill: "both" };
    var fly = pvFly(g, false, opt);
    if (g.grey) g.colour.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "ease-in-out", fill: "both" });
    // si la carta es otra foto que la del carrusel, se funde con ella al llegar
    var same = pv.origin.src === img.src;
    if (!same) g.el.animate([{ opacity: 1, offset: 0.55 }, { opacity: 0 }], { duration: ms, easing: "ease-in", fill: "both" });
    // las otras cartas se recogen hacia el centro mientras se desvanecen (en
    // sus caras: la opacidad en la carta aplanaría el 3D y se vería en espejo)
    var centerT = center.style.transform + " scale(0.92)";
    pv.cards.forEach(function (card, k) {
      if (k === pv.i) return;
      card.animate([{ transform: card.style.transform }, { transform: centerT }], { duration: 260, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" });
      $$(".pcard__face", card).forEach(function (f) { f.animate([{ opacity: 0 }], { duration: 180, easing: "ease-out", fill: "forwards" }); });
    });
    fly.onfinish = function () { pvFinishClose(); g.el.remove(); };
  }
  function pvFinishClose() {
    document.documentElement.classList.remove("is-locked");
    document.documentElement.style.paddingRight = "";
    if (pv.dialog.open) pv.dialog.close();
    pv.dialog.classList.remove("is-closing", "is-emerging");
    (pv.closeFades || []).forEach(function (a) { a.cancel(); });
    pv.closeFades = null;
    pv.cards.forEach(function (card) { card.style.visibility = ""; card.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); }); });
    pv.closing = false;
    pvNotify(false, true);
    if (pv.opener) pv.opener.focus({ preventScroll: true });
    // el vídeo se suelta después, sin bloquear la animación
    setTimeout(function () {
      pv.video.pause();
      pv.video.removeAttribute("src");
      pv.video.load();
    }, 0);
  }

  function setupProductViewer() {
    if (!pv.dialog) return;
    if (!pv.dialog) return;
    $("[data-pview-close]").addEventListener("click", closeProductViewer);
    pv.dialog.addEventListener("cancel", function (e) {
      e.preventDefault();
      if (pvSheetOpen()) { pvSheet(false); pv.cta.focus({ preventScroll: true }); return; }
      if (pvNotifyOpen()) { pvNotify(false); pv.cta.focus({ preventScroll: true }); return; }
      closeProductViewer();
    });
    pv.notify.addEventListener("submit", pvNotifySubmit);
    $("[data-pview-notify-close]").addEventListener("click", function () { pvNotify(false); pv.cta.focus({ preventScroll: true }); });
    pv.notifyConsent.addEventListener("change", function () { if (pv.notifyConsent.checked && pv.notifyError.dataset.kind === "consent") pv.notifyError.hidden = true; });
    pv.notifyEmail.addEventListener("input", function () { if (pv.notifyError.dataset.kind === "email") { pv.notifyError.hidden = true; pv.notifyEmail.removeAttribute("aria-invalid"); } });
    pv.prev.addEventListener("click", function () { pvGo(-1); });
    window.addEventListener("resize", function () { if (pv.dialog.open) pvLayout(true); });
    pv.next.addEventListener("click", function () { pvGo(1); });
    pv.dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); pvGo(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); pvGo(-1); }
    });
    pv.video.addEventListener("ended", function () { pv.video.currentTime = pv.video._start || 0; pv.video.play(); });
    pv.cta.addEventListener("click", function () {
      var p = pv.product, c = p.colorways[pv.colorway];
      if (stockState(c.stock) === "out") { pvNotify(!pvNotifyOpen()); return; }
      // las tallas se eligen aquí mismo, sin salir de la vista ampliada
      pvSheet(!pvSheetOpen());
    });
    pv.add.addEventListener("click", function () {
      var p = pv.product, c = p.colorways[pv.colorway];
      if (!pv.size) { nudgeSizes(pv.sizes, null); return; }
      if (Bag.add({ id: p.id, color: c.name, size: pv.size }, c.stock[pv.size]).capped) {
        sfx("deny");
        swapText(pv.add, "Ya tienes todas las de la " + pv.size + " en la bolsa");
        clearTimeout(pv.add._capped);
        pv.add._capped = setTimeout(pvPaintAdd, 1800);
        return;
      }
      // la foto de la carta vuela a la bolsa de la vista; el botón confirma y
      // el panel se recoge cuando la prenda ya ha llegado
      flyToBag(pv.add, thumb(c.images[pv.i]), updateBag);
      sfx("register", { land: reduceMotion ? 120 : 700 });
      confirmOn(pv.add, pvPaintAdd);
      toast("<strong>" + p.name + "</strong> · " + c.name + " · " + pv.size + " a tu bolsa.");
      setTimeout(function () {
        if (!pvSheetOpen()) return;
        pvSheet(false);
        pv.cta.focus({ preventScroll: true });
      }, 900);
    });

    // deslizar con dedo o ratón: izquierda = siguiente, derecha = anterior.
    // Las cartas siguen al dedo (se van volteando a medio camino) y al soltar
    // terminan el movimiento desde donde están, sin volver atrás.
    var drag = null;
    pv.stage.addEventListener("pointerdown", function (e) {
      if (drag || e.button > 0 || pv.cards.length < 2) return;
      drag = { id: e.pointerId, x: e.clientX, dx: 0, gap: pvGap(), samples: [{ x: e.clientX, t: performance.now() }] };
      pv.dragged = false;
    });
    pv.stage.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      drag.dx = e.clientX - drag.x;
      // se captura el puntero solo al empezar a arrastrar, para que un toque
      // simple siga llegando a la carta como clic
      if (!pv.dragged && Math.abs(drag.dx) > 6) { pv.dragged = true; pv.stage.setPointerCapture(e.pointerId); }
      if (!pv.dragged) return;
      var now = performance.now();
      drag.samples.push({ x: e.clientX, t: now });
      while (drag.samples.length > 2 && now - drag.samples[0].t > 100) drag.samples.shift();
      var p = -drag.dx / drag.gap;
      if (Math.abs(p) > 1) p = (p < 0 ? -1 : 1) * (1 + (Math.abs(p) - 1) * 0.25); // resistencia pasado un paso
      pvLayout(true, p);
    });
    function endDrag(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      if (!pv.dragged) return;
      var first = d.samples[0], last = d.samples[d.samples.length - 1];
      var v = last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0; // px/ms de los últimos ~100 ms
      var p = -d.dx / d.gap;
      var step = 0;
      if (p > 0.22 || v < -0.4) step = 1;
      else if (p < -0.22 || v > 0.4) step = -1;
      if (e.type === "pointercancel") step = 0;
      if (step) pvGo(step, RELEASE_EASE);
      else pvLayout(false, 0, RELEASE_EASE);
      setTimeout(function () { pv.dragged = false; }, 0);
    }
    pv.stage.addEventListener("pointerup", endDrag);
    pv.stage.addEventListener("pointercancel", endDrag);
  }

  /* ---------- Arranque ---------- */
  setupHeroVideo();
  paintLogos();
  renderShop();
  renderDrops();
  renderVideos();
  renderSocial();
  renderProductPage();
  setupBagButton();
  setupNewsletter();
  setupSizeGuide();
  setupChrome();
  setupAnchors();
  launchNotice();
  setupProductViewer();
  setupReveal($$(".card, .lead").concat($$("main > section > .reveal, .about .reveal, .social .reveal, .shop__head .reveal, .reveal--title")));
})();
