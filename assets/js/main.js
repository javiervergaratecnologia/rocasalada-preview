/* Roca Salada — interacción del sitio (sin dependencias) */
(function () {
  "use strict";

  var d = document;
  var html = d.documentElement;
  var body = d.body;
  var lang = body.getAttribute("data-lang") || "es";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var preview = body.getAttribute("data-preview") === "1"; // vista previa sin backend (GitHub Pages)
  var T = {};
  try { T = JSON.parse(d.getElementById("i18n").textContent); } catch (e) { /* página sin textos JS */ }

  function $(sel, ctx) { return (ctx || d).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || d).querySelectorAll(sel)); }
  function store(key, val) { try { localStorage.setItem(key, val); } catch (e) { /* ignorar */ } }

  /* ---------- Idioma: recordar elección para la redirección de la raíz ---------- */
  $$("[data-setlang]").forEach(function (a) {
    a.addEventListener("click", function () {
      var l = a.getAttribute("data-setlang");
      var secure = location.protocol === "https:" ? "; Secure" : "";
      d.cookie = "rs_lang=" + l + "; Path=/; Max-Age=31536000; SameSite=Lax" + secure;
    });
  });

  /* ---------- Verificación de edad ---------- */
  var gate = $("#agegate");
  if (gate) {
    if (html.getAttribute("data-age") !== "ok") {
      var yes = $("[data-age='yes']", gate);
      setTimeout(function () { if (yes) yes.focus(); }, 50);
    }
    gate.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-age]");
      if (!btn) return;
      if (btn.getAttribute("data-age") === "yes") {
        store("rs_age_ok", "1");
        html.setAttribute("data-age", "ok");
      } else {
        $(".agegate__denied", gate).hidden = false;
        $(".agegate__actions", gate).hidden = true;
      }
    });
  }

  /* ---------- Header y menú ---------- */
  var header = $("#header");
  var hero = $(".hero");
  var nav = $("#nav");
  var menuBtn = $(".menu-btn");
  var menuLabel = $(".menu-btn__label");

  function setMenu(open) {
    if (!nav || !menuBtn) return;
    nav.classList.toggle("is-open", open);
    body.classList.toggle("nav-open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (menuLabel) menuLabel.textContent = open ? (T.menu_close || "×") : (T.menu_open || "Menu");
  }
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
    });
    $$(".nav__list a", nav).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    window.matchMedia("(min-width: 900px)").addEventListener("change", function () { setMenu(false); });
  }

  var mbar = $("#mbar");
  var heroVisible = true;
  var formVisible = false;
  function updateBars() {
    if (header) header.classList.toggle("is-solid", !heroVisible);
    if (mbar) {
      var show = !heroVisible && !formVisible;
      mbar.classList.toggle("is-visible", show);
      mbar.setAttribute("aria-hidden", show ? "false" : "true");
      $$("a", mbar).forEach(function (a) { a.tabIndex = show ? 0 : -1; });
    }
  }

  if ("IntersectionObserver" in window) {
    if (hero) {
      new IntersectionObserver(function (entries) {
        heroVisible = entries[0].isIntersecting;
        updateBars();
      }, { rootMargin: "-" + ((header ? header.offsetHeight : 64) + 8) + "px 0px 0px 0px" }).observe(hero);
    }
    var forms = $$("#comprar, #contacto, .footer");
    var visibleForms = new Set();
    var fo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) visibleForms.add(en.target); else visibleForms.delete(en.target);
      });
      formVisible = visibleForms.size > 0;
      updateBars();
    }, { threshold: 0.05 });
    forms.forEach(function (f) { fo.observe(f); });

    /* Aparición suave */
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); ro.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    $$(".reveal").forEach(function (el) { ro.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
    heroVisible = false;
    updateBars();
  }

  /* ---------- Video del hero (solo si no hay ahorro de datos ni movimiento reducido) ---------- */
  var media = $(".hero__media");
  var conn = navigator.connection || {};
  if (media && !reduceMotion && !conn.saveData && media.getAttribute("data-video-mobile")) {
    var wide = window.matchMedia("(min-width: 900px)").matches;
    var src = media.getAttribute(wide ? "data-video-desktop" : "data-video-mobile");
    var v = d.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.autoplay = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("aria-hidden", "true");
    v.preload = "auto";
    v.addEventListener("canplay", function () {
      var p = v.play();
      if (p && p.then) p.then(function () { v.classList.add("is-ready"); }).catch(function () { v.remove(); });
      else v.classList.add("is-ready");
    }, { once: true });
    v.addEventListener("error", function () { v.remove(); }, { once: true });
    v.src = src;
    media.appendChild(v);
  }

  /* ---------- Cantidad y total ---------- */
  var price = Number(body.getAttribute("data-price")) || Number(T.price) || 0;
  var fmt;
  try { fmt = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }); }
  catch (e) { fmt = { format: function (n) { return "$" + n; } }; }

  var qty = $("#b-qty");
  var totalEl = $("[data-total]");
  function clampQty() {
    var n = parseInt(qty.value, 10);
    if (isNaN(n) || n < 1) n = 1;
    if (n > 120) n = 120;
    return n;
  }
  function updateTotal() {
    if (!qty || !totalEl) return;
    totalEl.textContent = fmt.format(clampQty() * price) + " CLP";
  }
  if (qty) {
    $$("[data-qty]").forEach(function (b) {
      b.addEventListener("click", function () {
        qty.value = Math.min(120, Math.max(1, clampQty() + Number(b.getAttribute("data-qty"))));
        updateTotal();
      });
    });
    qty.addEventListener("input", updateTotal);
    qty.addEventListener("blur", function () { qty.value = clampQty(); updateTotal(); });
    updateTotal();
  }

  /* ---------- Turnstile (antispam de Cloudflare) ---------- */
  var widgets = new Map();
  function renderTurnstile(tries) {
    if (!window.turnstile) {
      if (tries < 60) setTimeout(function () { renderTurnstile(tries + 1); }, 250);
      return;
    }
    $$(".turnstile").forEach(function (el) {
      if (widgets.has(el) || !el.getAttribute("data-sitekey")) return;
      var id = window.turnstile.render(el, {
        sitekey: el.getAttribute("data-sitekey"),
        language: lang,
        theme: "light",
        size: "flexible"
      });
      widgets.set(el, id);
    });
  }
  if ($(".turnstile") && !preview) renderTurnstile(0);

  /* ---------- Envío de formularios ---------- */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validate(form) {
    var ok = true;
    $$("[required]", form).forEach(function (input) {
      var wrap = input.closest(".field") || input.closest(".check");
      var valid;
      if (input.type === "checkbox") valid = input.checked;
      else if (input.type === "email") valid = EMAIL_RE.test(input.value.trim());
      else valid = input.value.trim() !== "";
      if (wrap) wrap.classList.toggle("is-invalid", !valid);
      input.setAttribute("aria-invalid", valid ? "false" : "true");
      if (!valid && ok) { input.focus(); ok = false; }
    });
    return ok;
  }

  function setStatus(form, type, msg, withEmail) {
    var el = $(".form__status", form);
    el.className = "form__status" + (type ? " is-" + type : "");
    el.textContent = msg || "";
    if (withEmail && T.email) {
      el.appendChild(d.createTextNode(" "));
      var a = d.createElement("a");
      a.href = "mailto:" + T.email;
      a.textContent = T.email;
      el.appendChild(a);
      el.appendChild(d.createTextNode("."));
    }
  }

  $$("form[data-kind]").forEach(function (form) {
    form.addEventListener("input", function (e) {
      var wrap = e.target.closest(".is-invalid");
      if (wrap) wrap.classList.remove("is-invalid");
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validate(form)) { setStatus(form, "error", T.invalid); return; }
      if (preview) { setStatus(form, "ok", T.preview); return; }

      var tsEl = $(".turnstile", form);
      var token = "";
      if (window.turnstile && widgets.has(tsEl)) {
        token = window.turnstile.getResponse(widgets.get(tsEl)) || "";
        if (!token) { setStatus(form, "error", T.captcha); return; }
      }

      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = typeof v === "string" ? v.trim() : v; });
      data.token = token;
      delete data["cf-turnstile-response"];

      var btn = $("button[type='submit']", form);
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = T.sending || "…";
      setStatus(form, "", "");

      fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok && j.ok, body: j }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.body && res.body.error || "send_failed");
          form.classList.add("is-sent");
          setStatus(form, "ok", form.getAttribute("data-kind") === "purchase" ? T.success_purchase : T.success_contact);
          form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        })
        .catch(function () {
          setStatus(form, "error", T.error, true);
          if (window.turnstile && widgets.has(tsEl)) window.turnstile.reset(widgets.get(tsEl));
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = label;
        });
    });
  });
})();
