/* ZATTI 3.0 — navegação, galeria, avaliações, horário e análise opcional */
(() => {
  "use strict";
  const q = (s, c = document) => c.querySelector(s),
    qa = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  document.documentElement.classList.add("js");

  /* ---------- menu ---------- */
  const menu = q("#menu-toggle"),
    nav = q("#navigation");
  if (menu && nav) {
    const setOpen = (open) => {
      nav.classList.toggle("open", open);
      document.body.classList.toggle("nav-open", open);
      menu.setAttribute("aria-expanded", String(open));
      menu.querySelector(".label").textContent = open ? "Fechar" : "Menu";
    };
    menu.addEventListener("click", () =>
      setOpen(!nav.classList.contains("open")),
    );
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        setOpen(false);
        menu.focus();
      }
    });
    matchMedia("(min-width: 901px)").addEventListener?.("change", (e) => {
      if (e.matches) setOpen(false);
    });
  }

  /* ---------- cabeçalho: escurece ao rolar ---------- */
  const header = q(".site-header");
  if (header) {
    const upd = () => header.classList.toggle("is-scrolled", scrollY > 24);
    upd();
    addEventListener("scroll", upd, { passive: true });
  }

  /* ---------- índice de ambientes: a foto acompanha a linha ativa ---------- */
  qa("[data-index]").forEach((box) => {
    const rows = qa(".index-row", box),
      imgs = qa(".index-media img", box);
    const set = (i) => {
      rows.forEach((r, k) => r.classList.toggle("is-active", k === i));
      imgs.forEach((m, k) => m.classList.toggle("is-active", k === i));
    };
    rows.forEach((r, i) => {
      r.addEventListener("pointerenter", () => set(i));
      r.addEventListener("focus", () => set(i));
    });
    set(0);
  });

  /* ---------- rolo de projetos: rolagem livre; as setas avançam foto a foto, alinhadas ---------- */
  qa("[data-reel][data-loop]").forEach((reel) => {
    const orig = [...reel.children];
    if (orig.length < 2) return;
    const mk = (el) => {
      const c = el.cloneNode(true);
      c.setAttribute("aria-hidden", "true");
      c.querySelectorAll("a, button").forEach((x) => x.setAttribute("tabindex", "-1"));
      return c;
    };
    orig.forEach((el) => reel.append(mk(el)));
    orig.slice().reverse().forEach((el) => reel.prepend(mk(el)));
    const span = () => orig[0].offsetLeft - reel.children[0].offsetLeft;
    const start = () => orig[0].offsetLeft - reel.children[0].offsetLeft;
    requestAnimationFrame(() => (reel.scrollLeft = start()));
    const wrap = () => {
      const w = span(),
        x = reel.scrollLeft;
      if (x < start() - w * 0.5) reel.scrollLeft = x + w;
      else if (x > start() + w * 0.5) reel.scrollLeft = x - w;
    };
    reel.addEventListener("scroll", () => {
      clearTimeout(reel._w);
      reel._w = setTimeout(wrap, 120);
    }, { passive: true });
    /* passa sozinho devagar; para quando a pessoa interage ou sai da tela */
    let auto = null,
      seen = false;
    const tick = () => {
      if (!seen || document.hidden || reel.matches(":hover") || reel.classList.contains("is-dragging")) return;
      q('[data-reel-dir="1"]', reel.parentElement)?.click();
    };
    if (!reduce.matches) {
      new IntersectionObserver((e) => (seen = e[0].isIntersecting), { threshold: 0.4 }).observe(reel);
      auto = setInterval(tick, 5500);
      ["pointerdown", "wheel", "touchstart", "keydown"].forEach((ev) =>
        reel.addEventListener(ev, () => (clearInterval(auto), (auto = null)), { passive: true }),
      );
    }
  });

  qa("[data-reel]").forEach((reel) => {
    const box = reel.parentElement,
      prev = q('[data-reel-dir="-1"]', box),
      next = q('[data-reel-dir="1"]', box),
      frames = [...reel.children];
    const max = () => reel.scrollWidth - reel.clientWidth;
    const pad = () => parseFloat(getComputedStyle(reel).paddingLeft) || 0;
    /* posição de rolagem que alinha cada foto à margem esquerda */
    const stops = () => {
      const base = reel.getBoundingClientRect().left - reel.scrollLeft + pad();
      return [...reel.children].map((f) =>
        Math.min(max(), Math.max(0, f.getBoundingClientRect().left - base)),
      );
    };
    const upd = () => {
      if (!prev) return;
      if (reel.hasAttribute("data-loop")) return (prev.disabled = next.disabled = false);
      prev.disabled = reel.scrollLeft < 4;
      next.disabled = reel.scrollLeft >= max() - 4;
    };
    let pending = null,
      clearT;
    const go = (dir) => {
      const from = pending ?? reel.scrollLeft,
        s = stops();
      let to =
        dir > 0
          ? s.find((x) => x > from + 4)
          : [...s].reverse().find((x) => x < from - 4);
      if (to === undefined) to = dir > 0 ? max() : 0;
      pending = to;
      clearTimeout(clearT);
      clearT = setTimeout(() => (pending = null), 700);
      reel.scrollTo({ left: to, behavior: reduce.matches ? "auto" : "smooth" });
    };
    [prev, next].forEach(
      (b) => b && b.addEventListener("click", () => go(Number(b.dataset.reelDir))),
    );
    reel.addEventListener("scroll", upd, { passive: true });
    reel.addEventListener("scrollend", () => (pending = null));
    addEventListener("resize", upd);
    upd();

    /* arrastar com o mouse, com um leve deslize ao soltar */
    let down = false,
      startX = 0,
      startL = 0,
      moved = false,
      lastX = 0,
      lastT = 0,
      vel = 0,
      raf = 0;
    const glide = () => {
      if (reduce.matches) return;
      let v = vel;
      let t0 = performance.now();
      const step = (t) => {
        const dt = Math.min(t - t0, 32);
        t0 = t;
        reel.scrollLeft -= v * dt;
        v *= Math.pow(0.94, dt / 16);
        if (Math.abs(v) > 0.02 && reel.scrollLeft > 0 && reel.scrollLeft < max())
          raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    reel.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      cancelAnimationFrame(raf);
      pending = null;
      down = true;
      moved = false;
      startX = lastX = e.clientX;
      lastT = performance.now();
      startL = reel.scrollLeft;
      vel = 0;
    });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) {
        moved = true;
        reel.classList.add("is-dragging");
      }
      const now = performance.now(),
        dt = Math.max(now - lastT, 1);
      vel = 0.8 * ((e.clientX - lastX) / dt) + 0.2 * vel;
      lastX = e.clientX;
      lastT = now;
      reel.scrollLeft = startL - dx;
    });
    addEventListener("pointerup", () => {
      if (!down) return;
      down = false;
      reel.classList.remove("is-dragging");
      if (moved && performance.now() - lastT < 80) glide();
    });
    reel.addEventListener("wheel", () => cancelAnimationFrame(raf), { passive: true });
    reel.addEventListener("touchstart", () => cancelAnimationFrame(raf), { passive: true });
    reel.addEventListener(
      "click",
      (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          moved = false;
        }
      },
      true,
    );
    reel.addEventListener("dragstart", (e) => e.preventDefault());
  });

  /* ---------- botões de orçamento: levam à seção de atendimento da própria página, se houver ---------- */
  /* ---------- botões de orçamento: levam ao contato e destacam o botão certo ---------- */
  const quoteTarget = q("[data-quote-target]");
  const callout = () => {
    if (!quoteTarget) return;
    quoteTarget.classList.remove("is-callout");
    void quoteTarget.offsetWidth;
    quoteTarget.classList.add("is-callout");
    clearTimeout(callout.t);
    callout.t = setTimeout(() => quoteTarget.classList.remove("is-callout"), 3400);
  };
  const goToQuote = () => {
    if (!quoteTarget) return false;
    if (nav && nav.classList.contains("open")) menu.click();
    const smooth = !reduce.matches;
    quoteTarget.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "center" });
    if (!smooth) return callout(), true;
    let done = false;
    const fire = () => {
      if (done) return;
      done = true;
      removeEventListener("scrollend", fire);
      callout();
    };
    addEventListener("scrollend", fire, { once: true });
    setTimeout(fire, 1100);
    return true;
  };
  qa("[data-to-contact]").forEach((b) =>
    b.addEventListener("click", (e) => {
      if (!quoteTarget) return;
      e.preventDefault();
      goToQuote();
    }),
  );
  if (location.hash === "#orcamento" && quoteTarget) {
    history.replaceState(null, "", location.pathname + location.search);
    setTimeout(goToQuote, 350);
  }

  /* ---------- filtro do portfólio (ambiente + subfiltro, com link direto) ---------- */
  const filters = qa("[data-filter]"),
    cards = qa("[data-category]"),
    subBoxes = qa("[data-subs-for]"),
    count = q("#filter-count");
  if (filters.length) {
    let cat = "all",
      sub = "";
    const apply = (save) => {
      filters.forEach((x) =>
        x.setAttribute("aria-pressed", String(x.dataset.filter === cat)),
      );
      subBoxes.forEach((box) => {
        const on = box.dataset.subsFor === cat;
        box.hidden = !on;
        qa("[data-sub-filter]", box).forEach((b) =>
          b.setAttribute("aria-pressed", String(on && b.dataset.subFilter === sub)),
        );
      });
      cards.forEach((c) => {
        const okCat = cat === "all" || c.dataset.category === cat;
        const okSub = !sub || (c.dataset.sub || "").split(" ").includes(sub);
        c.hidden = !(okCat && okSub);
      });
      const n = cards.filter((c) => !c.hidden).length;
      if (count) count.textContent = n + (n === 1 ? " projeto" : " projetos");
      if (save) {
        const u = new URL(location.href);
        u.searchParams.delete("ambiente");
        u.searchParams.delete("tipo");
        if (cat !== "all") u.searchParams.set("ambiente", cat);
        if (sub) u.searchParams.set("tipo", sub);
        history.replaceState(null, "", u);
      }
    };
    filters.forEach((b) =>
      b.addEventListener("click", () => {
        cat = b.dataset.filter;
        sub = "";
        apply(true);
      }),
    );
    qa("[data-sub-filter]").forEach((b) =>
      b.addEventListener("click", () => {
        sub = b.dataset.subFilter;
        apply(true);
      }),
    );
    const p = new URLSearchParams(location.search),
      want = p.get("ambiente");
    if (want && filters.some((b) => b.dataset.filter === want)) {
      cat = want;
      const t = p.get("tipo");
      if (t && q(`[data-subs-for="${cat}"] [data-sub-filter="${t}"]`)) sub = t;
      apply(false);
    }
  }

  /* ---------- galeria ampliada ---------- */
  const dlg = q("#gallery-dialog");
  if (dlg) {
    const img = q("img", dlg),
      title = q("#gallery-title", dlg);
    let trigger,
      list = [],
      i = 0;
    const show = (k) => {
      const b = list[k];
      if (!b) return;
      i = k;
      img.src = b.dataset.gallery;
      img.alt = b.dataset.caption;
      title.textContent = b.dataset.caption;
      const metaEl = q("#gallery-meta", dlg),
        detEl = q("#gallery-details", dlg);
      if (metaEl) metaEl.textContent = b.dataset.meta || "";
      if (detEl) {
        detEl.textContent = b.dataset.details || "";
        detEl.hidden = !b.dataset.details;
      }
      const cta = q("[data-photo-cta]", dlg);
      if (cta)
        cta.href =
          "https://wa.me/5541996452421?text=" +
          encodeURIComponent(
            "Olá! Vi no site da Zatti a foto “" +
              b.dataset.caption +
              "” e gostaria de um projeto parecido.",
          );
      qa(".lightbox-nav button", dlg).forEach(
        (x) => (x.hidden = list.length < 2),
      );
    };
    document.addEventListener("click", (e) => {
      const b = e.target.closest("[data-gallery]");
      if (!b || b.closest(".is-dragging")) return;
      trigger = b;
      const scope = b.closest("[data-reel], .sheet") || document;
      list = qa("[data-gallery]", scope).filter((x) => !x.closest("[hidden]"));
      show(list.indexOf(b));
      dlg.showModal();
    });
    q("[data-close]", dlg).addEventListener("click", () => dlg.close());
    qa("[data-step]", dlg).forEach((b) =>
      b.addEventListener("click", () =>
        show((i + Number(b.dataset.step) + list.length) % list.length),
      ),
    );
    dlg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") show((i + 1) % list.length);
      if (e.key === "ArrowLeft") show((i - 1 + list.length) % list.length);
    });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
    let sx = 0,
      sy = 0;
    img.addEventListener(
      "touchstart",
      (e) => {
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      },
      { passive: true },
    );
    img.addEventListener(
      "touchend",
      (e) => {
        const dx = e.changedTouches[0].clientX - sx,
          dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && list.length > 1)
          show((i + (dx < 0 ? 1 : -1) + list.length) % list.length);
      },
      { passive: true },
    );
    dlg.addEventListener("close", () => {
      img.removeAttribute("src");
      trigger?.focus();
    });
  }

  /* ---------- avaliações ---------- */
  const track = q("#review-track"),
    controls = q(".review-controls");
  if (track && controls) {
    const prev = q('[data-review-dir="-1"]', controls),
      next = q('[data-review-dir="1"]', controls),
      status = q(".review-status", controls),
      items = [...track.children];
    controls.hidden = false;
    const step = () =>
      items.length > 1
        ? items[1].offsetLeft - items[0].offsetLeft
        : track.clientWidth;
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      prev.disabled = track.scrollLeft < 3;
      next.disabled = track.scrollLeft >= max - 3;
      const n = Math.min(
        items.length,
        Math.round(track.scrollLeft / Math.max(step(), 1)) + 1,
      );
      status.textContent = `Avaliação ${n} de ${items.length}`;
      track.style.height = items[n - 1].offsetHeight + "px";
    };
    [prev, next].forEach((b) =>
      b.addEventListener("click", () =>
        track.scrollBy({
          left: Number(b.dataset.reviewDir) * step(),
          behavior: reduce.matches ? "auto" : "smooth",
        }),
      ),
    );
    track.addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    update();
  }

  /* ---------- animações ao rolar: os blocos sobem quando chegam na tela ---------- */
  const revealEls = qa("[data-reveal]");
  if (revealEls.length) {
    if (reduce.matches || !("IntersectionObserver" in window))
      revealEls.forEach((el) => el.classList.add("is-in"));
    else {
      const io = new IntersectionObserver(
        (ents) =>
          ents.forEach((en) => {
            if (en.isIntersecting) {
              en.target.classList.add("is-in");
              io.unobserve(en.target);
            }
          }),
        { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
      );
      revealEls.forEach((el) => io.observe(el));
    }
  }

  /* ---------- processo: a linha avança conforme a rolagem ---------- */
  const flow = q("[data-flow]");
  if (flow) {
    const steps = qa("[data-flow] > li");
    const tick = () => {
      const r = flow.getBoundingClientRect(),
        vh = innerHeight,
        p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / (r.height || 1)));
      flow.style.setProperty("--p", p.toFixed(3));
      steps.forEach((li) =>
        li.classList.toggle("is-on", li.getBoundingClientRect().top < vh * 0.75),
      );
    };
    addEventListener("scroll", tick, { passive: true });
    addEventListener("resize", tick);
    tick();
  }

  /* ---------- render 3D × obra pronta (arrastar) ---------- */
  qa("[data-compare]").forEach((cmp) => {
    const imgs = qa("img", cmp),
      range = q("input[type=range]", cmp);
    const set = (v) => cmp.style.setProperty("--x", v + "%");
    const off = () => cmp.classList.add("no-render");
    if (imgs.length < 2 || imgs.some((im) => !im.getAttribute("src"))) return off();
    imgs.forEach((im) => {
      im.addEventListener("error", off);
      if (im.complete && !im.naturalWidth) off();
    });
    range.addEventListener("input", () => set(range.value));
    set(range.value);
  });

  /* ---------- barra de ações no celular: aparece depois da abertura ---------- */
  const mbar = q(".mbar");
  if (mbar) {
    const heroEl = q(".hero");
    const limit = () =>
      heroEl ? heroEl.offsetTop + heroEl.offsetHeight - innerHeight * 0.35 : 240;
    const upd = () => {
      mbar.hidden = false;
      mbar.classList.toggle("is-on", scrollY > limit());
    };
    addEventListener("scroll", upd, { passive: true });
    addEventListener("resize", upd);
    upd();
  }

  /* ---------- análise opcional (somente após consentimento) ---------- */
  const config = window.ZATTI_ANALYTICS || {},
    ga = /^G-[A-Z0-9]+$/.test(config.ga4 || "") ? config.ga4 : "",
    gtm = /^GTM-[A-Z0-9]+$/.test(config.gtm || "") ? config.gtm : "",
    clarity = /^[a-z0-9]{5,20}$/i.test(config.clarity || "")
      ? config.clarity
      : "";
  const enabled = !!(ga || gtm || clarity);
  let started = false,
    consent = "";
  try {
    consent = localStorage.getItem("zatti-analytics") || "";
  } catch {}
  const panel = q("#consent"),
    pref = q("#privacy-settings");
  function script(src) {
    const s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.append(s);
  }
  function start() {
    if (!enabled || started || consent !== "yes") return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    if (gtm) {
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      script("https://www.googletagmanager.com/gtm.js?id=" + gtm);
    } else if (ga) {
      gtag("js", new Date());
      gtag("config", ga);
      script("https://www.googletagmanager.com/gtag/js?id=" + ga);
    }
    if (clarity) {
      window.clarity =
        window.clarity ||
        function () {
          (window.clarity.q = window.clarity.q || []).push(arguments);
        };
      script("https://www.clarity.ms/tag/" + clarity);
    }
  }
  function save(v) {
    const was = consent;
    consent = v;
    try {
      localStorage.setItem("zatti-analytics", v);
    } catch {}
    if (panel) panel.hidden = true;
    if (v === "yes") start();
    else if (was === "yes") {
      location.reload();
    }
  }
  if (enabled) {
    if (pref) pref.hidden = false;
    if (panel && !consent) panel.hidden = false;
    start();
    q("#consent-yes")?.addEventListener("click", () => save("yes"));
    q("#consent-no")?.addEventListener("click", () => save("no"));
    pref?.addEventListener("click", () => {
      panel.hidden = false;
      panel.querySelector("button")?.focus();
    });
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-event]");
    if (!a || !started || consent !== "yes") return;
    const name = a.dataset.event,
      params = {
        event_category: "contact",
        page_path: location.pathname,
        cta_location: a.dataset.location || "site",
      };
    if (gtm) window.dataLayer.push({ event: name, ...params });
    else if (ga) gtag("event", name, params);
  });
})();

/* horário: destaca o dia de hoje e indica se está aberto (sempre no horário de Curitiba) */
(() => {
  const lists = document.querySelectorAll("[data-hours]");
  if (!lists.length) return;
  const H = { 0: null, 1: [9, 19], 2: [9, 19], 3: [9, 19], 4: [9, 19], 5: [9, 19], 6: [9, 12] };
  const days = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  let d, m;
  try {
    const p = {};
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Sao_Paulo",
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .forEach((x) => (p[x.type] = x.value));
    d = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
    m = (Number(p.hour) % 24) * 60 + Number(p.minute);
    if (d < 0 || isNaN(m)) return;
  } catch {
    return;
  }
  const today = H[d];
  const open = !!today && m >= today[0] * 60 && m < today[1] * 60;
  let text = "";
  if (open) text = "Aberto agora · até " + today[1] + "h";
  else
    for (let k = 0; k < 8; k++) {
      const day = (d + k) % 7,
        s = H[day];
      if (!s || (k === 0 && m >= s[0] * 60)) continue;
      text =
        "Fechado agora · abre " +
        (k === 0 ? "hoje" : k === 1 ? "amanhã" : days[day]) +
        " às " +
        s[0] +
        "h";
      break;
    }
  lists.forEach((dl) => {
    [...dl.children].forEach((row) => {
      const r = (row.dataset.days || "").split("-").map(Number);
      row.classList.toggle("is-today", r.length > 1 ? d >= r[0] && d <= r[1] : d === r[0]);
    });
    const st = dl.parentElement.querySelector("[data-open-status]");
    if (st && text) {
      st.textContent = text;
      st.classList.toggle("is-open", open);
      st.hidden = false;
    }
  });
})();
