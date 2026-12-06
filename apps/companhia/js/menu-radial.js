/*
 * WEBC — o menu radial de ações (como o "Action Menu" do VRChat): um anel com as animações convertidas (sentar,
 * deitar, se abaixar, emotes...) para a personagem usar no jogo. Abre com a tecla B ou com o botão do canto.
 *
 *   - no anel, um item por animação (o ícone e o nome que o pacote do VRChat dá, ou um desenho nosso pelo nome);
 *   - com vários pacotes, o primeiro anel mostra os pacotes (pastas) e cada um abre o seu;
 *   - "Mais" passa para a próxima página, "Voltar" volta; o meio do anel fecha (ou volta, dentro de uma pasta);
 *   - "Parar" (Reset) tira a ação; andar também tira (js/vrm.js), como no VRChat;
 *   - teclas: setas giram, Enter escolhe, 1 a 9 escolhem pelo número, Esc fecha.
 *
 * As animações são as de Movimento › Pacotes de movimento (js/movimentos.js): .anim e .unitypackage do VRChat
 * (js/animacao-unity.js), .vrma, .fbx, .bvh. Numa sala, os outros veem a ação (js/sala.js manda a pose).
 *
 * C.menuRadial.abrir({palco: () => Palco3D, aoMudar}) · fechar() · alternar(ctx) · aberto
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const { el } = LNUX;
  const t = (s, v) => C.t(s, v);

  // ── desenhos (SVG próprios, sem emoji; 32×32, cor do texto) ─────────
  const s = (corpo) => `<svg viewBox="0 0 32 32" width="100%" height="100%" aria-hidden="true" focusable="false">${corpo}</svg>`;
  const linha = (d, w = 2.4) => `<path fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
  const cheio = (d) => `<path fill="currentColor" d="${d}"/>`;
  const cabeca = (x, y, r = 3.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor"/>`;
  const ICONES = {
    sentar: s(cabeca(13, 6) + linha("M13 11v9h8l1 8M13 20l-5 1v7") + linha("M13 13l5 4", 2)),
    sentarCruzado: s(cabeca(16, 6) + linha("M16 11v10M9 26c3-4 11-4 14 0M8 22l8 4 8-4") + linha("M16 14l-6 5M16 14l6 5", 2)),
    sentarPernas: s(cabeca(9, 7) + linha("M10 12l2 10h16M11 15l7 3") + linha("M4 26h25", 1.6)),
    deitar: s(cabeca(5.5, 20) + linha("M10 21h16M26 21l3-4M16 21l3-4") + linha("M2 25h28", 1.6)),
    deitarLado: s(cabeca(6, 15) + linha("M10 17c4 1 10 1 16 0M26 17l3 5M18 17l-2 5") + linha("M2 24h28", 1.6) + linha("M9 21v3", 2)),
    dormir: s(cabeca(7, 19) + linha("M11 21h15l3-3") + linha("M2 25h28", 1.6) + linha("M19 5h6l-6 6h6M13 10h3l-3 3h3", 1.8)),
    agachar: s(cabeca(18, 8) + linha("M17 12l-6 5 6 4-2 7M11 17l-3 9M17 13l5 4") + linha("M4 28h24", 1.6)),
    dancar: s(cabeca(16, 5) + linha("M16 9l-1 9-5 9M15 18l6 3 1 7M16 11l-7-3M16 11l6-5") + linha("M24 14l3-1v6", 1.6)),
    acenar: s(cabeca(16, 6) + linha("M16 11v9l-4 8M16 20l4 8M16 13l-5 4M16 13l5-6") + linha("M24 4a5 5 0 0 1 3 3M25 1.5a8 8 0 0 1 4.5 4.5", 1.6)),
    pose: s(cabeca(16, 6) + linha("M16 11v9l-4 8M16 20l4 8M7 13h18")),
    efeito: s(linha("M16 3v6M16 23v6M3 16h6M23 16h6M7 7l4 4M21 21l4 4M25 7l-4 4M11 21l-4 4", 2.2) + `<circle cx="16" cy="16" r="3.4" fill="currentColor"/>`),
    pasta: s(cheio("M3 8a2 2 0 0 1 2-2h7l3 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z")),
    mais: s(linha("M9 11l7 7 7-7M9 17l7 7 7-7", 2.6)),
    voltar: s(linha("M19 7l-9 9 9 9", 3)),
    parar: s(linha("M7 16a9 9 0 1 0 3-6.7M7 6v4.5h4.5", 2.6)),
    fechar: s(linha("M9 9l14 14M23 9 9 23", 3)),
  };
  /** Pelo nome (em inglês ou português), o desenho de uma animação. */
  function iconePeloNome(nome) {
    const n = String(nome).toLowerCase();
    if (/sleep|dorm|nap/.test(n)) return "dormir";
    if (/lay|lie|lying|deit|laydown/.test(n)) return /side|lado|left|right|esq|dir/.test(n) ? "deitarLado" : "deitar";
    if (/cross|cruz/.test(n)) return "sentarCruzado";
    if (/sit|sent/.test(n)) return /forward|out|frente|legs? (out|forward)/.test(n) ? "sentarPernas" : "sentar";
    if (/crouch|squat|jack|agach|abaix|kneel|ajoelh/.test(n)) return "agachar";
    if (/dance|danc|dança/.test(n)) return "dancar";
    if (/wave|acen|hello|hi\b|tchau/.test(n)) return "acenar";
    return "pose";
  }

  let aberto = null; // {raiz, ctx, pilha: [{titulo, itens, pagina}], focado}

  /** Monta o primeiro anel: os pacotes (ou, com um só, as animações dele) e o Parar. */
  async function montarRaiz() {
    const lista = await C.movimentos.lista();
    const grupos = new Map();
    for (const m of lista) { const g = m.pacote || t("Avulsos"); if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push(m); }
    const ordenar = (l) => l.slice().sort((a, b) => ((a.menu ? a.menu.ordem : 1e6) - (b.menu ? b.menu.ordem : 1e6)) || (a.criado - b.criado));
    const itemDe = (m) => ({ tipo: "anim", id: m.id, rotulo: m.nome, imagem: m.menu && m.menu.icone, icone: iconePeloNome(m.arquivo || m.nome), repetir: m.repetir !== false });
    // os efeitos de partículas (js/efeitos-particulas.js): uma pasta própria, cada um liga e desliga
    const efeitos = C.efeitosParticulas ? await C.efeitosParticulas.lista() : [];
    const pastaEfeitos = efeitos.length ? [{ tipo: "pasta", rotulo: t("Efeitos"), icone: "efeito",
      abrir: () => ({ titulo: t("Efeitos"), itens: efeitos.map((ef) => ({ tipo: "efeito", id: ef.id, rotulo: ef.nome, icone: "efeito" })) }) }] : [];
    if (grupos.size <= 1 && !pastaEfeitos.length) return { titulo: [...grupos.keys()][0] || t("Ações"), itens: ordenar(lista).map(itemDe) };
    if (grupos.size <= 1) return { titulo: t("Ações"), itens: [...pastaEfeitos, ...ordenar(lista).map(itemDe)] };
    return {
      titulo: t("Ações"),
      itens: [...pastaEfeitos, ...[...grupos].map(([g, l]) => ({ tipo: "pasta", rotulo: g, icone: "pasta", imagem: ((l.find((m) => m.menu && m.menu.icone) || {}).menu || {}).icone || null,
        abrir: () => ({ titulo: g, itens: ordenar(l).map(itemDe) }) }))],
    };
  }

  const MAX = 10; // itens por página (contando Voltar, Mais e Parar)
  /** Os itens da página atual, com os de navegação. */
  function itensDaPagina() {
    const nivel = aberto.pilha[aberto.pilha.length - 1];
    const fixos = [];
    if (aberto.pilha.length > 1 || nivel.pagina > 0) fixos.push({ tipo: "voltar", rotulo: t("Voltar"), icone: "voltar" });
    if (aberto.pilha.length === 1 && nivel.pagina === 0) fixos.push({ tipo: "parar", rotulo: t("Parar"), icone: "parar" });
    let cabe = MAX - fixos.length;
    const inicio = nivel.paginas ? nivel.paginas[nivel.pagina] : 0;
    let resto = nivel.itens.slice(inicio);
    let mais = false;
    if (resto.length > cabe) { cabe -= 1; mais = true; }
    const visiveis = resto.slice(0, cabe);
    nivel.paginas = nivel.paginas || [0];
    nivel.paginas[nivel.pagina + 1] = inicio + visiveis.length;
    return [...fixos.slice(0, 1), ...visiveis, ...(mais ? [{ tipo: "mais", rotulo: t("Mais"), icone: "mais" }] : []), ...fixos.slice(1)];
  }

  function tocando() {
    const p = aberto && aberto.ctx.palco(), an = p && p.anim;
    return an && an.alvo > 0 && an.info && an.info.tipo === "acao" ? an.info.id : null;
  }

  async function escolher(item) {
    if (!aberto || !item) return;
    const nivel = aberto.pilha[aberto.pilha.length - 1];
    if (item.tipo === "voltar") { if (nivel.pagina > 0) nivel.pagina--; else aberto.pilha.pop(); aberto.focado = 0; desenhar(); return; }
    if (item.tipo === "mais") { nivel.pagina++; aberto.focado = 0; desenhar(); return; }
    if (item.tipo === "pasta") { aberto.pilha.push({ ...item.abrir(), pagina: 0 }); aberto.focado = 0; desenhar(); return; }
    const p = aberto.ctx.palco();
    if (!p || !p.tocarMovimento) { LNUX.aviso("As ações são para personagens VRoid (.vrm).", "alerta"); return; }
    if (item.tipo === "efeito") {
      try { if (p.efeitos) await p.efeitos.alternar(item.id); } catch (e) { LNUX.erro(e); }
      if (aberto && aberto.ctx.aoMudar) aberto.ctx.aoMudar(item);
      if (aberto) desenhar();
      return;
    }
    if (item.tipo === "parar" || tocando() === item.id) { p.pararMovimento(0.35); desenhar(); if (aberto.ctx.aoMudar) aberto.ctx.aoMudar(null); return; }
    try {
      const clip = await C.movimentos.clip(item.id);
      p.tocarMovimento(clip, { repetir: item.repetir, velocidade: 1, transicao: 0.4, info: { tipo: "acao", id: item.id, nome: item.rotulo } });
      if (aberto && aberto.ctx.aoMudar) aberto.ctx.aoMudar(item);
      if (aberto) desenhar();
    } catch (e) { LNUX.erro(e); }
  }

  // ── desenho: o anel em SVG (setores) e os itens em botões por cima ──
  const R_FORA = 190, R_DENTRO = 74, R_MEIO = 60;
  function setor(a0, a1) {
    const p = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
    const grande = a1 - a0 > Math.PI ? 1 : 0;
    return `M${p(R_DENTRO, a0)}L${p(R_FORA, a0)}A${R_FORA} ${R_FORA} 0 ${grande} 1 ${p(R_FORA, a1)}L${p(R_DENTRO, a1)}A${R_DENTRO} ${R_DENTRO} 0 ${grande} 0 ${p(R_DENTRO, a0)}Z`;
  }
  function desenhar() {
    if (!aberto) return;
    const itens = (aberto.itens = itensDaPagina());
    const n = Math.max(1, itens.length), passo = (Math.PI * 2) / n, atual = tocando();
    aberto.focado = Math.min(aberto.focado || 0, n - 1);
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", `${-R_FORA - 6} ${-R_FORA - 6} ${2 * R_FORA + 12} ${2 * R_FORA + 12}`);
    svg.setAttribute("class", "radial-anel");
    svg.setAttribute("aria-hidden", "true");
    const fundo = document.createElementNS(ns, "circle");
    fundo.setAttribute("r", R_FORA + 3); fundo.setAttribute("class", "radial-borda");
    svg.append(fundo);
    const efeitoLigado = (it) => it.tipo === "efeito" && (() => { const p = aberto.ctx.palco(); return !!(p && p.efeitos && p.efeitos.ligado(it.id)); })();
    const caminhos = itens.map((it, i) => {
      const c = document.createElementNS(ns, "path");
      c.setAttribute("d", n === 1 ? `M0 ${-R_FORA}A${R_FORA} ${R_FORA} 0 1 1 0 ${R_FORA}A${R_FORA} ${R_FORA} 0 1 1 0 ${-R_FORA}ZM0 ${-R_DENTRO}A${R_DENTRO} ${R_DENTRO} 0 1 0 0 ${R_DENTRO}A${R_DENTRO} ${R_DENTRO} 0 1 0 0 ${-R_DENTRO}Z` : setor(i * passo - passo / 2, i * passo + passo / 2));
      c.setAttribute("class", "radial-setor" + ((it.id && it.id === atual) || efeitoLigado(it) ? " tocando" : ""));
      c.dataset.i = i;
      svg.append(c);
      return c;
    });
    for (const r of [R_DENTRO, R_MEIO]) { const c = document.createElementNS(ns, "circle"); c.setAttribute("r", r); c.setAttribute("class", r === R_DENTRO ? "radial-aro" : "radial-miolo"); svg.append(c); }
    const marcar = (i) => { aberto.focado = i; caminhos.forEach((c, j) => c.classList.toggle("ativo", j === i)); };
    svg.addEventListener("pointermove", (e) => { const c = e.target.closest && e.target.closest(".radial-setor"); if (c) marcar(+c.dataset.i); });
    svg.addEventListener("click", (e) => { const c = e.target.closest && e.target.closest(".radial-setor"); if (c) escolher(itens[+c.dataset.i]); });
    const raio = (R_FORA + R_DENTRO) / 2;
    const botoes = itens.map((it, i) => {
      const a = i * passo, x = raio * Math.sin(a), y = -raio * Math.cos(a);
      const desenho = it.imagem ? el("img", { class: "radial-imagem", src: it.imagem, alt: "" }) : el("span", { class: "radial-icone", html: ICONES[it.icone] || ICONES.pose });
      const b = el("button", { type: "button", class: "radial-item" + ((it.id && it.id === atual) || efeitoLigado(it) ? " tocando" : "") + (it.tipo !== "anim" ? " navegar" : ""), "data-i": i,
        style: { left: `calc(50% + ${(x / (R_FORA + 6) * 50).toFixed(3)}%)`, top: `calc(50% + ${(y / (R_FORA + 6) * 50).toFixed(3)}%)` },
        title: it.rotulo + (i < 9 ? ` (${i + 1})` : ""), "aria-label": it.rotulo, "aria-pressed": it.tipo === "anim" ? String(it.id === atual) : it.tipo === "efeito" ? String(efeitoLigado(it)) : null,
        onclick: () => escolher(it), onpointerenter: () => marcar(i), onfocus: () => marcar(i) },
      desenho, el("span", { class: "radial-rotulo" }, it.rotulo));
      return b;
    });
    const nivel = aberto.pilha[aberto.pilha.length - 1];
    const meio = el("button", { type: "button", class: "radial-centro", title: aberto.pilha.length > 1 ? t("Voltar") : t("Fechar (B)"), "aria-label": aberto.pilha.length > 1 ? t("Voltar") : t("Fechar o menu de ações"),
      onclick: () => (aberto.pilha.length > 1 ? escolher({ tipo: "voltar" }) : fechar()) },
    el("span", { class: "radial-titulo" }, nivel.titulo), el("span", { class: "radial-centro-icone", html: aberto.pilha.length > 1 ? ICONES.voltar : ICONES.fechar }));
    const vazio = !itens.some((it) => it.tipo === "anim" || it.tipo === "pasta" || it.tipo === "efeito");
    aberto.caixa.replaceChildren(svg, ...botoes, meio);
    aberto.dica.textContent = vazio ? t("Nenhuma animação ainda: importe as do VRChat (.unitypackage ou .anim) em Movimento › Pacotes de movimento.") : t("B ou Esc fecha · 1 a 9 escolhem · andar tira a ação");
    marcar(aberto.focado);
    const foco = botoes[aberto.focado];
    if (foco && aberto.raiz.contains(document.activeElement)) foco.focus({ preventScroll: true });
  }

  function tecla(e) {
    if (!aberto) return;
    if (e.key === "Escape" || (e.code === "KeyB" && !e.repeat && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || ""))) { e.preventDefault(); e.stopPropagation(); fechar(); return; }
    const n = /^(Digit|Numpad)([1-9])$/.exec(e.code);
    if (n) { e.preventDefault(); e.stopPropagation(); escolher(aberto.itens[+n[2] - 1]); return; }
    if (/^Arrow(Right|Down|Left|Up)$/.test(e.key)) {
      e.preventDefault(); e.stopPropagation();
      const k = aberto.itens.length, d = /Right|Down/.test(e.key) ? 1 : -1;
      aberto.focado = ((aberto.focado || 0) + d + k) % k;
      const b = aberto.caixa.querySelector(`.radial-item[data-i="${aberto.focado}"]`);
      if (b) b.focus({ preventScroll: true });
    }
  }

  async function abrir(ctx) {
    if (aberto) return;
    const raiz = el("div", { class: "menu-radial", role: "dialog", "aria-modal": "false", "aria-label": t("Menu de ações") });
    const caixa = el("div", { class: "radial-caixa" }), dica = el("p", { class: "radial-dica" });
    raiz.append(caixa, dica);
    raiz.addEventListener("pointerdown", (e) => { if (e.target === raiz) fechar(); });
    aberto = { raiz, caixa, dica, ctx, pilha: [], focado: 0, itens: [] };
    document.body.append(raiz);
    document.addEventListener("keydown", tecla, true);
    try { aberto.pilha.push({ ...(await montarRaiz()), pagina: 0 }); } catch (e) { fechar(); LNUX.erro(e); return; }
    if (!aberto) return;
    desenhar();
    const b = caixa.querySelector(".radial-item");
    if (b) b.focus({ preventScroll: true });
  }
  function fechar() {
    if (!aberto) return;
    document.removeEventListener("keydown", tecla, true);
    aberto.raiz.remove();
    aberto = null;
  }

  C.menuRadial = {
    abrir, fechar, ICONES, iconePeloNome,
    alternar(ctx) { if (aberto) fechar(); else abrir(ctx); },
    get aberto() { return !!aberto; },
    /** Redesenha (um movimento começou ou parou por outro caminho). */
    atualizar() { if (aberto) desenhar(); },
  };
})();
