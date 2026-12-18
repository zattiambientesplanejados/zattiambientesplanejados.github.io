/* Monta a galeria, o carrossel de projetos e as avaliações a partir dos arquivos de dados.
   Não precisa mexer aqui: para mudar fotos ou avaliações, edite projetos-dados.js e avaliacoes-dados.js. */
(() => {
  const P = window.ZATTI_PROJETOS || [],
    AMB = window.ZATTI_AMBIENTES || [],
    SUB = window.ZATTI_SUBFILTROS || {},
    G = window.ZATTI_GOOGLE || {},
    AV = window.ZATTI_AVALIACOES || [];
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const nomeAmb = (id) => (AMB.find((a) => a.id === id) || {}).nome || id;
  const nomeTipo = (amb, t) => ((SUB[amb] || []).find((s) => s.id === t) || {}).nome || "";
  const meta = (p) => {
    const tipos = (p.tipos || []).map((t) => nomeTipo(p.ambiente, t)).filter(Boolean);
    return [nomeAmb(p.ambiente), tipos.join(", ")].filter(Boolean).join(" · ");
  };
  const ratio = (p) => (p.formato === "horizontal" ? 4 / 3 : 3 / 4);
  const imgTag = (p, sizes, lazy = true) => {
    const menor = p.menor || p.arquivo,
      w = p.formato === "horizontal" ? 1600 : 1200,
      h = p.formato === "horizontal" ? 1200 : 1600;
    return `<img src="${esc(menor)}" srcset="${esc(menor)} 760w, ${esc(p.arquivo)} 1600w" sizes="${sizes}" width="${w}" height="${h}" alt="${esc(p.titulo)}"${lazy ? ' loading="lazy"' : ""} decoding="async" />`;
  };
  const btnAttrs = (p) =>
    `type="button" data-gallery="${esc(p.arquivo)}" data-caption="${esc(p.titulo)}" data-meta="${esc(meta(p))}" data-details="${esc(p.detalhes || "")}" aria-label="Ampliar imagem: ${esc(p.titulo)}"`;

  /* ---------- página Projetos: grade completa ---------- */
  const grid = document.querySelector("[data-projetos-grid]");
  if (grid) {
    grid.innerHTML = P.map(
      (p) => `<figure class="tile" style="--r: ${ratio(p).toFixed(3)}" data-category="${esc(p.ambiente)}"${(p.tipos || []).length ? ` data-sub="${esc(p.tipos.join(" "))}"` : ""}>
        <button ${btnAttrs(p)}>${imgTag(p, "(max-width:900px) 50vw, 40vw")}</button>
        <figcaption>${esc(p.titulo)}</figcaption>
      </figure>`,
    ).join("");
    const count = document.getElementById("filter-count");
    if (count) count.textContent = P.length + " projetos";
  }

  /* ---------- página inicial: carrossel com filtros ---------- */
  const box = document.querySelector("[data-portfolio]");
  if (box) {
    const reel = box.querySelector("[data-portfolio-reel]"),
      chips = box.querySelector("[data-portfolio-filters]"),
      all = box.querySelector("[data-portfolio-all]");
    const usados = AMB.filter((a) => P.some((p) => p.ambiente === a.id));
    chips.innerHTML =
      `<button type="button" data-pf="all" aria-pressed="true">Todos</button>` +
      usados.map((a) => `<button type="button" data-pf="${esc(a.id)}" aria-pressed="false">${esc(a.nome)}</button>`).join("");
    const render = (cat) => {
      let lista = P.filter((p) => p.destaque && (cat === "all" || p.ambiente === cat));
      if (cat !== "all" && lista.length < 6)
        lista = lista.concat(P.filter((p) => !p.destaque && p.ambiente === cat)).slice(0, 8);
      reel.innerHTML = lista
        .map(
          (p) => `<figure class="frame">
            <button ${btnAttrs(p)}>${imgTag(p, "(max-width:600px) 80vw, 40vw")}</button>
            <figcaption><b>${esc(p.titulo)}</b><span>${esc(nomeAmb(p.ambiente))}</span></figcaption>
          </figure>`,
        )
        .join("");
      reel.scrollTo({ left: 0 });
      reel.dispatchEvent(new Event("scroll"));
      if (all) {
        all.href = cat === "all" ? "/projetos/" : "/projetos/?ambiente=" + encodeURIComponent(cat);
        all.querySelector("span").textContent =
          cat === "all" ? "Ver todos os projetos" : "Ver todos em " + nomeAmb(cat);
      }
    };
    chips.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pf]");
      if (!b) return;
      chips.querySelectorAll("[data-pf]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render(b.dataset.pf);
    });
    render("all");
  }

  /* ---------- avaliações do Google ---------- */
  const rv = document.querySelector("[data-reviews]");
  if (rv) {
    const star = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"/></svg>';
    rv.innerHTML = AV.map((a) => {
      const n = Math.max(1, Math.min(5, Number(a.estrelas) || 5)),
        ini = (a.nome || "?").trim().charAt(0).toUpperCase(),
        foto = a.foto
          ? `<img class="rv-foto" src="${esc(a.foto)}" alt="" width="48" height="48" loading="lazy" />`
          : `<span class="rv-foto rv-ini" aria-hidden="true">${esc(ini)}</span>`;
      return `<figure class="rv-card">
        <div class="rv-top">${foto}<div><b>${esc(a.nome)}</b><span class="rv-g">Avaliação no Google${a.quando ? " · " + esc(a.quando) : ""}</span></div>
          <span class="rv-glogo" aria-hidden="true">G</span></div>
        <div class="rv-stars" role="img" aria-label="${n} de 5 estrelas">${star.repeat(n)}</div>
        <blockquote><p>${esc(a.texto)}</p></blockquote>
        <button type="button" class="rv-more" hidden>Ler mais</button>
        ${a.link ? `<a class="rv-link" href="${esc(a.link)}" target="_blank" rel="noopener noreferrer">Ver esta avaliação no Google <span aria-hidden="true">↗</span></a>` : ""}
      </figure>`;
    }).join("");
    /* "Ler mais" só aparece quando o texto foi cortado */
    const marca = () =>
      rv.querySelectorAll(".rv-card").forEach((c) => {
        const p = c.querySelector("blockquote p"),
          b = c.querySelector(".rv-more");
        if (!c.classList.contains("is-open")) b.hidden = p.scrollHeight <= p.clientHeight + 2;
      });
    rv.addEventListener("click", (e) => {
      const b = e.target.closest(".rv-more");
      if (!b) return;
      const c = b.closest(".rv-card"),
        open = c.classList.toggle("is-open");
      b.textContent = open ? "Mostrar menos" : "Ler mais";
    });
    addEventListener("load", marca);
    addEventListener("resize", marca);
    setTimeout(marca, 50);
    document.querySelectorAll("[data-google-nota]").forEach((el) => (el.textContent = G.nota || "5,0"));
    document.querySelectorAll("[data-google-total]").forEach((el) => (el.textContent = G.total || ""));
    document.querySelectorAll("[data-google-todas]").forEach((el) => G.todas && (el.href = G.todas));
  }
})();
