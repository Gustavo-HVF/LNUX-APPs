/*
 * WEBC (web chat) — o site: o cabeçalho (o logo, a paleta de temas, o idioma e você), o início com os três cartões
 * (LOJA, SALA, PERFIL), as páginas (a loja e as salas, de js/loja.js e js/salas.js, e o perfil, daqui), as transições
 * entre elas e a tela de carregamento ao entrar numa sala. Dentro de uma sala, o site some e fica o jogo; o logo do
 * WEBC no alto traz o site de volta (a sala continua, e uma faixa avisa "você está na sala").
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const { el } = LNUX;
  const t = (s, v) => C.t(s, v);
  const reduzir = () => "reduzir" in document.documentElement.dataset || !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); // Opções › Acessibilidade também
  const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const svg = (html) => { const s = el("span", { class: "webc-svg", "aria-hidden": "true" }); s.innerHTML = html; return s; };

  /** O logo: o balão de fala com "WEBC" (preto, com a borda em relevo). */
  C.logoWebc = function (altura = 44) {
    const s = el("span", { class: "webc-logo-svg", "aria-hidden": "true" });
    s.innerHTML = `<svg viewBox="0 0 132 104" height="${altura}" width="${Math.round(altura * 132 / 104)}">` +
      '<path d="M16 8h94a16 16 0 0 1 16 16v42a16 16 0 0 1-16 16H96l12 18-31-18H16A16 16 0 0 1 0 66V24A16 16 0 0 1 16 8Z" fill="#c9c9c9"/>' +
      '<path d="M22 3h94a14 14 0 0 1 14 14v42a14 14 0 0 1-14 14h-14l10 17-28-17H22A14 14 0 0 1 8 59V17A14 14 0 0 1 22 3Z" fill="#000" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<text x="69" y="50" text-anchor="middle" font-family="Lato, \'Segoe UI\', Roboto, Arial, sans-serif" font-weight="700" font-size="32" letter-spacing="-.5" fill="#fff">WEBC</text></svg>';
    return s;
  };
  const ICONES = {
    loja: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M12 22h40l-3 32H15z"/><path d="M23 22v-4a9 9 0 0 1 18 0v4"/><path d="M24 33c2 4 14 4 16 0"/></svg>',
    sala: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M10 54h44"/><path d="M16 54V14h22v40"/><circle cx="32" cy="35" r="1.8" fill="currentColor"/><path d="M38 20l10 4v30"/></svg>',
    perfil: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><circle cx="32" cy="24" r="10"/><path d="M14 54c2-11 9-16 18-16s16 5 18 16"/></svg>',
    globo: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9S14.6 18.4 12 21c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3Z"/></svg>',
    busca: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg>',
    filtro: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M3 4h18l-7 8.5V20l-4 2v-9.5Z"/></svg>',
    coracao: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.4 3 4.5 6.7 4.5c2.2 0 3.6 1.2 5.3 3.2 1.7-2 3.1-3.2 5.3-3.2 3.7 0 5.8 3.9 4.3 7.2C19.5 16.4 12 21 12 21Z"/></svg>',
    baixar: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>',
    salvar: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4Z"/></svg>',
    voltar: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    conversao: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M12 22h34l-9-9"/><path d="M52 42H18l9 9"/></svg>',
    editor: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><circle cx="26" cy="15" r="7"/><path d="M14 54V36a12 12 0 0 1 24 0v4"/><path d="M44 30l10 10-14 14H30V44Z"/></svg>',
    criar: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M38 10l16 16-26 26H12V36Z"/><path d="M32 16l16 16"/><path d="M14 50l8-8"/></svg>',
    chatbot: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M14 16h36a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H30l-10 8v-8h-6a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6Z"/><circle cx="24" cy="31" r="2.2" fill="currentColor"/><circle cx="32" cy="31" r="2.2" fill="currentColor"/><circle cx="40" cy="31" r="2.2" fill="currentColor"/><path d="M32 16V9m-3 0h6"/></svg>',
    novidades: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M32 8l6 14 15 1-11.5 10 3.5 15L32 40l-13 8 3.5-15L11 23l15-1Z"/></svg>',
    widgets: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><rect x="10" y="10" width="19" height="19" rx="5"/><rect x="35" y="10" width="19" height="19" rx="5"/><rect x="10" y="35" width="19" height="19" rx="5"/><path stroke-linecap="round" d="M44.5 37v15M37 44.5h15"/></svg>',
    mais: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    fechar: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    foto: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4Z"/><circle cx="12" cy="13" r="3.6"/></svg>',
  };
  // os desenhos das bolinhas pretas no alto da loja e da sala (brancos, em 24 × 24)
  const b24 = (corpo) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${corpo}</svg>`;
  Object.assign(ICONES, {
    "b-busca": b24('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'),
    "b-filtro": b24('<path d="M3.5 5h17l-6.5 7.8V19l-4 2v-8.2Z" fill="currentColor"/>'),
    "b-personagem": b24('<circle cx="12" cy="7.5" r="3.8"/><path d="M5 21c.6-4.8 3.3-7.4 7-7.4s6.4 2.6 7 7.4"/>'),
    "b-mundo": b24('<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6Z"/><path d="M9 4v14M15 6v14"/>'),
    "b-animacao": b24('<circle cx="14" cy="4.5" r="2.2"/><path d="m7 10 4-2.5 3 1.5 1.5 3.5 3 1"/><path d="m11 7.5-1.5 6 3.5 3V21"/><path d="m9.5 13.5-3 2.5-3 .5"/>'),
    "b-publicar": b24('<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4"/>'),
    "b-sketchfab": b24('<path d="M12 2.8 20 7.4v9.2L12 21.2 4 16.6V7.4Z"/><path d="M4 7.4 12 12l8-4.6M12 12v9.2"/>'),
    "b-criar": b24('<path d="M12 5v14M5 12h14" stroke-width="2.8"/>'),
    "b-link": b24('<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1.2 1.2"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1.2-1.2"/>'),
    "b-pessoas": b24('<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c.5-4 3-6.3 6.5-6.3s6 2.3 6.5 6.3"/><path d="M16 4.8a3.4 3.4 0 0 1 0 6.4M18.5 14.2c1.8.9 2.8 2.9 3 5.8"/>'),
    "b-cadeado": b24('<rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
    "b-item": b24('<rect x="8.5" y="9" width="7" height="12.5" rx="1.6"/><path d="M8 9h8l1.5-5.5h-11Z" fill="currentColor"/><path d="M12 13v4"/>'),
    "b-criar-item": b24('<path d="M14.5 4.5 19.5 9.5 9 20H4v-5Z"/><path d="m12.5 6.5 5 5"/>'),
    "b-novo": b24('<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4M12 11v6M9 14h6"/>'),
    "b-salvar": b24('<path d="M5 4h11l3 3v13H5Z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'),
    "b-testar": b24('<path d="M8 5v14l11-7Z" fill="currentColor"/>'),
    "b-meus": b24('<path d="M4 7h16v13H4Z"/><path d="M8 7V4h8v3M4 12h16"/>'),
    "b-exportar": b24('<path d="M12 4v11m-4-4 4 4 4-4"/><path d="M4 17v3h16v-3"/>'),
    "b-importar": b24('<path d="M12 15V4m-4 4 4-4 4 4"/><path d="M4 17v3h16v-3"/>'),
    "b-sala": b24('<path d="M4 21V5.5L13 3v18"/><path d="M13 5h4.5a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19"/><circle cx="10" cy="12.5" r=".9" fill="currentColor"/>'),
  });
  C.iconeWebc = (nome) => svg(ICONES[nome] || "");

  /**
   * Uma bolinha preta do alto da loja e da sala: o desenho e, ao passar o mouse (ou com o foco do teclado), ela se
   * estica e mostra o nome. Com painel (um elemento), ela abre e fecha esse painel (aria-expanded).
   * opcoes: {id, icone (nome em C.iconeWebc), rotulo, acao, classe, painel, hidden}.
   */
  C.bolhaWebc = function ({ id, icone, rotulo, acao, classe = "", painel = null, hidden = false } = {}) {
    const texto = el("span", { class: "webc-bolha-texto" }, rotulo);
    const b = el("button", { type: "button", class: "webc-bolha " + classe, id, title: rotulo, "aria-label": rotulo, hidden,
      "aria-expanded": painel ? "false" : undefined,
      onclick: () => {
        if (painel) {
          const abrir = painel.hidden;
          // só um painel aberto por vez
          for (const outro of (b.parentElement ? b.parentElement.querySelectorAll(".webc-bolha[aria-expanded=\"true\"]") : [])) if (outro !== b) outro.fecharPainel();
          painel.hidden = !abrir;
          b.setAttribute("aria-expanded", String(abrir));
        }
        if (acao) acao();
      } }, el("span", { class: "webc-bolha-icone" }, C.iconeWebc(icone)), texto);
    b.fecharPainel = () => { if (painel) { painel.hidden = true; b.setAttribute("aria-expanded", "false"); } };
    b.trocar = (novoIcone, novoRotulo) => {
      b.querySelector(".webc-bolha-icone").replaceChildren(C.iconeWebc(novoIcone));
      texto.textContent = novoRotulo; b.title = novoRotulo; b.setAttribute("aria-label", novoRotulo);
    };
    return b;
  };
  /** A bolinha de pesquisar: a lupa que se estica com a caixa de texto (ao passar o mouse, ao clicar ou com algo escrito). */
  C.bolhaBusca = function (campo, rotulo = "Pesquisar") {
    campo.classList.add("webc-bolha-campo");
    if (!campo.placeholder || campo.placeholder === "pesquisa") campo.placeholder = rotulo.toLowerCase();
    const caixa = el("label", { class: "webc-bolha webc-bolha-busca", title: rotulo }, el("span", { class: "webc-bolha-icone" }, C.iconeWebc("b-busca")), campo);
    const marcar = () => caixa.classList.toggle("com-texto", !!campo.value);
    campo.addEventListener("input", marcar);
    marcar();
    return caixa;
  };

  const estado = { raiz: null, conteudo: null, pagina: "", opcoes: {}, atual: null, ctx: null, trocando: null };

  // ── o cabeçalho ──────────────────────────────────────────────────────

  function cabecalho() {
    const tema = el("button", { type: "button", class: "webc-icone", id: "webc-tema", title: "Tema", "aria-label": "Tema", onclick: (e) => C.escolherTema(e.currentTarget) }, C.iconePaleta(24));
    const idioma = el("button", { type: "button", class: "webc-icone webc-idioma", id: "webc-idioma", "aria-label": "Idioma", title: "Idioma", onclick: (e) => menuIdioma(e.currentTarget) },
      C.iconeWebc("globo"), el("span", { class: "webc-idioma-curto" }));
    const eu = el("button", { type: "button", class: "webc-eu", id: "webc-eu", "aria-haspopup": "true", onclick: (e) => menuEu(e.currentTarget) });
    const buscar = el("button", { type: "button", class: "webc-icone", id: "webc-buscar", title: "Pesquisar por alguém", "aria-label": "Pesquisar por alguém", "aria-haspopup": "dialog",
      onclick: (e) => buscaDePessoas(e.currentTarget) }, C.iconeWebc("busca"));
    return el("header", { class: "webc-topo" },
      el("button", { type: "button", class: "webc-logo", "aria-label": "WEBC — início", title: "Início", onclick: () => ir("inicio") }, C.logoWebc(46)),
      el("nav", { class: "webc-nav", "aria-label": "Páginas" }, ...["loja", "sala", "criar", "perfil"].map((p) => el("button", { type: "button", "data-ir": p, onclick: () => ir(p) }, { loja: "Loja", sala: "Sala", criar: "Criar", perfil: "Perfil" }[p])),
        // a IA em destaque: a estrela e uma bolinha (verde: ligada)
        el("button", { type: "button", class: "webc-nav-ia", "data-ir": "ia", title: "IA", onclick: () => ir("ia") }, C.iconeIA ? C.iconeIA(18) : null, "IA", el("span", { class: "webc-ia-ponto", "aria-hidden": "true" })),
        el("span", { class: "webc-nav-marca", "aria-hidden": "true" })),
      el("div", { class: "webc-acoes" }, buscar, tema, el("span", { class: "webc-separador", "aria-hidden": "true" }), idioma, eu));
  }
  function desenharEu() {
    if (!estado.raiz) return;
    const b = estado.raiz.querySelector("#webc-eu"), conta = C.contas && C.contas.eu;
    const nome = conta ? conta.nome : (estado.ctx && estado.ctx.salas.nome()) || t("Visitante");
    b.replaceChildren(el("span", { class: "webc-eu-nome", translate: "no" }, nome), conta ? C.fotoDaConta(conta, 46) : el("span", { class: "foto-conta webc-sem-foto", style: { width: "46px", height: "46px" } }, C.iconeWebc("perfil")));
    b.setAttribute("aria-label", t("Você: {nome}", { nome }));
    const curto = estado.raiz.querySelector(".webc-idioma-curto");
    if (curto) curto.textContent = C.IDIOMAS[C.idioma].curto;
    for (const n of estado.raiz.querySelectorAll(".webc-nav [data-ir]")) n.classList.toggle("ativa", n.dataset.ir === estado.pagina);
    moverMarca();
  }
  /** A marca do alto desliza até a página aberta (a pílula embaixo de LOJA, SALA...). */
  function moverMarca() {
    const marca = estado.raiz && estado.raiz.querySelector(".webc-nav-marca"), ativo = estado.raiz && estado.raiz.querySelector(".webc-nav [data-ir].ativa");
    if (!marca) return;
    if (!ativo || !ativo.offsetWidth) { marca.classList.remove("visivel"); return; }
    marca.style.width = ativo.offsetWidth + "px";
    marca.style.transform = `translateX(${ativo.offsetLeft}px)`;
    marca.classList.add("visivel");
  }
  window.addEventListener("resize", () => moverMarca());
  /** Um menu pequeno embaixo de um botão: itens = [{rotulo, acao, marcado, perigo}] ou "-". */
  function menuPequeno(botao, itens, classe = "") {
    const velho = document.querySelector(".webc-menu");
    if (velho) { const era = velho.dono === botao; if (velho.fechar) velho.fechar(); else velho.remove(); if (era) return; }
    const m = el("div", { class: "webc-menu " + classe, role: "menu" }, itens.filter(Boolean).map((i) => i === "-" ? el("hr") :
      el("button", { type: "button", role: "menuitem", class: (i.marcado ? "marcado " : "") + (i.perigo ? "perigo" : ""), "data-acao": i.id || "", onclick: () => { fechar(); i.acao(); } }, i.rotulo)));
    m.dono = botao;
    document.body.append(m);
    botao.setAttribute("aria-haspopup", "menu");
    botao.setAttribute("aria-expanded", "true");
    const r = botao.getBoundingClientRect();
    m.style.top = Math.round(r.bottom + 6) + "px";
    m.style.right = Math.max(8, Math.round(innerWidth - r.right)) + "px";
    const fora = (e) => { if (!m.contains(e.target) && !botao.contains(e.target)) fechar(); };
    // Esc fecha e devolve o foco ao botão; as setas, Home e End andam pelos itens; Tab sai do menu (e fecha)
    const tecla = (e) => {
      if (e.key === "Escape") { e.preventDefault(); fechar(); botao.focus(); return; }
      if (e.key === "Tab") { fechar(); return; }
      const itens = [...m.querySelectorAll("button")], i = itens.indexOf(document.activeElement);
      const ir = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: itens.length - 1 }[e.key];
      if (ir === undefined || !itens.length) return;
      e.preventDefault();
      itens[(ir + itens.length) % itens.length].focus();
    };
    m.fechar = fechar;
    function fechar() { m.remove(); botao.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", fora, true); document.removeEventListener("keydown", tecla); }
    setTimeout(() => { document.addEventListener("pointerdown", fora, true); document.addEventListener("keydown", tecla); }, 0);
    const primeiro = m.querySelector("button");
    if (primeiro) primeiro.focus();
  }
  function menuIdioma(botao) {
    menuPequeno(botao, Object.entries(C.IDIOMAS).map(([k, v]) => ({ id: "idioma-" + k, rotulo: v.nome, marcado: C.idioma === k, acao: () => C.definirIdioma(k) })), "webc-menu-idioma");
  }
  function menuEu(botao) {
    const conta = C.contas && C.contas.eu, pub = (C.contas && C.contas.publico) || {}, ctx = estado.ctx;
    menuPequeno(botao, [
      { id: "perfil", rotulo: t("Meu perfil"), acao: () => ir("perfil") },
      conta ? null : { id: "nome", rotulo: t("Trocar o meu nome"), acao: () => C.trocarNomeDoJogo().then(() => desenharEu()) },
      conta ? null : pub.contas ? { id: "entrar", rotulo: t("Entrar na conta"), acao: () => C.janelaConta("entrar") } : null,
      conta ? null : pub.contas && pub.contas_email !== false ? { id: "criar", rotulo: t("Criar conta"), acao: () => C.janelaConta("criar") } : null,
      LNUX.ponte && LNUX.ponte.disponivel && C.janelaContasDono ? { id: "contas-dono", rotulo: t("Contas e e-mail do servidor..."), acao: () => C.janelaContasDono().catch(LNUX.erro) } : null,
      ctx && ctx.conversar ? { id: "conversar", rotulo: t("Conversar com a personagem (chat bot)"), acao: () => ctx.conversar() } : null,
      conta ? "-" : null,
      conta ? { id: "sair", rotulo: t("Sair da conta"), perigo: true, acao: () => C.contas.sair() } : null,
    ]);
  }

  // ── pesquisar por alguém ─────────────────────────────────────────────

  /**
   * O cartão preto de pesquisar por alguém (embaixo do botão da lupa): a pesquisa com a linha embaixo e a lista com a foto
   * redonda e o nome. Um clique na pessoa abre o perfil dela; o botão ao lado manda o pedido de amizade.
   */
  function buscaDePessoas(botao) {
    const velho = document.querySelector(".busca-pessoas");
    if (velho) { velho.fechar(); if (velho.dono === botao) return; }
    const campo = el("input", { type: "search", class: "busca-pessoas-campo", id: "busca-pessoas-campo", placeholder: t("pesquisa por alguém"), "aria-label": t("Pesquisar por alguém"),
      autocomplete: "off", spellcheck: "false", maxlength: 30 });
    const lista = el("div", { class: "busca-pessoas-lista", role: "list", "aria-live": "polite" });
    const caixa = el("div", { class: "busca-pessoas", role: "dialog", "aria-label": t("Pesquisar por alguém") },
      el("label", { class: "busca-pessoas-linha" }, C.iconeWebc("busca"), campo), lista);
    caixa.dono = botao;
    let espera = 0, controle = 0;
    const dica = (texto) => lista.replaceChildren(el("p", { class: "busca-pessoas-dica" }, texto));
    const amizade = (p) => {
      const eu = C.contas && C.contas.eu;
      if (!eu || p.relacao === "eu") return null;
      const [rotulo, acao] = { amigo: [t("Já são amigos"), null], enviado: [t("Pedido enviado"), null], recebido: [t("Aceitar amizade"), "aceitar"] }[p.relacao] || [t("Adicionar amigo"), "pedir"];
      const b = el("button", { type: "button", class: "busca-pessoas-amigo", "data-relacao": p.relacao || "", "aria-label": `${rotulo}: ${p.nome}`, title: rotulo, disabled: !acao,
        onclick: async (e) => {
          e.stopPropagation();
          try { const r = await C.contas.amizade(acao, p.id); p.relacao = r.relacao; b.replaceWith(amizade(p) || ""); LNUX.aviso(r.relacao === "amigo" ? t("Agora você e {nome} são amigos.", { nome: p.nome }) : t("Pedido de amizade enviado para {nome}.", { nome: p.nome }), "ok"); }
          catch (err) { LNUX.erro(err); }
        } });
      b.innerHTML = p.relacao === "amigo" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="m5 12.5 4.5 4.5L19 7.5"/></svg>'
        : p.relacao === "enviado" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.2"/><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" d="M12 7.5V12l3 2"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>';
      return b;
    };
    async function procurar() {
      const q = campo.value.trim(), minha = ++controle;
      if (!q) { dica(t("Digite o nome de alguém.")); return; }
      let r;
      try { r = await C.contas.buscar(q); } catch (e) { if (minha === controle) dica(e.message); return; }
      if (minha !== controle) return; // já digitou outra coisa
      if (!r.pessoas.length) { dica(t("Ninguém com esse nome.")); return; }
      lista.replaceChildren(...r.pessoas.map((p) => el("div", { class: "busca-pessoas-pessoa", role: "listitem", "data-id": p.id },
        el("button", { type: "button", class: "busca-pessoas-abrir", onclick: () => { caixa.fechar(); ir("perfil", { id: p.id }); } },
          C.fotoDaConta(p, 56), el("span", { class: "busca-pessoas-nome", translate: "no" }, p.nome), C.selosDeTitulos ? C.selosDeTitulos(p.titulos, true) : null),
        amizade(p))), ...LNUX.filhos(r.mais ? el("p", { class: "busca-pessoas-dica" }, t("Tem mais gente: digite mais letras do nome.")) : null));
    }
    campo.addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(procurar, 250); });
    campo.addEventListener("keydown", (e) => { if (e.key === "Enter") { clearTimeout(espera); procurar(); } });
    const fora = (e) => { if (!caixa.contains(e.target) && !botao.contains(e.target)) caixa.fechar(); };
    const tecla = (e) => { if (e.key === "Escape") { e.stopPropagation(); caixa.fechar(); botao.focus(); } };
    caixa.fechar = () => { clearTimeout(espera); controle++; caixa.remove(); botao.setAttribute("aria-expanded", "false"); document.removeEventListener("pointerdown", fora, true); document.removeEventListener("keydown", tecla, true); };
    document.body.append(caixa);
    botao.setAttribute("aria-expanded", "true");
    const r = botao.getBoundingClientRect();
    caixa.style.top = Math.round(r.bottom + 10) + "px";
    caixa.style.right = "clamp(12px, 2.5vw, 32px)"; // no lado direito da tela, como no desenho
    setTimeout(() => { document.addEventListener("pointerdown", fora, true); document.addEventListener("keydown", tecla, true); }, 0);
    if (!(C.contas && C.contas.publico && C.contas.publico.contas)) { dica(t("Este servidor não tem contas.")); campo.disabled = true; return; }
    dica(t("Digite o nome de alguém."));
    campo.focus();
  }

  // ── as páginas e as transições ───────────────────────────────────────

  const PAGINAS = {
    inicio: paginaInicio,
    novidades: paginaNovidades,
    loja: (pag, op) => paginaDeOverlay(pag, () => C.abrirLoja(estado.ctx.loja, { dentro: pag, pagina: true, tipo: op.tipo || "personagem", item: op.item, busca: op.busca })),
    sala: (pag, op) => paginaDeOverlay(pag, () => C.abrirSalas(estado.ctx.salas, { dentro: pag, pagina: true, codigo: op.codigo || "" })),
    perfil: paginaPerfil,
    // o Estúdio de itens (js/estudio-itens.js): opcoes {id (abrir um item guardado), ajustar (só o encaixe, para esta pessoa)}
    // a Conversão (js/conversao.js): avatares e mapas de outros programas → .vrm e .glb, com a prévia; opcoes {tipo}
    conversao: async (pag, op) => { await C.prepararVRM(); return C.abrirConversao(pag, estado.ctx.conversao, { tipo: op.tipo || "", arquivos: op.arquivos || [] }); },
    // o Editor de personagem (js/editor-personagem.js): trocar e alterar o avatar (roupa, cabelo, olhos...); opcoes {id}
    // a IA (js/pagina-ia.js): ver e ligar a IA (o Gemini, o ChatGPT...)
    ia: (pag) => C.abrirPaginaIA(pag, { ...estado.ctx.ia, conversar: estado.ctx.conversar }),
    editor: async (pag, op) => { await C.prepararVRM(); return C.abrirEditorPersonagem(pag, estado.ctx.editor, { id: op.id || "" }); },
    criar: async (pag, op) => { await C.prepararVRM(); return C.abrirEstudioItens(pag, { id: op.id || "", ajustar: !!op.ajustar, mochila: estado.ctx && estado.ctx.mochila ? estado.ctx.mochila() : null }); },
  };
  /** A loja e as salas: os mesmos de antes, agora dentro da página (sem o botão de fechar). */
  function paginaDeOverlay(pag, abrir) {
    const p = abrir();
    p.then((entrou) => { if (entrou && estado.pagina === "sala") { /* entrou numa sala: o jogo aparece (quem esconde o site é o app) */ } }).catch(() => {});
    return { fechar: () => p.fechar(), objeto: p };
  }
  /**
   * Vai para uma página (inicio, loja, sala, perfil), com a transição. opcoes: {id (perfil), tipo/item/busca (loja),
   * codigo (sala)}.
   */
  async function ir(pagina, opcoes = {}) {
    if (!estado.raiz || !PAGINAS[pagina]) return;
    mostrar();
    const minha = (estado.trocando = {});
    const velho = estado.conteudo.firstElementChild;
    if (velho && !opcoes.semTransicao && !reduzir()) {
      velho.classList.add("webc-sai");
      await esperar(170);
      if (estado.trocando !== minha) return;
    }
    if (estado.atual) { try { estado.atual.fechar(); } catch (e) { console.warn(e); } }
    estado.atual = null;
    estado.pagina = pagina;
    estado.opcoes = opcoes;
    estado.raiz.dataset.pagina = pagina;
    const pag = el("div", { class: "webc-pagina webc-entra", "data-pagina": pagina });
    estado.conteudo.replaceChildren(pag);
    estado.conteudo.scrollTop = 0;
    desenharEu();
    let aberta = null;
    try { aberta = (await PAGINAS[pagina](pag, opcoes)) || null; } catch (e) { LNUX.erro(e); }
    // (foi para outra página, ou o site fechou, enquanto esta abria: ela fecha na hora; antes ela ficava como a atual e
    // a que estava na tela nunca fechava, com a lista de salas consultando o servidor para sempre)
    if (estado.trocando !== minha || !pag.isConnected) { if (aberta) { try { aberta.fechar(); } catch (e) { console.warn(e); } } return; }
    estado.atual = aberta;
    requestAnimationFrame(() => requestAnimationFrame(() => pag.classList.remove("webc-entra")));
  }

  /** A faixa da IA no início: se há uma IA ligada (e qual) ou o convite para ligar o Gemini. */
  function faixaIA() {
    const texto = el("span", { class: "webc-ia-texto" }, el("b", {}, "IA"), el("span", { class: "webc-ia-sub" }, t("Conecte o Gemini (grátis) ou outra IA: ela conversa com a sua personagem e ajuda na conversão.")));
    const acao = el("span", { class: "webc-ia-acao" }, t("Conectar"));
    const b = el("button", { type: "button", class: "webc-ia-faixa", "data-ir": "ia", onclick: () => ir("ia") }, C.iconeIA ? C.iconeIA(46) : null, texto, acao);
    if (estado.ctx && estado.ctx.ia) estado.ctx.ia.estado().then((e) => {
      b.classList.toggle("ligada", e.ligado);
      if (e.ligado) { texto.lastChild.textContent = t("{nome} conectada{modelo}: conversa com a sua personagem e ajuda na conversão.", { nome: e.nome, modelo: e.modelo ? " · " + e.modelo : "" }); acao.textContent = t("Ver"); }
      marcarIA(e.ligado);
    }).catch(() => {});
    return b;
  }
  /** A bolinha da IA no alto: verde com uma IA ligada. */
  function marcarIA(ligada) { if (estado.raiz) estado.raiz.classList.toggle("ia-ligada", !!ligada); }

  /** O início: os três cartões grandes, os quadrados menores (chat bot, novidades e widgets) e os widgets da pessoa. */
  function paginaInicio(pag) {
    const cartao = (id, titulo, sub) => el("button", { type: "button", class: "webc-cartao", "data-ir": id, onclick: () => ir(id) },
      el("span", { class: "webc-cartao-icone" }, C.iconeWebc(id)), el("span", { class: "webc-cartao-titulo" }, titulo), el("span", { class: "webc-cartao-sub" }, sub));
    const quadrado = (id, titulo, sub, acao) => el("button", { type: "button", class: "webc-quadrado", "data-quadrado": id, onclick: acao },
      el("span", { class: "webc-quadrado-icone" }, C.iconeWebc(id)), el("span", { class: "webc-quadrado-texto" }, el("b", {}, titulo), el("span", {}, sub)));
    const area = el("section", { class: "webc-widgets", "aria-label": "Widgets" });
    const widgets = C.widgets.montar(area, { ir, escolher: () => C.widgets.escolher().then(() => widgets.desenhar()) });
    const ctx = estado.ctx;
    pag.append(el("div", { class: "webc-inicio" },
      el("div", { class: "webc-cartoes" },
        cartao("loja", "LOJA", "Personagens, mapas e animações"),
        cartao("sala", "SALA", "Entre numa sala ou crie a sua"),
        cartao("perfil", "PERFIL", "Sua foto, bio, salvos e amigos")),
      faixaIA(),
      el("div", { class: "webc-quadrados" },
        ctx && ctx.conversar ? quadrado("chatbot", "Chat bot", "Converse com a personagem", () => ctx.conversar()) : null,
        quadrado("criar", "Criar", "Estúdio de itens: lanternas, armas de bolha, varinhas...", () => ir("criar")),
        quadrado("editor", "Editor", "Trocar e alterar o seu avatar: roupa, cabelo, olhos", () => ir("editor")),
        quadrado("conversao", "Conversão", "Avatares e mapas de outros programas", () => ir("conversao")),
        quadrado("novidades", "Novidades", "O que há de novo", () => ir("novidades")),
        quadrado("widgets", "Widgets", "Adicione ao seu início", () => C.widgets.escolher().then(() => widgets.desenhar()))),
      area));
    return { fechar() { widgets.parar(); } };
  }

  // ── as novidades ─────────────────────────────────────────────────────

  /** O que mudou no WEBC (os mais novos primeiro). */
  const MUDANCAS = [
    "Companheiro: escolha um bot (o Y Bot ou uma das suas personagens VRoid) para andar com você no mapa, em Opções › Companheiro (tecla N). Ele segue você, fica, vem, vai até onde você olha, passeia, pega os objetos do mapa e traz (ou joga para você pegar no ar), toca as animações dos seus pacotes, imita as suas ações e faz expressões.",
    "Partículas: rastros (um atrás de cada partícula, ou a fita ligando todas), luzes de verdade que iluminam a personagem e o mapa, o ruído de verdade (o campo que faz borboletas e faíscas dançarem), o giro em volta do centro (o buraco negro) e o vidro que entorta o fundo (calor, distorção). O vidro não aparece no VR.",
    "Efeitos de partículas: os ParticleSystem dos pacotes do Unity e do VRChat (fogo, aura, faíscas, pegadas, confete) presos à personagem, num motor próprio. Importe em Personagem › Efeitos de partículas, escolha onde fica no corpo e ligue no menu de ações (B) › Efeitos; os de gesto saem com o punho (segure Z, ou feche a mão no VR). Numa sala, todos veem, e os mapas convertidos do Unity trazem as partículas deles.",
    "Leitura: nos temas laranja (VLC Web) e rosa (Dreamcore), o texto dos botões principais ficou escuro (mais contraste); em japonês, os títulos quebram a linha entre as palavras.",
    "Teclado: o Tab mostra onde está o foco; os menus do idioma e de você andam com as setas, a paleta de temas também, e o Esc fecha e volta ao botão. As janelas e as Opções do jogo prendem o Tab dentro delas, e o Enter num botão do jogo aperta o botão (antes abria o bate-papo).",
    "No celular, os botões do site ficaram maiores para o dedo (pelo menos 40–44 px), como os do Estúdio de itens, do perfil e da sala.",
    "Conversão: as quatro escolhas (avatar, mapa, roupa e PC → Meta Quest) ficam numa grade 2 × 2 e cabem inteiras na tela, também no celular.",
    "Correções: trocar de personagem (ou de cenário) antes da anterior terminar de abrir fica com a última escolhida; fechar a aba sai da sala na hora (os outros não veem mais a personagem parada); com o site ou as Opções por cima do jogo, o W A S D não anda mais com a personagem e o Espaço volta a rolar a página; a prévia da Conversão não junta dois modelos um dentro do outro; entrar no VR de novo não duplica o raio das mãos; e o item de quem sai da sala não fica mais solto no cenário.",
    "Mais leve: nas páginas do site (início, loja, perfil, salas) o jogo escondido por trás não fica mais desenhando 60 vezes por segundo, e o palco das personagens Live2D só anda com uma personagem aberta — menos bateria e menos calor no celular. No jogo e no VR, a física, a câmera e as mãos não criam mais objetos a cada quadro (menos travadinhas do coletor de memória).",
    "PC → Meta Quest: na página Conversão, o novo botão deixa a sua personagem .vrm leve para o óculos, no padrão da classificação do VRChat para Quest. Escolha o nível (Excelente, Bom, Médio ou Ruim) e o tamanho das texturas: os triângulos são reduzidos sem estragar a forma, o rosto e as juntas, as malhas presas nos ossos viram uma, as texturas viram um atlas só e o balanço pode sair. Uma tabela mostra antes → depois; baixe o .vrm, salve como versão da personagem ou carregue o avatar. O resultado de \"converter avatar\" também tem \"Otimizar para Meta Quest\".",
    "Meta Quest (VR): abra o site no navegador do óculos e aperte o botão VR no canto do jogo. A visão é 360° (a cabeça da personagem segue a sua), o tamanho vem da altura dos seus olhos, dar passos anda e se abaixar abaixa a personagem. Os controles — ou as suas mãos de verdade, com o rastreamento de mãos — levam as mãos e os dedos dela; o analógico anda e vira, A pula, X voa, o aperto pega e joga os objetos do mapa. Um painel na sua frente tem as expressões, as ações, o movimento, o bate-papo com teclado e as Opções. Na sala, todos veem os seus braços e mãos.",
    "Roupas no corpo: as roupas que vêm em outros arquivos do pacote (Conversão › \"Junto da personagem\") agora são vestidas no avatar pelos ossos — no tamanho, no lugar e na pose certos, mesmo em outra unidade (metros ou centímetros) ou de costas — e os pontos que entravam no corpo saem para fora. Antes elas podiam encolher ou ficar dentro do corpo. E no Editor de personagem, cada peça tem Tamanho e lugar: tamanho, folga (afasta do corpo), altura, frente/trás e lados, com a prévia na hora; vale no palco e na sala.",
    "Céu do Unity (skybox): solte o .unitypackage de um céu (o material com o shader \"Skybox/...\" e as texturas) ou use Cenário › Céu › Adicionar céu... — o shader do céu roda de verdade no navegador, animado, com os valores do material e as palavras-chave ligadas (como o Night Building: estrelas, aurora, prédios e lua). Os céus prontos do Unity também entram (6 Sided, Cubemap, Panoramic, Procedural), e uma foto 360° solta vira céu. Um mundo do Unity convertido traz o céu da cena (RenderSettings) dentro do .glb: abre com o mapa e, numa sala, todos veem. O tradutor de shaders aprendeu as contas de inteiros (os \"hash\" com ^ e 0xffffffff), as variáveis sem valor (zero, como no Direct3D) e a matriz 4×4 com um vetor de 3.",
    "Animações do VRChat e menu de ações: importe os pacotes de animação do VRChat (.unitypackage ou .anim — sentar, deitar, se abaixar, emotes) em Movimento › Pacotes de movimento. O WEBC converte os \"músculos\" do Unity para a sua personagem (o corpo desce, deita e gira de verdade, e o \"Mirror\" do Unity troca o lado) e lê o menu do pacote: os nomes, os ícones e a ordem. No jogo, aperte B (ou o botão do canto) para abrir o menu radial e escolher; andar tira a ação, e na sala os outros veem.",
    "Shaders de verdade: o WEBC agora traduz o código dos shaders do Unity (HLSL) para o navegador. No Editor de personagem, escolha \"rodar o código do shader\" num shader da biblioteca e a peça usa o próprio shader — surface shaders do Amplify, Shader Forge e os feitos à mão, com AudioLink de mentira (a música pulsa sozinha) e o reflexo do ambiente. Testado com Crystal, Ghost, Instant Latex e Audiowave Eyes. Os gigantes de muitos arquivos (lilToon, Poiyomi) e os que pedem o que o navegador não tem (geometry shader) ficam com o efeito parecido, e o WEBC avisa por quê.",
    "Shaders: no Editor de personagem, cada peça tem o Shader — desenho, desenho com contorno, realista, sem luz, látex, cristal, fantasma, olhos que brilham e neon — e os shaders da sua biblioteca (o efeito de cada um). A biblioteca abre o .unitypackage dentro do ZIP, do .7z e do .rar. Na conversão, quando o shader do avatar não vem no pacote, o próprio material diz qual é (lilToon, Poiyomi, UTS, MToon): o desenho, a sombra, o degrau dela e o matcap não se perdem mais; cristal e látex viram transparência e verniz. E .rar sem compressão abre em todo lugar.",
    "Mapas, personagens e roupas também em .7z (7-Zip): o WEBC abre o .7z no próprio navegador — LZMA2 (o padrão), LZMA, sem compressão, Deflate, os arquivos \"sólidos\" e o cabeçalho comprimido — em todo lugar que aceita ZIP.",
    "Novo: converter roupa, na página Conversão. Vista uma roupa ou um acessório (.fbx, .glb, ZIP ou .unitypackage, como os do VRChat e do Booth) na sua personagem: com os ossos do corpo, cada parte acompanha o osso dela; um acessório (rabo, orelhas, asas) é preso no osso certo, no tamanho dela, e os ossos que ele traz ganham balanço. Escolha a cor que veio junto, ajuste o tamanho, a altura e a frente vendo a prévia, e baixe o .vrm ou vista (vira uma versão dela).",
    "Reorganização: o chat bot ficou só com a personagem (andar, cenário, salas e loja são do jogo), a IA ganhou a página IA (conecte o Gemini grátis em dois passos) e destaque no alto e no início, o site carrega mais rápido (arquivos comprimidos e guardados no navegador) e tudo entra com animações. Conserto: trocar de personagem dentro de uma sala não volta mais para o cenário da primeira sala.",
    "Novo Editor de personagem (no início do site e em Personagem): troque de avatar e escolha a roupa, o cabelo, os olhos e os acessórios que ele traz, com a prévia 3D. As peças que o autor deixou desligadas no Unity começam escondidas, e os avatares convertidos ficam mais leves (um pedaço por material).",
    "Nova página Conversão no início do site: avatares e mapas de outros programas com a prévia 3D, a resolução e o formato das texturas (JPG, PNG, KTX2), baixar ou usar. A ajuda da IA (Gemini) sugere ossos e texturas quando o arquivo não diz.",
    "Avatares do Unity: escolha os ossos à mão quando o esqueleto não é reconhecido, os shaders (Poiyomi, lilToon, Standard...) viram sombra, borda, contorno e metal, os materiais vêm como a cena do Unity põe e as outras peles viram variações. E a opacidade do menu, o céu do cenário que não muda com o tema e a sala vazia que fecha sozinha.",
    "Cenários mais leves: as texturas são reduzidas (1024 px por padrão), vão em JPEG onde não há transparência e podem virar KTX2 (comprimidas na placa de vídeo). Cenários com KTX2 abrem.",
    "Mundos do Unity sem .fbx abrem (malhas e texturas guardadas pelo Unity), com a física: só o que tinha colisor segura, as plantas dobram quando você passa, e bolas, copos e enfeites caem, rolam e podem ser pegos (E).",
    "O Y Bot é a personagem de quem não escolhe nenhuma, e o boneco do estúdio de itens (a mão fechada no cabo e o corpo inteiro).",
    "Pacotes do Unity com vários modelos entram de uma vez: a personagem, as roupas vestidas nela, os itens e o cenário. As cenas do Unity (.unity) viram mapas com cada peça no lugar.",
    "Boneco de pano melhor: o corpo bate nele mesmo (sem braço entrando no peito) e quem passa por cima arrasta.",
    "Personagens do Blender (.blend) viram personagens VRM: com a armadura ou só com os grupos de vértices (o esqueleto é refeito).",
    "Câmeras em primeira e terceira pessoa (e no ombro), boneco de pano (R) e ninguém atravessa ninguém na sala.",
    "O layout novo da loja e da sala: os cartões altos com o nome embaixo e as bolinhas no alto (pesquisar, filtro e mais).",
    "Estúdio de itens (Criar): lanternas que iluminam o mapa, partículas, lançadores de projéteis, modelos 3D e o encaixe na mão.",
    "Pesquisar por alguém e as bolinhas em cima das personagens: adicionar amigo, ver perfil e chat privado.",
    "Foto e banner do perfil do seu jeito (arrastar, ampliar e reduzir; o banner em 750 × 325), e o perfil de cada um no tema que a pessoa usa.",
    "Mapas com o material antigo do Sketchfab (specular/glossiness) abrem com as texturas.",
    "Mapas do Sketchfab na loja (com o crédito de quem fez) e mapas com movimento que tocam dentro do jogo.",
    "A tela do jogo: as expressões de 1 a 9, o bate-papo no canto e a janela Opções (personagem, sala, ajuda, acessibilidade, gráfico e controle).",
    "No início: o chat bot, as novidades e os widgets.",
    "O nome é pedido na tela de entrar, também para quem joga sem conta.",
    "A loja com # para achar, curtidas e quantas pessoas baixaram.",
    "O perfil com capa, salvos e amigos.",
    "Português, English e 日本語, e os temas do VLC-Web.",
    "Vídeo numa tela da sala e luz calculada por raios.",
  ];
  async function paginaNovidades(pag) {
    const loja = el("div", { class: "webc-grade novidades-loja" }, el("p", { class: "fraco" }, t("Carregando...")));
    const salas = el("div", { class: "novidades-salas" }, el("p", { class: "fraco" }, t("Carregando...")));
    pag.append(el("section", { class: "webc-painel novidades-pagina" },
      el("header", { class: "webc-painel-topo" }, el("h1", { class: "webc-painel-titulo" }, "NOVIDADES")),
      el("section", { class: "novidades-secao" }, el("h2", {}, "Chegou na loja"), loja),
      el("section", { class: "novidades-secao" }, el("h2", {}, "Salas novas"), salas),
      el("section", { class: "novidades-secao" }, el("h2", {}, "O que mudou no WEBC"), el("ul", { class: "novidades-lista" }, MUDANCAS.map((m) => el("li", {}, m))))));
    C.loja.lista().then((r) => {
      const novos = r.itens.slice().sort((a, b) => b.criado - a.criado).slice(0, 8);
      loja.replaceChildren(...(novos.length ? novos.map((i) => C.cartaoDaLoja(i, { aoAbrir: () => ir("loja", { tipo: i.tipo, item: i.id }) })) : [el("p", { class: "fraco" }, t("Nada na loja ainda."))]));
    }).catch(() => loja.replaceChildren(el("p", { class: "fraco" }, t("A loja não respondeu."))));
    C.Sala.lista().then((r) => {
      const novas = (r.salas || []).slice().sort((a, b) => b.criada - a.criada).slice(0, 6);
      salas.replaceChildren(...(novas.length ? novas.map((s) => el("button", { type: "button", class: "novidades-sala", "data-codigo": s.codigo, onclick: () => ir("sala", { codigo: s.codigo }) },
        el("b", { translate: "no" }, s.nome), el("span", { class: "fraco pequeno" }, t("por {autor}", { autor: s.criador || "?" }) + " · " + `👥 ${s.pessoas}/${s.max}`))) : [el("p", { class: "fraco" }, t("Nenhuma sala pública aberta agora."))]));
    }).catch(() => salas.replaceChildren(el("p", { class: "fraco" }, t("O servidor não respondeu."))));
    return { fechar() {} };
  }

  // ── o perfil ─────────────────────────────────────────────────────────

  /** O banner do perfil: a imagem em 750 × 325 (como a pessoa arrumou), com ela mesma esmaecida dos lados na tela larga. */
  function bannerDoPerfil(p, acoes) {
    const capa = C.contas.imagem(p, "capa");
    return el("div", { class: "perfil-banner" + (capa ? " com-imagem" : ""), style: { "--perfil-cor": p.cor || "var(--webc-azul, var(--accent))" } },
      capa ? el("div", { class: "perfil-banner-fundo", style: { backgroundImage: `url("${capa}")` }, "aria-hidden": "true" }) : null,
      el("div", { class: "perfil-banner-imagem", style: capa ? { backgroundImage: `url("${capa}")` } : {} }),
      acoes || null);
  }

  async function paginaPerfil(pag, { id } = {}) {
    const eu = C.contas && C.contas.eu;
    const alvo = id || (eu && eu.id);
    const caixa = el("section", { class: "webc-painel perfil-pagina" });
    pag.append(caixa);
    if (!alvo) {
      const pub = (C.contas && C.contas.publico) || {};
      caixa.append(el("div", { class: "perfil-banner" }), el("div", { class: "perfil-foto-grande" }, el("span", { class: "foto-conta webc-sem-foto", style: { width: "150px", height: "150px" } }, C.iconeWebc("perfil"))),
        el("h1", { class: "perfil-nome" }, t("Visitante")),
        el("p", { class: "perfil-vazio" }, pub.contas ? t("Entre na sua conta para ter um perfil: foto, bio, os itens que você salvar na loja e amigos.") : t("Este servidor não tem contas.")),
        pub.contas ? el("div", { class: "perfil-acoes" },
          el("button", { type: "button", class: "lnux-botao primario", id: "perfil-entrar", onclick: () => C.janelaConta("entrar") }, t("Entrar")),
          pub.contas_email !== false ? el("button", { type: "button", class: "lnux-botao", onclick: () => C.janelaConta("criar") }, t("Criar conta")) : null) : null);
      return { fechar() {} };
    }
    const meu = !!(eu && alvo === eu.id);
    caixa.append(el("p", { class: "fraco perfil-carregando" }, t("Carregando...")));
    let p;
    try { p = meu ? await C.contas.carregar() : await C.contas.perfil(alvo); } catch (e) { caixa.replaceChildren(el("p", { class: "perfil-vazio" }, e.message)); return { fechar() {} }; }
    if (!p) { caixa.replaceChildren(el("p", { class: "perfil-vazio" }, t("Essa conta não existe."))); return { fechar() {} }; }
    // o perfil de outra pessoa aparece no tema que ela usa (só a página dela; o resto do site fica no seu)
    if (!meu && p.tema && p.tema !== C.temas.atual) C.temas.local(pag, p.tema);
    const capa = C.contas.imagem(p, "capa");
    const acoes = el("div", { class: "perfil-acoes" });
    // o dono do servidor e os administradores dão títulos (Admin, Criador...) pelo perfil da pessoa, até pelo celular
    const botaoTitulos = () => C.contas.podeDarTitulos() ? el("button", { type: "button", class: "lnux-botao", id: "perfil-titulos", onclick: async () => { if (await C.janelaTitulos(p)) ir("perfil", { id: p.id, semTransicao: true }); } }, t("Dar títulos...")) : null;
    const desenharAcoes = (relacao) => {
      if (meu) {
        acoes.replaceChildren(...LNUX.filhos(el("button", { type: "button", class: "lnux-botao primario", id: "perfil-editar", onclick: () => C.janelaPerfil().then(() => ir("perfil", { semTransicao: true })).catch(LNUX.erro) }, t("Editar perfil")),
          el("button", { type: "button", class: "lnux-botao", onclick: () => C.contas.sair() }, t("Sair da conta")), botaoTitulos()));
        return;
      }
      if (!eu) { acoes.replaceChildren(...LNUX.filhos(botaoTitulos())); return; }
      const amizade = async (acao) => { try { const r = await C.contas.amizade(acao, p.id); desenharAcoes(r.relacao); } catch (e) { LNUX.erro(e); } };
      const b = (rotulo, acao, classe = "") => el("button", { type: "button", class: "lnux-botao " + classe, id: "perfil-amizade", "data-relacao": relacao || "", onclick: () => amizade(acao) }, rotulo);
      acoes.replaceChildren(...LNUX.filhos(relacao === "amigo" ? b(t("✓ Amigos (desfazer)"), "desfazer") : relacao === "enviado" ? b(t("Pedido enviado (cancelar)"), "desfazer")
        : relacao === "recebido" ? b(t("Aceitar o pedido de amizade"), "aceitar", "primario") : b(t("Adicionar amigo"), "pedir", "primario"), botaoTitulos()));
    };
    desenharAcoes(p.relacao);
    const secao = (titulo, ...filhos) => el("section", { class: "perfil-secao" }, el("h2", {}, titulo), ...filhos);
    const salvos = el("div", { class: "perfil-salvos" });
    const amigos = el("div", { class: "perfil-amigos" });
    const pedidos = el("div", { class: "perfil-pedidos" });
    // no meu perfil, trocar o banner e a foto direto (escolher, arrumar com zoom e posição, mandar)
    const trocarImagem = async (tipo) => { if (await C.trocarImagemDoPerfil(tipo)) ir("perfil", { semTransicao: true }); };
    caixa.replaceChildren(...LNUX.filhos(
      bannerDoPerfil(p, meu ? el("div", { class: "perfil-banner-acoes" },
        el("button", { type: "button", class: "lnux-botao perfil-banner-trocar", id: "perfil-trocar-banner", onclick: () => trocarImagem("capa") }, C.iconeWebc("foto"), t(capa ? "Trocar o banner" : "Pôr um banner"))) : null),
      el("div", { class: "perfil-foto-grande" }, C.fotoDaConta(p, 150),
        meu ? el("button", { type: "button", class: "perfil-foto-trocar", id: "perfil-trocar-foto", title: t("Trocar a foto"), "aria-label": t("Trocar a foto"), onclick: () => trocarImagem("foto") }, C.iconeWebc("foto")) : null),
      el("h1", { class: "perfil-nome", translate: "no" }, p.nome),
      C.selosDeTitulos(p.titulos),
      p.pronomes ? el("p", { class: "perfil-pronomes fraco", translate: "no" }, p.pronomes) : null,
      acoes,
      el("div", { class: "perfil-secoes" },
        secao(t("Bio"), p.bio ? el("p", { class: "perfil-bio", translate: "no" }, p.bio) : el("p", { class: "fraco" }, t("Sem bio.")),
          el("p", { class: "fraco pequeno" }, [p.local ? "📍 " + p.local : "", t("conta desde {data}", { data: new Date(p.desde * 1000).toLocaleDateString(C.IDIOMAS[C.idioma].lang) })].filter(Boolean).join(" · ")),
          p.links && p.links.length ? el("div", { class: "perfil-links" }, p.links.map((l) => el("a", { href: l, target: "_blank", rel: "noopener noreferrer nofollow", translate: "no" }, l.replace(/^https?:\/\//, "")))) : null),
        secao(t("Salvos"), salvos),
        secao(t("Amigos"), amigos),
        meu ? secao(t("Pedidos de amizade"), pedidos) : null)));
    // os salvos: os itens da loja (personagens, mapas e animações)
    try {
      const itens = (await C.loja.lista()).itens, porId = new Map(itens.map((i) => [i.id, i]));
      const meus = (p.salvos || []).map((i) => porId.get(i)).filter(Boolean);
      const grupo = (tipo, titulo) => {
        const l = meus.filter((i) => i.tipo === tipo);
        return el("div", { class: "perfil-grupo" }, el("h3", {}, titulo, el("span", { class: "conta" }, String(l.length))),
          l.length ? el("div", { class: "webc-grade pequena" }, l.map((i) => C.cartaoDaLoja(i, { aoAbrir: () => ir("loja", { tipo: i.tipo, item: i.id }) }))) : el("p", { class: "fraco pequeno" }, t("Nada salvo ainda.")));
      };
      salvos.replaceChildren(grupo("personagem", t("Personagens")), grupo("mundo", t("Mapas")), grupo("animacao", t("Animações")), grupo("item", t("Itens")));
    } catch (e) { salvos.replaceChildren(el("p", { class: "fraco" }, t("A loja não respondeu."))); }
    // os amigos (e, no meu, os pedidos)
    const pessoa = (a, extra) => el("div", { class: "perfil-amigo" },
      el("button", { type: "button", class: "perfil-amigo-botao", onclick: () => ir("perfil", { id: a.id }) }, C.fotoDaConta(a, 64), el("span", { translate: "no" }, a.nome)), extra || null);
    amigos.replaceChildren(...((p.amigos || []).length ? p.amigos.map((a) => pessoa(a)) : [el("p", { class: "fraco pequeno" }, t("Nenhum amigo ainda."))]));
    if (meu) {
      const linha = (a, botoes) => pessoa(a, el("div", { class: "perfil-amigo-acoes" }, botoes));
      const mexer = async (acao, a) => { try { await C.contas.amizade(acao, a.id); ir("perfil", { semTransicao: true }); } catch (e) { LNUX.erro(e); } };
      const recebidos = (p.pedidos || []).map((a) => linha(a, [el("button", { type: "button", class: "lnux-botao primario pequeno", "data-aceitar": a.id, onclick: () => mexer("aceitar", a) }, t("Aceitar")),
        el("button", { type: "button", class: "lnux-botao pequeno", onclick: () => mexer("recusar", a) }, t("Recusar"))]));
      const enviados = (p.enviados || []).map((a) => linha(a, [el("span", { class: "fraco pequeno" }, t("pedido enviado")), el("button", { type: "button", class: "lnux-botao pequeno", onclick: () => mexer("desfazer", a) }, t("Cancelar"))]));
      pedidos.replaceChildren(...(recebidos.length || enviados.length ? [...recebidos, ...enviados] : [el("p", { class: "fraco pequeno" }, t("Nenhum pedido."))]));
    }
    return { fechar() {} };
  }

  // ── a tela de carregamento (ao entrar numa sala) ─────────────────────

  C.carregandoSala = {
    elemento: null,
    mostrar(titulo) {
      this.fechar(true);
      const texto = el("p", { class: "webc-carregando-texto", role: "status" }, t("Procurando a sala..."));
      this.elemento = el("div", { class: "webc-carregando", role: "dialog", "aria-modal": "true", "aria-label": t("Entrando na sala") },
        el("div", { class: "webc-carregando-logo" }, C.logoWebc(96)),
        el("h2", { translate: "no" }, titulo || ""),
        el("div", { class: "webc-carregando-barra" }, el("span")),
        texto);
      document.body.append(this.elemento);
      this.texto = (s) => { texto.textContent = s; };
      requestAnimationFrame(() => this.elemento && this.elemento.classList.add("visivel"));
    },
    texto() {},
    fechar(agora) {
      const e = this.elemento;
      this.elemento = null;
      if (!e) return;
      if (agora || reduzir()) { e.remove(); return; }
      e.classList.remove("visivel");
      e.classList.add("saindo");
      setTimeout(() => e.remove(), 420);
    },
  };

  // ── mostrar e esconder o site (dentro de uma sala, fica o jogo) ──────

  function mostrar() {
    if (!estado.raiz) return;
    estado.raiz.hidden = false;
    document.documentElement.dataset.webc = "site";
    desenharFaixa();
    C.paginaPronta();
  }
  function esconder() {
    if (!estado.raiz) return;
    estado.trocando = null; // (uma página que ainda estava abrindo não aparece mais)
    if (estado.atual) { try { estado.atual.fechar(); } catch (e) { console.warn(e); } }
    estado.atual = null;
    estado.conteudo.replaceChildren();
    estado.pagina = "";
    estado.raiz.hidden = true;
    document.documentElement.dataset.webc = "jogo";
  }
  /** Com uma sala aberta por trás: a faixa "Você está na sala ..." com Voltar à sala e Sair. */
  function desenharFaixa() {
    if (!estado.raiz) return;
    const faixa = estado.raiz.querySelector(".webc-na-sala"), s = estado.ctx && estado.ctx.sala && estado.ctx.sala();
    const dentro = !!(s && s.dentro);
    faixa.hidden = !dentro;
    if (!dentro) return;
    faixa.replaceChildren(el("span", {}, t("Você está na sala"), " ", el("b", { translate: "no" }, s.info ? s.info.nome : "")),
      el("button", { type: "button", class: "lnux-botao primario pequeno", id: "webc-voltar-sala", onclick: () => esconder() }, t("Voltar à sala")),
      el("button", { type: "button", class: "lnux-botao pequeno", onclick: () => estado.ctx.sairDaSala().then(() => ir("sala")).catch(LNUX.erro) }, t("Sair da sala")));
  }

  /**
   * Monta o site uma vez. ctx: {salas (o ctx de js/salas.js), loja (o de js/loja.js), sala() → a Sala, sairDaSala(),
   * conversar() (vai para o chat bot)}.
   */
  C.webc = {
    marcarIA,
    montar(ctx) {
      if (estado.raiz) return;
      estado.ctx = ctx;
      estado.conteudo = el("main", { class: "webc-conteudo" });
      estado.raiz = el("div", { id: "webc", class: "webc", hidden: true },
        cabecalho(),
        el("div", { class: "webc-na-sala", hidden: true }),
        estado.conteudo);
      document.body.append(estado.raiz);
      if (C.contas) C.contas.aoMudar(() => { desenharEu(); if (estado.pagina === "perfil" && !estado.opcoes.id) ir("perfil", { semTransicao: true }); });
      C.aoMudarIdioma(() => { desenharEu(); desenharFaixa(); if (estado.pagina) ir(estado.pagina, { ...estado.opcoes, semTransicao: true }); });
      desenharEu();
    },
    ir, mostrar, esconder, desenharFaixa, menuIdioma, buscaDePessoas,
    get pagina() { return estado.pagina; },
    get visivel() { return !!(estado.raiz && !estado.raiz.hidden); },
    verPerfil: (id) => ir("perfil", { id }),
  };
})();
