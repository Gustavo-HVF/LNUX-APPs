/*
 * Companhia — a lista de salas (como a lista de servidores de um jogo) e o formulário de criar uma sala.
 *
 * Ao entrar no modo de jogar, aparece a lista das salas públicas deste servidor: a miniatura do cenário, o nome, a
 * descrição, quem criou, quantas pessoas estão e cabem, e um cadeado nas que têm senha. Dá para entrar com um
 * clique, colar o link de uma sala privada, ou criar uma sala com as opções: nome, descrição, pública (aparece na
 * lista) ou privada (só com o link), senha, quantas pessoas cabem, bate-papo, quem põe vídeos e o cenário (um dos seus ou um mundo
 * da loja, com a prévia em 3D antes de escolher). Quem criou muda as opções depois (Sala › Opções da sala).
 *
 * Criar não precisa da ponte: pelo link isolado do LNUX, quem chega cria a sala — se o dono do servidor deixar
 * (ele vê aqui a opção "Deixar quem entra pelo link criar salas").
 *
 * Em cima, a conta (js/contas.js): quem entrou aparece com a foto e o nome da conta, e os outros veem o perfil dela.
 * Se o dono pedir conta para jogar, entrar e criar sala pedem para entrar na conta antes.
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const { el } = LNUX;

  // ── O cenário: um dos meus ou um mundo da loja, com a prévia em 3D ─────

  /**
   * Um seletor de cenário com a prévia. ctx.cenarios() → {meus: [{id, nome}], loja: [{id, nome}]};
   * ctx.arquivoDoCenario({tipo, id}) → Blob (.glb). Devolve {elemento, valor() → {tipo, id, nome} | null, foto(), destruir()}.
   */
  async function seletorDeCenario(ctx, inicial = "") {
    const { meus, loja } = await ctx.cenarios();
    const sel = el("select", { class: "lnux-selecao", "aria-label": "Cenário da sala" },
      el("option", { value: "" }, "Chão simples (sem cenário)"),
      meus.length ? el("optgroup", { label: "Meus cenários" }, meus.map((m) => el("option", { value: "meu:" + m.id }, m.nome))) : null,
      loja.length ? el("optgroup", { label: "Mundos da loja" }, loja.map((m) => el("option", { value: "loja:" + m.id }, m.nome))) : null);
    if (inicial && [...sel.options].some((o) => o.value === inicial)) sel.value = inicial;
    const previa = el("div", { class: "vitrine vitrine-cenario" });
    let vitrine = null, vez = 0;
    const valor = () => {
      if (!sel.value) return null;
      const [tipo, id] = sel.value.split(":");
      return { tipo, id, nome: sel.selectedOptions[0].textContent };
    };
    async function mostrar() {
      const v = valor(), minha = ++vez;
      if (vitrine) { vitrine.destruir(); vitrine = null; }
      previa.removeAttribute("data-pronta");
      previa.replaceChildren(el("div", { class: "vitrine-aviso" }, v ? "Carregando a prévia..." : "🌱 O chão simples: um piso liso, sem paredes."));
      if (!v) return;
      try {
        const blob = await ctx.arquivoDoCenario(v);
        if (minha !== vez) return;
        await C.prepararVRM();
        // (escolheu outro cenário, ou fechou a janela, enquanto o 3D carregava: antes esta prévia era criada mesmo assim
        // e ficava desenhando para sempre, às vezes ao lado da outra)
        if (minha !== vez) return;
        const esta = (vitrine = new C.Vitrine(previa));
        await esta.mostrar("mundo", blob, "cenario.glb");
        if (minha !== vez) { esta.destruir(); if (vitrine === esta) vitrine = null; return; }
        const a = previa.querySelector(".vitrine-aviso");
        if (a) a.remove();
        previa.dataset.pronta = "1";
      } catch (e) {
        const a = previa.querySelector(".vitrine-aviso");
        if (a) a.textContent = "A prévia não abriu: " + e.message;
      }
    }
    sel.addEventListener("change", mostrar);
    mostrar();
    return {
      elemento: el("div", { class: "ajustes" }, el("label", { class: "lnux-campo" }, el("span", {}, "Cenário"), sel), previa,
        el("p", { class: "fraco pequeno", style: { margin: 0 } }, "Arraste a prévia para girar. Os seus cenários vêm de Movimento › Cenário; os mundos, da loja deste servidor.")),
      valor,
      foto: async () => (vitrine && valor() && valor().tipo === "meu" ? vitrine.foto().catch(() => null) : null),
      destruir: () => { vez++; if (vitrine) vitrine.destruir(); vitrine = null; },
    };
  }

  // ── As opções da sala ─────────────────────────────────────────────────

  /**
   * O formulário de criar (com o cenário) ou de mudar as opções de uma sala (sem). Devolve a Promise do diálogo:
   * {opcoes: {nome, descricao, publica, senha, max, bate_papo, videos}, cenario, miniatura} ou null.
   */
  C.formularioDeSala = async function (ctx, { inicial = {}, criar = true, pessoasMax = 16 } = {}) {
    const nome = el("input", { class: "lnux-entrada", maxlength: 40, value: inicial.nome || "", "aria-label": "Nome da sala", placeholder: "Ex.: Praça da Ana" });
    const descricao = el("textarea", { class: "lnux-entrada", rows: 2, maxlength: 200, "aria-label": "Descrição da sala", placeholder: "O que vai rolar (opcional)" }, inicial.descricao || "");
    let publica = inicial.publica !== false;
    const visibilidade = el("div", { class: "loja-tipos", role: "radiogroup", "aria-label": "Quem vê a sala" });
    const desenharVisibilidade = () => visibilidade.replaceChildren(
      ...[[true, "🌐 Pública", "aparece na lista de salas"], [false, "🔒 Privada", "só entra quem tiver o link"]].map(([v, rotulo, dica]) =>
        el("button", { type: "button", role: "radio", class: "loja-aba" + (publica === v ? " ativa" : ""), "aria-checked": String(publica === v), "data-publica": String(v), title: dica,
          onclick: () => { publica = v; desenharVisibilidade(); } }, rotulo, el("span", { class: "conta" }, dica))));
    desenharVisibilidade();
    const senha = el("input", { class: "lnux-entrada", maxlength: 64, "aria-label": "Senha da sala", placeholder: inicial.senha ? "Tem senha: escreva outra para trocar" : "Sem senha", autocomplete: "off" });
    const tirarSenha = inicial.senha ? el("input", { type: "checkbox", "aria-label": "Tirar a senha" }) : null;
    if (tirarSenha) tirarSenha.addEventListener("change", () => { senha.disabled = tirarSenha.checked; if (tirarSenha.checked) senha.value = ""; });
    const max = el("input", { type: "range", min: 2, max: pessoasMax, step: 1, value: inicial.max || pessoasMax, "aria-label": "Quantas pessoas cabem" });
    const maxTexto = el("span", { class: "valor mono" }, " " + max.value);
    max.addEventListener("input", () => { maxTexto.textContent = " " + max.value; });
    const papo = el("input", { type: "checkbox", checked: inicial.bate_papo !== false, "aria-label": "Bate-papo por texto" });
    const videos = el("input", { type: "checkbox", checked: inicial.videos !== "dono", "aria-label": "Quem entra pode pôr vídeos na tela" });
    const cenario = criar ? await seletorDeCenario(ctx, inicial.cenario || "") : null;
    const corpo = el("div", { class: "ajustes form-sala" },
      el("div", { class: criar ? "grade" : "" },
        el("div", { class: "ajustes" },
          el("label", { class: "lnux-campo" }, el("span", {}, "Nome da sala"), nome),
          el("label", { class: "lnux-campo" }, el("span", {}, "Descrição"), descricao),
          el("div", { class: "lnux-campo" }, el("span", {}, "Quem vê a sala"), visibilidade),
          el("label", { class: "lnux-campo" }, el("span", {}, "Senha (opcional)"), senha),
          tirarSenha ? el("label", { class: "lnux-alternar" }, tirarSenha, "Tirar a senha") : null,
          el("label", { class: "lnux-campo faixa" }, el("span", {}, "Pessoas na sala (no máximo)", maxTexto), max),
          el("label", { class: "lnux-alternar" }, papo, "Bate-papo por texto"),
          el("label", { class: "lnux-alternar", title: "Desligado, só você (quem criou) põe um vídeo (YouTube, Vimeo...) numa tela da sala." }, videos, "Quem entra pode pôr vídeos na tela")),
        cenario ? cenario.elemento : null));
    let resultado = null;
    try {
      const r = await LNUX.dialogo({ titulo: criar ? "Criar uma sala" : "Opções da sala", largo: true, corpo,
        botoes: [{ rotulo: "Cancelar", valor: null }, { rotulo: criar ? "Criar e entrar" : "Salvar", primario: true,
          antes: () => { if (!nome.value.trim()) { LNUX.aviso("Dê um nome para a sala.", "alerta"); nome.focus(); return false; } return true; }, valor: () => "ok" }] });
      if (r === "ok") {
        const opcoes = { nome: nome.value.trim(), descricao: descricao.value.trim(), publica, max: +max.value, bate_papo: papo.checked, videos: videos.checked ? "todos" : "dono" };
        if (criar || senha.value) opcoes.senha = senha.value;
        if (tirarSenha && tirarSenha.checked) opcoes.senha = "";
        resultado = { opcoes, cenario: cenario ? cenario.valor() : null, miniatura: cenario ? await cenario.foto() : null };
      }
    } finally { if (cenario) cenario.destruir(); }
    return resultado;
  };

  /** Só o cenário (para quem criou trocar o de uma sala aberta). Devolve {cenario, miniatura} ou null. */
  C.escolherCenarioDaSala = async function (ctx, inicial = "") {
    const c = await seletorDeCenario(ctx, inicial);
    try {
      const r = await LNUX.dialogo({ titulo: "Trocar o cenário da sala", largo: true, corpo: c.elemento,
        botoes: [{ rotulo: "Cancelar", valor: null }, { rotulo: "Trocar", primario: true, valor: "ok" }] });
      return r === "ok" ? { cenario: c.valor(), miniatura: await c.foto() } : null;
    } finally { c.destruir(); }
  };

  // ── A lista de salas ──────────────────────────────────────────────────

  /**
   * Abre a lista de salas. opcoes: {codigo} (a sala do link, se veio um). ctx (do app):
   *   personagens() → [{id, nome}], nome() e personagem() (os últimos usados), lojaDisponivel,
   *   escolherNaLoja() → id | null, importarPersonagem() → id | null,
   *   entrar(codigo, {nome, personagem, senha}), criar({opcoes, cenario, miniatura}, {nome, personagem}),
   *   cenarios(), arquivoDoCenario(v).
   * Devolve uma Promise que resolve quando a lista fecha (true se entrou numa sala).
   */
  C.abrirSalas = function (ctx, { codigo = "", dentro = null, pagina = false } = {}) {
    let fechar, lista = { salas: [], criar: false, dono: false }, relogio = null, ocupado = false;
    let busca = "", soVagas = false, semSenha = false, ordem = "pessoas";
    const t = (x, v) => (C.t ? C.t(x, v) : x);
    const terminou = new Promise((ok) => (fechar = ok));
    const personagem = el("select", { class: "lnux-selecao", "aria-label": "Sua personagem" });
    const grade = el("div", { class: "loja-grade salas-grade webc-grade", role: "list", id: "salas-lista" });
    const vazio = el("div", { class: "loja-vazio", hidden: true });
    const dono = el("div", { class: "loja-dono", hidden: true });
    const convite = el("div", { class: "salas-convite", hidden: true });
    const codigoCampo = el("input", { class: "lnux-entrada", value: codigo, placeholder: "Tem o link de uma sala privada? Cole aqui", "aria-label": "Link ou código da sala", "data-enter-proprio": "1" });
    const botaoCriar = C.bolhaWebc({ id: "sala-criar", icone: "b-criar", rotulo: "Criar sala", acao: () => criar().catch(LNUX.erro) });
    const contagem = el("p", { class: "fraco pequeno salas-contagem" });
    const barraConta = el("div", { class: "salas-conta" });
    const pedeConta = el("p", { class: "salas-pede-conta", hidden: true }, "Este servidor pede uma conta para jogar: entre na sua ou crie uma.");
    const campoBusca = el("input", { type: "search", class: "webc-busca-campo", placeholder: "pesquisar", "aria-label": "Procurar sala" });
    campoBusca.addEventListener("input", () => { busca = campoBusca.value.trim().toLowerCase(); desenharLista(); });
    const filtro = el("div", { class: "webc-filtro-painel webc-bolha-painel", hidden: true });
    // os painéis das bolinhas: a personagem (e a conta) e o link de uma sala privada
    const painelEu = el("div", { class: "salas-eu webc-bolha-painel", hidden: true });
    const painelLink = el("div", { class: "salas-codigo linha webc-bolha-painel", hidden: true });
    // as bolinhas pretas no alto: pesquisar, o filtro, a personagem, entrar pelo link e criar sala
    const botaoFiltro = C.bolhaWebc({ icone: "b-filtro", rotulo: "Filtro", classe: "webc-filtro", painel: filtro, acao: () => desenharFiltro() });
    const botaoEu = C.bolhaWebc({ id: "sala-personagem", icone: "b-personagem", rotulo: "Sua personagem", painel: painelEu });
    const botaoLink = C.bolhaWebc({ id: "sala-link", icone: "b-link", rotulo: "Entrar pelo link", painel: painelLink, acao: () => { if (!painelLink.hidden) codigoCampo.focus(); } });
    const caixa = el("div", { class: "loja salas webc-loja" + (pagina ? " em-pagina" : ""), role: pagina ? "region" : "dialog", "aria-label": "Salas", "aria-modal": pagina ? undefined : "true" },
      el("header", { class: "loja-topo webc-painel-topo" },
        el("h1", { class: "webc-painel-titulo" }, "SALA"),
        el("span", { class: "webc-espaco" }),
        el("div", { class: "webc-bolhas", role: "toolbar", "aria-label": "Opções das salas" }, C.bolhaBusca(campoBusca, "Pesquisar"), botaoFiltro, botaoEu, botaoLink, botaoCriar),
        pagina ? null : el("button", { class: "lnux-botao icone plano", type: "button", "aria-label": "Fechar a lista de salas", title: "Fechar", html: LNUX.icone("fechar"), onclick: () => sair(false) })),
      filtro, painelEu, painelLink,
      pedeConta, dono, convite,
      grade, vazio, contagem);
    // o nome é dito na tela de entrar (ou é o da conta); aqui, só a personagem com que se entra
    painelEu.append(barraConta, el("label", { class: "lnux-campo" }, el("span", {}, "Sua personagem"), personagem));
    painelLink.append(el("label", { class: "lnux-campo" }, codigoCampo),
      el("button", { class: "lnux-botao primario", type: "button", id: "sala-entrar", onclick: () => { const c = codigoDe(codigoCampo.value); if (!c) { LNUX.aviso("Cole o link (ou o código) da sala.", "alerta"); codigoCampo.focus(); return; } entrarPeloCodigo(c).catch(LNUX.erro); } }, "Entrar pelo link"));
    (dentro || document.body).append(caixa);
    codigoCampo.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); caixa.querySelector("#sala-entrar").click(); } });
    const teclas = (e) => { if (!pagina && e.key === "Escape" && !document.querySelector(".lnux-fundo-modal") && !document.querySelector(".loja:not(.salas)")) { e.preventDefault(); sair(false); } };
    document.addEventListener("keydown", teclas);
    const pararDeOuvir = C.contas ? C.contas.aoMudar(() => desenharConta()) : () => {};
    /** A conta: com a foto e o nome (e o perfil), ou os botões de entrar e de criar. */
    function desenharConta() {
      const eu = C.contas && C.contas.eu, pub = (C.contas && C.contas.publico) || {};
      pedeConta.hidden = !(pub.exigir_conta && !eu);
      if (!pub.contas) { barraConta.replaceChildren(); return; }
      barraConta.replaceChildren(...(eu
        ? [C.fotoDaConta(eu, 38), el("span", { class: "nome-conta" }, eu.nome),
          el("button", { type: "button", class: "lnux-botao", id: "conta-perfil", onclick: () => C.janelaPerfil().catch(LNUX.erro) }, "Meu perfil"),
          el("button", { type: "button", class: "lnux-botao plano", onclick: () => C.contas.sair() }, "Sair da conta")]
        : [el("button", { type: "button", class: "lnux-botao", id: "conta-abrir-entrar", onclick: () => C.janelaConta("entrar") }, "Entrar na conta"),
          el("button", { type: "button", class: "lnux-botao", id: "conta-abrir-criar", onclick: () => C.janelaConta("criar") }, "Criar conta")]));
    }
    /** Antes de entrar ou criar: se o servidor pede conta e a pessoa não entrou, pede para entrar. */
    async function garantirConta() {
      const pub = (C.contas && C.contas.publico) || {};
      if (!pub.exigir_conta || (C.contas && C.contas.eu)) return true;
      return !!(await C.janelaConta("entrar"));
    }
    function sair(entrou) {
      pararDeOuvir();
      clearInterval(relogio);
      document.removeEventListener("keydown", teclas);
      caixa.remove();
      fechar(entrou);
    }
    const codigoDe = (texto) => { const m = String(texto).match(/sala=([a-z0-9]+)/i); return (m ? m[1] : String(texto)).trim().toLowerCase(); };

    async function desenharPersonagens(escolhida) {
      const lista = await ctx.personagens();
      const atual = escolhida !== undefined ? escolhida : ctx.personagem();
      personagem.replaceChildren(el("option", { value: "" }, "Boneco simples (padrão)"), ...lista.map((p) => el("option", { value: p.id }, p.nome)),
        el("option", { value: "@importar" }, "Importar uma personagem (.vrm, ZIP ou avatar do Unity)..."));
      personagem.value = lista.some((p) => p.id === atual) ? atual : "";
    }
    personagem.addEventListener("change", async () => {
      if (personagem.value !== "@importar") return;
      personagem.value = "";
      try { const id = await ctx.importarPersonagem(); if (id) await desenharPersonagens(id); } catch (e) { LNUX.erro(e); }
    });
    /** Quem vai entrar: o nome (obrigatório; com a conta, o dela) e a personagem. */
    async function jogador() {
      let n = (C.nomeDoJogo ? C.nomeDoJogo.atual() : ctx.nome()) || "";
      if (!n.trim()) n = (C.trocarNomeDoJogo && (await C.trocarNomeDoJogo())) || ""; // (veio sem passar pela tela de entrar)
      // sem conta, o nome não pode ser o de uma conta deste servidor (ninguém se passa por outra pessoa, nem pelos títulos dela)
      if (n.trim() && C.contas && !C.contas.eu && !C.contas.souDonoDoServidor() && !(await C.contas.nomeLivre(n.trim())))
        n = (C.trocarNomeDoJogo && (await C.trocarNomeDoJogo({ aviso: "Esse nome é de uma conta deste servidor. Entre na conta ou escolha outro nome." }))) || "";
      if (!n.trim()) return null;
      return { nome: n.trim(), personagem: personagem.value };
    }
    /**
     * O cartão de uma sala, como os da loja: a miniatura ocupa o cartão e o nome fica no canto de baixo, à esquerda; no
     * alto, quantas pessoas, o cadeado (com senha) e "Sua" ou "Cheia". Um clique no cartão entra.
     */
    function cartao(s, destaque) {
      const minha = !!C.Sala.minhas()[s.codigo], cheia = s.pessoas >= s.max, fechada = cheia && !minha;
      const capa = el("div", { class: "capa" }, s.miniatura ? el("img", { src: `/api/sala/${s.codigo}/miniatura?v=${s.miniatura}`, alt: "", loading: "lazy" })
        : el("span", { class: "sem-miniatura", "aria-hidden": "true" }, C.iconeWebc(s.mapa ? "b-mundo" : "b-sala")));
      const selo = minha ? el("span", { class: "selo-novo" }, t("Sua")) : cheia ? el("span", { class: "selo-novo cheia" }, t("Cheia")) : null;
      if (selo) capa.append(selo);
      const detalhes = [s.criador ? t("por {autor}", { autor: s.criador }) : "", s.mapa ? s.mapa.nome : t("chão simples"), s.bate_papo ? "" : t("sem bate-papo"), s.publica ? "" : t("privada")].filter(Boolean).join(" · ");
      const dica = [s.nome, s.descricao, detalhes].filter(Boolean).join("\n");
      return el("article", { class: "cartao-loja cartao-sala webc-item" + (destaque ? " destaque" : "") + (fechada ? " cheia" : ""), role: "listitem", "data-codigo": s.codigo, title: dica },
        capa,
        el("div", { class: "webc-item-numeros" },
          s.senha ? el("span", { class: "webc-chip-cartao selo-cadeado", title: t("Tem senha"), "aria-label": t("Tem senha") }, C.iconeWebc("b-cadeado")) : null,
          el("span", { class: "webc-chip-cartao webc-pessoas", title: t("Pessoas") }, C.iconeWebc("b-pessoas"), el("span", { class: "numero" }, `${s.pessoas}/${s.max}`))),
        el("div", { class: "webc-item-info" }, el("span", { class: "nome", translate: "no" }, s.nome)),
        // o cartão inteiro é o botão de entrar
        el("button", { class: "entrar", type: "button", "data-ctx": "sala", disabled: fechada, "aria-label": fechada ? t("{nome}: cheia", { nome: s.nome }) : t("Entrar na sala {nome}", { nome: s.nome }),
          onclick: () => entrarNa(s).catch(LNUX.erro) }, el("span", { class: "entrar-texto" }, fechada ? t("Cheia") : t("Entrar"))));
    }
    /** A lista com a busca e o filtro (com vagas, sem senha, a ordem). */
    function filtradas() {
      const por = { pessoas: (a, b) => b.pessoas - a.pessoas || b.criada - a.criada, novas: (a, b) => b.criada - a.criada, nome: (a, b) => a.nome.localeCompare(b.nome) }[ordem];
      return lista.salas.filter((s) => (!soVagas || s.pessoas < s.max) && (!semSenha || !s.senha) &&
        (!busca || [s.nome, s.descricao, s.criador, s.mapa && s.mapa.nome].filter(Boolean).join(" ").toLowerCase().includes(busca))).sort(por);
    }
    function desenharLista() {
      const l = filtradas();
      grade.replaceChildren(...l.map((s) => cartao(s)));
      vazio.hidden = !!l.length;
      vazio.replaceChildren(el("p", { style: { margin: 0 } }, lista.salas.length ? "Nenhuma sala com esse filtro." : "Nenhuma sala pública aberta agora."),
        el("p", { class: "fraco", style: { margin: 0 } }, lista.criar ? "Crie a sua no ＋ do alto (Criar sala)." : "Peça o link de uma sala a quem criou."));
    }
    function desenharFiltro() {
      if (filtro.hidden) return;
      const marca = (rotulo, valor, mudar) => { const c = el("input", { type: "checkbox", checked: valor }); c.addEventListener("change", () => { mudar(c.checked); desenharLista(); }); return el("label", { class: "lnux-alternar" }, c, rotulo); };
      const opcao = (v, r) => el("button", { type: "button", class: "webc-chip" + (ordem === v ? " ativo" : ""), "data-ordem": v, onclick: () => { ordem = v; desenharFiltro(); desenharLista(); } }, r);
      filtro.replaceChildren(
        el("div", { class: "webc-filtro-linha" }, marca("Só com vagas", soVagas, (v) => { soVagas = v; }), marca("Sem senha", semSenha, (v) => { semSenha = v; })),
        el("div", { class: "webc-filtro-linha" }, el("span", { class: "fraco pequeno" }, "Ordenar:"), opcao("pessoas", "Mais pessoas"), opcao("novas", "Mais novas"), opcao("nome", "Nome")));
    }
    async function atualizar() {
      if (ocupado) return;
      ocupado = true;
      try {
        lista = await C.Sala.lista();
        desenharLista();
        botaoCriar.hidden = !lista.criar;
        contagem.textContent = t("{n} de {max} salas abertas", { n: lista.abertas, max: lista.maximo });
        desenharDono();
      } finally { ocupado = false; }
    }
    function desenharDono() {
      dono.hidden = !lista.dono;
      if (!lista.dono || dono.firstChild) return;
      const caixaCriar = el("input", { type: "checkbox", checked: lista.visitantes_criam });
      caixaCriar.addEventListener("change", async () => {
        try { const r = await C.Sala.ajustar({ visitantes_criam: caixaCriar.checked }); LNUX.aviso(r.visitantes_criam ? "Quem entra pelo link pode criar salas." : "Só você cria salas agora.", "ok"); }
        catch (e) { caixaCriar.checked = !caixaCriar.checked; LNUX.erro(e); }
      });
      dono.replaceChildren(...LNUX.filhos(
        el("label", { class: "lnux-alternar" }, caixaCriar, "Deixar quem entra pelo link criar salas"),
        C.janelaContasDono ? el("button", { type: "button", class: "lnux-botao", id: "contas-dono", onclick: () => C.janelaContasDono().then(() => desenharConta()).catch(LNUX.erro) }, "Contas e e-mail...") : null));
    }
    /** A sala que veio no link aparece em destaque, em cima da lista (mesmo se for privada). */
    async function mostrarConvite(c) {
      try {
        const s = await C.Sala.consultar(c);
        convite.hidden = false;
        convite.replaceChildren(el("div", { class: "lnux-rotulo" }, "A sala do seu link"), el("div", { class: "salas-grade webc-grade" }, cartao(s, true)));
      } catch (e) {
        convite.hidden = false;
        convite.replaceChildren(el("p", { class: "fraco", style: { margin: 0 } }, "A sala do seu link não está mais aberta (quem criou fechou, ou o servidor foi reiniciado). Veja as outras abaixo."));
      }
    }
    async function entrarPeloCodigo(c) {
      let s;
      try { s = await C.Sala.consultar(c); } catch (e) { throw e.status === 404 ? new Error("Essa sala não existe mais (ou o código está errado).") : e; }
      return entrarNa(s);
    }
    async function entrarNa(s) {
      if (!(await garantirConta())) return;
      const j = await jogador();
      if (!j) return;
      let senha = "";
      for (let tentativa = 0; tentativa < 5; tentativa++) {
        try {
          await ctx.entrar(s.codigo, { ...j, senha }, s.nome);
          sair(true);
          return;
        } catch (e) {
          if (e.status === 401 && C.contas && !C.contas.eu) { if (await C.janelaConta("entrar")) continue; return; }
          if (e.status === 409 && e.campo === "nome" && C.trocarNomeDoJogo) { const n = await C.trocarNomeDoJogo({ aviso: e.message }); if (!n) return; j.nome = n; continue; }
          if (!e.senha) throw e;
          const campo = el("input", { class: "lnux-entrada", type: "password", "aria-label": "Senha", autocomplete: "off" });
          const r = await LNUX.dialogo({ titulo: `Senha de "${s.nome}"`, corpo: el("div", { class: "ajustes" }, tentativa ? el("p", { style: { margin: 0, color: "var(--perigo)" } }, "Senha errada. Tente de novo.") : null,
            el("label", { class: "lnux-campo" }, el("span", {}, "Esta sala tem senha"), campo)), aoAbrir: () => campo.focus(),
            botoes: [{ rotulo: "Cancelar", valor: null }, { rotulo: "Entrar na sala", primario: true, valor: () => campo.value }] });
          if (r === null || r === undefined) return;
          senha = r;
        }
      }
    }
    async function criar() {
      if (!(await garantirConta())) return;
      const j = await jogador();
      if (!j) return;
      const f = await C.formularioDeSala(ctx, { inicial: { nome: `Sala de ${j.nome}` }, pessoasMax: lista.pessoas_max || 16 });
      if (!f) return;
      await ctx.criar(f, j);
      sair(true);
    }
    desenharPersonagens().catch(LNUX.erro);
    if (C.contas) C.contas.atualizarPublico().then(() => C.contas.carregar()).then(desenharConta).catch(() => desenharConta());
    atualizar().catch(LNUX.erro);
    if (codigo) mostrarConvite(codigoDe(codigo));
    relogio = setInterval(() => atualizar().catch(() => {}), 4000);
    return Object.assign(terminou, { fechar: () => sair(false), elemento: caixa, atualizar });
  };
})();
