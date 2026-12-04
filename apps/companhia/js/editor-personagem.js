/*
 * WEBC — o EDITOR DE PERSONAGEM: trocar de avatar e escolher o que ele veste, no mesmo jeito da página Conversão.
 *
 *   ┌ EDITOR DE PERSONAGEM ──────────────────────────────────────┐
 *   │ ┌──────────── prévia 3D ───────────┐  [personagem ▾]        │
 *   │ │ (o avatar como vai ficar,        │  [versão ▾]            │
 *   │ │  arraste para girar)             │  ┌ roupa ┐ ┌ cabelo ┐  │
 *   │ │                                  │  ┌ rosto ┐ ┌ acess. ┐  │
 *   │ └──────────────────────────────────┘  [restaurar] [salvar]  │
 *   └──────────────────────────────────────────────────────────────┘
 * Um avatar convertido do Unity costuma trazer tudo o que o autor fez: vários cabelos, roupas e acessórios. Cada parte
 * abre um painel (com o X para voltar) com as peças dela: ligar e desligar, e trocar a textura (as outras cores e
 * tons de pele que vieram no pacote, ou uma imagem) e ajustar o tamanho, a folga e o lugar (uma roupa que entra no
 * corpo). A prévia muda na hora; "Salvar" vale para a personagem (e para
 * quem a vê na sala). As peças que o autor deixou desligadas no Unity começam escondidas (js/avatar.js guarda quais).
 * As peças: C.pecasDoModelo (js/vrm.js). Quem lê e grava a personagem: o app, pelo ctx (listar, atualId, ler, salvar,
 * usar, adicionarVersao, guardarTexturas).
 *
 * C.abrirEditorPersonagem(lugar, ctx, {id}) → {fechar}
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const { el } = LNUX;
  const t = (s, v) => C.t(s, v);

  const ICONES = {
    roupa: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M23 6h18c0 5-4 9-9 9s-9-4-9-9Zm-4 1 4-1c1 7 5 12 9 12s8-5 9-12l4 1 15 9-6 13-7-4v34H17V24l-7 4-6-13Z"/></svg>',
    cabelo: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M32 4C17 4 8 15 8 29c0 10 2 20 4 29h9c-3-8-4-16-4-23 6-1 12-5 15-11 3 6 9 10 15 11 0 7-1 15-4 23h9c2-9 4-19 4-29C56 15 47 4 32 4Z"/></svg>',
    rosto: '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" aria-hidden="true"><circle cx="32" cy="32" r="25"/><circle cx="23" cy="27" r="2.5" fill="currentColor"/><circle cx="41" cy="27" r="2.5" fill="currentColor"/><path d="M22 41c6 6 14 6 20 0"/></svg>',
    acessorio: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M32 4 39 21 57 23 43 35 47 53 32 44 17 53 21 35 7 23 25 21Z"/></svg>',
    corpo: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><circle cx="32" cy="9" r="7"/><path d="M22 19h20a4 4 0 0 1 4 4v19a2.5 2.5 0 0 1-5 0V26h-1v33a3 3 0 0 1-6 0V41h-4v18a3 3 0 0 1-6 0V26h-1v16a2.5 2.5 0 0 1-5 0V23a4 4 0 0 1 4-4Z"/></svg>',
    outros: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M8 20 32 8l24 12-24 12Zm0 6 22 11v21L8 47Zm48 0v21L34 58V37Z"/></svg>',
    fechar: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };
  const NOMES = { roupa: "roupa", cabelo: "cabelo", rosto: "olhos e rosto", acessorio: "acessórios", corpo: "corpo", outros: "outras peças" };
  const svg = (k) => { const s = el("span", { class: "conversao-icone" }); s.innerHTML = ICONES[k] || ICONES.outros; return s; };
  /** "HAIR_SHORT_PIGTAILS" → "Hair short pigtails"; "Tops_01_CLOTH" → "Tops 01 CLOTH". */
  const nomeBonito = (n) => { const x = String(n).replace(/[_]+/g, " ").replace(/\s+/g, " ").trim(); return x === x.toUpperCase() ? x.charAt(0) + x.slice(1).toLowerCase() : x; };

  C.abrirEditorPersonagem = function (lugar, ctx, { id = "" } = {}) {
    const vazio = el("div", { class: "conversao-vazio" }, el("b", {}, t("Carregando o avatar...")));
    const quadro = el("div", { class: "conversao-previa", "aria-label": t("Prévia 3D") }, vazio);
    const lado = el("div", { class: "conversao-lado" });
    const caixa = el("section", { class: "webc-painel webc-loja conversao editor-personagem", "aria-label": t("Editor de personagem") },
      el("header", { class: "webc-painel-topo" }, el("h1", { class: "webc-painel-titulo" }, t("EDITOR DE PERSONAGEM"))),
      el("div", { class: "conversao-corpo" }, quadro, lado));
    lugar.append(caixa);
    const previa = new C.PreviaConversao(quadro);
    let fechado = false;
    // o que está sendo editado: a personagem, a versão (roupa = um .vrm), as peças escondidas e as texturas trocadas
    let p = null, roupa = null, pecas = [], texturaveis = new Map(), ocultas = new Set(), texturas = {}, shaders = {}, ajustes = {}, biblioteca = [], mudou = false, carregando = 0;
    const cena = () => previa.gltf && previa.gltf.scene;
    const variacoes = () => (p && p.variacoes) || [];

    function mensagem(texto) { vazio.replaceChildren(el("b", {}, texto)); vazio.hidden = false; }

    async function escolherPersonagem(novoId) {
      const meu = ++carregando;
      p = null; pecas = []; mudou = false;
      lado.replaceChildren(el("p", { class: "fraco" }, t("Carregando...")));
      previa.limpar();
      mensagem(t("Carregando o avatar..."));
      const lista = await ctx.listar();
      const alvo = novoId || ctx.atualId() || (lista[0] && lista[0].id) || "";
      if (!alvo) { mensagem(t("Nenhuma personagem ainda")); principal(lista); return; }
      const lida = await ctx.ler(alvo);
      if (meu !== carregando || fechado) return;
      p = lida;
      if (!p) { mensagem(t("Essa personagem não está mais guardada.")); principal(lista); return; }
      if (p.tipo !== "vrm") { mensagem(t("O editor é para avatares 3D (.vrm). Nos modelos Live2D, as roupas ficam em Personagem › Roupas (Live2D).")); principal(lista); return; }
      await escolherVersao(p.roupaAtual, lista);
    }
    async function escolherVersao(roupaId, lista) {
      const meu = ++carregando;
      roupa = p.roupas.find((r) => r.id === roupaId) || p.roupas[0];
      mensagem(t("Carregando o avatar..."));
      try { await previa.mostrar(roupa.blob, { vrm: true }); }
      catch (e) { if (meu === carregando) { mensagem(t("Não consegui abrir este avatar.")); LNUX.erro(e); } return; }
      if (meu !== carregando || fechado) return;
      vazio.hidden = true;
      pecas = C.pecasDoModelo(previa.gltf);
      texturaveis = C.texturaveisDoModelo(previa.gltf, pecas);
      ocultas = C.ocultasAoAbrir(pecas, roupa);
      texturas = { ...(roupa.texturas || {}) };
      for (const pc of pecas) C.mostrarPecaEm(pc, !ocultas.has(pc.nome));
      // o tamanho e o lugar de cada peça (Ajustar ao corpo)
      ajustes = { ...(roupa.ajustesPecas || {}) };
      C.ajustarPecasEm(pecas, ajustes, cena());
      for (const [n, blob] of Object.entries(texturas)) { const a = texturaveis.get(n); if (a) await C.trocarTexturaEm(a, blob).catch(() => {}); }
      // os efeitos de shader guardados (js/efeitos.js) e os shaders da biblioteca (para escolher)
      shaders = { ...(roupa.shaders || {}) };
      if (C.efeitos) { await C.efeitos.preparar(shaders); C.efeitos.aplicarTodos(cena(), texturaveis, shaders); }
      biblioteca = C.shaders ? await C.shaders.lista() : [];
      mudou = false;
      principal(lista || (await ctx.listar()));
    }

    /** A tela de começo: a personagem, a versão, as partes (botões) e salvar. */
    function principal(lista) {
      const selPersonagem = el("select", { class: "lnux-selecao", id: "editor-personagem", "aria-label": t("Personagem") },
        lista.map((x) => el("option", { value: x.id, selected: p && x.id === p.id }, x.nome)));
      selPersonagem.addEventListener("change", async () => {
        if (mudou && !(await LNUX.confirmar(t("Trocar sem salvar?"), t("As mudanças nas peças desta personagem não foram salvas."), { rotulo: t("Trocar") }))) { selPersonagem.value = p.id; return; }
        escolherPersonagem(selPersonagem.value).catch(LNUX.erro);
      });
      const usando = p && ctx.atualId() === p.id;
      const linhas = [el("div", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Personagem")), selPersonagem,
        p && !usando ? el("button", { type: "button", class: "lnux-botao", id: "editor-usar", onclick: () => usar().catch(LNUX.erro) }, t("Usar esta personagem")) : null)];
      if (p && p.tipo === "vrm") {
        const selVersao = el("select", { class: "lnux-selecao", id: "editor-versao", "aria-label": t("Versão") }, p.roupas.map((r) => el("option", { value: r.id, selected: r === roupa }, r.nome)));
        selVersao.addEventListener("change", () => escolherVersao(selVersao.value, lista).catch(LNUX.erro));
        linhas.push(el("div", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Versão (cada uma é um .vrm da personagem)")),
          el("div", { class: "conversao-arquivo" }, selVersao, el("button", { type: "button", class: "lnux-botao", onclick: async () => { if (await ctx.adicionarVersao(p)) escolherVersao(roupa.id, lista).catch(LNUX.erro); } }, t("Adicionar .vrm...")))));
      }
      const porCategoria = new Map();
      for (const pc of pecas) { if (!porCategoria.has(pc.categoria)) porCategoria.set(pc.categoria, []); porCategoria.get(pc.categoria).push(pc); }
      const botoes = C.CATEGORIAS_DE_PECA.filter((c) => porCategoria.has(c)).map((c) => {
        const l = porCategoria.get(c), vis = l.filter((x) => !ocultas.has(x.nome)).length;
        return el("button", { type: "button", class: "conversao-escolha editor-categoria", "data-categoria": c, onclick: () => painel(c) },
          svg(c), el("span", {}, t(NOMES[c])), el("small", { class: "editor-contagem" }, t("{v} de {n}", { v: vis, n: l.length })));
      });
      lado.replaceChildren(...[
        el("div", { class: "conversao-linhas" }, ...linhas),
        p && p.tipo === "vrm" ? (botoes.length ? el("div", { class: "editor-categorias" }, ...botoes)
          : el("div", { class: "conversao-linha" }, el("span", {}, t("Este avatar não tem peças separadas.")))) : null,
        p && p.tipo === "vrm" ? el("div", { class: "conversao-acoes editor-acoes" },
          el("button", { type: "button", class: "lnux-botao", id: "editor-restaurar", onclick: () => restaurar() }, t("Restaurar o padrão")),
          el("button", { type: "button", class: "lnux-botao primario", id: "editor-salvar", onclick: () => salvar().catch(LNUX.erro) }, mudou ? t("Salvar") : t("Salvo"))) : null].filter(Boolean));
    }

    /** O painel de uma parte (cabelo, roupa...): as peças, com ligar/desligar e a textura. */
    function painel(cat) {
      const lista = pecas.filter((x) => x.categoria === cat);
      const opcoesTextura = [["", t("Textura original")], ["arquivo", t("Escolher imagem...")],
        ...variacoes().flatMap((v, i) => Object.keys(v.imagens).map((n) => [`v:${i}:${n}`, `${v.nome} / ${n}`]))];
      const seletorTextura = (nome, rotulo) => {
        const sel = el("select", { class: "lnux-selecao", "aria-label": t("Textura de {p}", { p: rotulo }) }, opcoesTextura.map(([v, n]) => el("option", { value: v }, n)));
        if (texturas[nome]) sel.prepend(el("option", { value: "manter", selected: true }, t("Textura trocada")));
        sel.addEventListener("change", async () => {
          try {
            const alvo = texturaveis.get(nome);
            if (!alvo || sel.value === "manter") return;
            let blob = null;
            if (sel.value === "arquivo") { const [a] = await LNUX.arquivos.abrir({ titulo: t("Textura para {p}", { p: rotulo }), aceitar: "image/*" }); if (!a) return; blob = await a.blob(); }
            else if (sel.value.startsWith("v:")) { const [, i, ...n] = sel.value.split(":"); blob = variacoes()[+i].imagens[n.join(":")]; }
            if (C.efeitos && shaders[nome]) C.efeitos.voltar(cena(), alvo);
            if (blob) { await C.trocarTexturaEm(alvo, blob); texturas[nome] = blob; }
            else { C.voltarTexturaEm(alvo); delete texturas[nome]; }
            if (C.efeitos && shaders[nome]) C.efeitos.aplicar(cena(), alvo, shaders[nome]); // (o efeito pega a textura nova)
            marcar();
          } catch (e) { LNUX.erro(e); }
        });
        return sel;
      };
      // o shader: os efeitos (desenho, látex, cristal...) e os shaders carregados na biblioteca
      const nomeEfeito = (id) => {
        if (String(id).startsWith("unity:")) { const k = id.slice(6).split("|")[0], b = biblioteca.find((x) => C.shaderUnity.chaveDe(x) === k); return t("{nome} (o código)", { nome: b ? C.shaders.nomeCurto(b.nome) : t("shader") }); }
        return t((C.efeitos.LISTA.find(([v]) => v === id) || [, id])[1]);
      };
      const opcoesShader = () => [...C.efeitos.LISTA.map(([v, n]) => [v, t(n)]),
        ...biblioteca.flatMap((b, i) => [[`lib:${i}`, t("Da biblioteca: {nome} ({efeito})", { nome: C.shaders.nomeCurto(b.nome), efeito: nomeEfeito(C.efeitos.efeitoDaBiblioteca(b)) || t("não reconhecido") })],
          ...(b.codigo && C.shaderUnity ? [[`unity:${C.shaderUnity.chaveDe(b)}|${C.efeitos.efeitoDaBiblioteca(b)}`, t("Da biblioteca: {nome} — rodar o código do shader", { nome: C.shaders.nomeCurto(b.nome) })]] : [])])];
      /** Rodar o código: traduz, confere na placa de vídeo e, se não der, fica o efeito parecido (avisando por quê). */
      async function idQueRoda(valor) {
        const [chave, reserva] = valor.slice(6).split("|");
        await C.shaderUnity.preparar([valor]);
        const tr = C.shaderUnity.cache.get(chave);
        let erro = !tr ? t("o shader não tem o código guardado") : !tr.ok ? tr.erro : "";
        if (!erro) { const m = C.shaderUnity.criarMaterial(tr, null); erro = C.shaderUnity.validar(m, previa.render); m.dispose(); }
        if (!erro) return valor;
        C.shaderUnity.cache.set(chave, { ok: false, erro });
        LNUX.aviso(t("O código desse shader não roda no navegador ({erro}). Ficou o efeito parecido: {efeito}.", { erro: String(erro).slice(0, 140), efeito: nomeEfeito(reserva) || t("o do arquivo") }), "alerta", 10000);
        return reserva || "";
      }
      const escolherShader = async (nome, valor) => {
        const alvo = texturaveis.get(nome);
        if (!alvo || !C.efeitos) return "";
        let id = valor.startsWith("lib:") ? C.efeitos.efeitoDaBiblioteca(biblioteca[+valor.slice(4)]) : valor;
        if (id.startsWith("unity:")) id = await idQueRoda(id);
        C.efeitos.aplicar(cena(), alvo, id);
        if (id) shaders[nome] = id; else delete shaders[nome];
        marcar();
        return id;
      };
      const seletorShader = (nome, rotulo) => {
        const sel = el("select", { class: "lnux-selecao editor-shader", "data-alvo": nome, "aria-label": t("Shader de {p}", { p: rotulo }) }, opcoesShader().map(([v, n]) => el("option", { value: v, selected: v === (shaders[nome] || "") }, n)));
        sel.addEventListener("change", () => { escolherShader(nome, sel.value).then((id) => { if (id !== sel.value && !sel.value.startsWith("lib:")) sel.value = id; }).catch(LNUX.erro); });
        return sel;
      };
      /** Ajustar ao corpo: o tamanho, a folga (afasta do corpo) e o lugar da peça, com a prévia na hora. */
      const CONTROLES = [
        ["escala", t("Tamanho"), 70, 140, 1, 100, "%", (v) => v / 100, (a) => Math.round(a * 100)],
        ["folga", t("Folga (afasta do corpo)"), -20, 50, 1, 1000, " mm", (v) => v / 1000, (a) => Math.round(a * 1000)],
        ["y", t("Altura"), -20, 20, 0.5, 100, " cm", (v) => v / 100, (a) => Math.round(a * 200) / 2],
        ["z", t("Frente / trás"), -20, 20, 0.5, 100, " cm", (v) => v / 100, (a) => Math.round(a * 200) / 2],
        ["x", t("Lados"), -20, 20, 0.5, 100, " cm", (v) => v / 100, (a) => Math.round(a * 200) / 2],
      ];
      const ajusteDe = (nome) => ({ escala: 1, folga: 0, x: 0, y: 0, z: 0, ...(ajustes[nome] || {}) });
      const controlesDeAjuste = (pc) => {
        const saidas = [], entradas = [];
        const aplicar = () => {
          const a = C.limparAjustePeca(ajusteDe(pc.nome));
          if (a) ajustes[pc.nome] = a; else delete ajustes[pc.nome];
          C.ajustarPecaEm(pc, a, cena());
          marcar();
        };
        const linhasAjuste = CONTROLES.map(([chave, rotulo, min, max, passo, , unidade, deValor, paraValor]) => {
          const atual = paraValor(ajusteDe(pc.nome)[chave]);
          const saida = el("output", { class: "editor-ajuste-valor" }, (chave === "escala" ? "" : atual > 0 ? "+" : "") + atual + unidade);
          const i = el("input", { type: "range", min, max, step: passo, value: atual, "data-ajuste": chave, "data-ajuste-peca": pc.nome, "aria-label": t("{o} de {p}", { o: rotulo, p: nomeBonito(pc.nome) }) });
          i.addEventListener("input", () => {
            const v = +i.value;
            ajustes[pc.nome] = { ...ajusteDe(pc.nome), [chave]: deValor(v) };
            saida.textContent = (chave === "escala" ? "" : v > 0 ? "+" : "") + v + unidade;
            aplicar();
          });
          saidas.push(saida); entradas.push(i);
          return el("label", { class: "editor-ajuste" }, el("small", {}, rotulo), i, saida);
        });
        const zerar = el("button", { type: "button", class: "lnux-botao pequeno", onclick: () => {
          delete ajustes[pc.nome];
          CONTROLES.forEach(([chave, , , , , , unidade, , paraValor], k) => { const v = paraValor(chave === "escala" ? 1 : 0); entradas[k].value = v; saidas[k].textContent = v + unidade; });
          C.ajustarPecaEm(pc, null, cena());
          marcar();
        } }, t("Voltar ao original"));
        return el("details", { class: "editor-texturas editor-ajustes" },
          el("summary", {}, t("Tamanho e lugar"), ajustes[pc.nome] ? el("span", { class: "editor-tem-efeito" }, " · " + t("ajustada")) : null),
          ...linhasAjuste, el("div", { class: "conversao-acoes" }, zerar));
      };
      const linhas = lista.map((pc) => {
        const c = el("input", { type: "checkbox", checked: !ocultas.has(pc.nome), "data-peca": pc.nome });
        c.addEventListener("change", () => { c.checked ? ocultas.delete(pc.nome) : ocultas.add(pc.nome); C.mostrarPecaEm(pc, c.checked); marcar(); });
        // a textura: uma por material da peça (o corpo tem a pele, o rosto, as unhas...)
        const mats = pc.malhas ? [...new Set(pc.materiais.map((m) => C.nomePeca(m.name)).filter(Boolean))] : [pc.nome];
        const texturasDaPeca = mats.map((m) => el("div", { class: "editor-material" },
          mats.length > 1 ? el("small", { class: "editor-material-nome" }, nomeBonito(m)) : null,
          el("label", { class: "editor-textura" }, el("small", {}, t("Textura")), seletorTextura(m, mats.length > 1 ? nomeBonito(m) : nomeBonito(pc.nome))),
          el("label", { class: "editor-textura" }, el("small", {}, t("Shader")), seletorShader(m, mats.length > 1 ? nomeBonito(m) : nomeBonito(pc.nome)))));
        const comEfeito = mats.some((m) => shaders[m]);
        return el("div", { class: "conversao-linha editor-peca" + (pc.padraoOculta ? " padrao-oculta" : "") },
          el("label", { class: "conversao-alternar" }, c, el("span", {}, el("b", {}, nomeBonito(pc.nome)),
            pc.padraoOculta ? el("small", {}, t("desligada pelo autor")) : null)),
          el("details", { class: "editor-texturas" }, el("summary", {}, t("Textura e shader"), comEfeito ? el("span", { class: "editor-tem-efeito" }, " · " + mats.filter((m) => shaders[m]).map((m) => nomeEfeito(shaders[m]).split(" (")[0]).join(", ")) : null), ...texturasDaPeca),
          cat === "rosto" ? null : controlesDeAjuste(pc));
      });
      const todas = (v) => { for (const pc of lista) { v ? ocultas.delete(pc.nome) : ocultas.add(pc.nome); C.mostrarPecaEm(pc, v); } marcar(); painel(cat); };
      // o mesmo shader em todas as peças desta parte
      const nomesDaParte = lista.flatMap((pc) => (pc.malhas ? [...new Set(pc.materiais.map((m) => C.nomePeca(m.name)).filter(Boolean))] : [pc.nome]));
      const emTodas = el("select", { class: "lnux-selecao", id: "editor-shader-todas", "aria-label": t("Shader em todas as peças") }, el("option", { value: "-" }, t("Shader em todas as peças...")), ...opcoesShader().map(([v, n]) => el("option", { value: v }, n)));
      emTodas.addEventListener("change", async () => { if (emTodas.value === "-") return; try { for (const n of nomesDaParte) await escolherShader(n, emTodas.value); } catch (e) { LNUX.erro(e); } painel(cat); });
      lado.replaceChildren(el("div", { class: "conversao-painel", "data-categoria": cat },
        el("header", { class: "conversao-painel-topo" }, svg(cat), el("h2", {}, t(NOMES[cat])),
          el("button", { type: "button", class: "conversao-fechar", "aria-label": t("Fechar"), title: t("Fechar"), onclick: () => ctx.listar().then(principal) }, svg("fechar"))),
        el("div", { class: "conversao-acoes" },
          el("button", { type: "button", class: "lnux-botao pequeno", onclick: () => todas(true) }, t("Mostrar todas")),
          el("button", { type: "button", class: "lnux-botao pequeno", onclick: () => todas(false) }, t("Esconder todas"))),
        el("label", { class: "conversao-linha editor-shader-linha" }, el("span", { class: "conversao-rotulo" }, t("Shader")), emTodas,
          ctx.abrirShaders ? el("button", { type: "button", class: "lnux-botao pequeno", onclick: async () => { await ctx.abrirShaders(); biblioteca = await C.shaders.lista(); painel(cat); } }, t("Biblioteca de shaders...")) : null),
        el("div", { class: "conversao-linhas" }, ...linhas),
        cat === "cabelo" || cat === "roupa" ? el("p", { class: "editor-dica" }, t("Esconder uma peça pode mostrar o corpo sem acabamento embaixo dela.")) : null,
        cat === "rosto" ? null : el("p", { class: "editor-dica" }, t("Uma peça entrando no corpo? Abra \"Tamanho e lugar\" e aumente a folga ou o tamanho.")),
        el("div", { class: "conversao-acoes" },
          variacoes().length ? null : el("button", { type: "button", class: "lnux-botao", onclick: async () => { if (await ctx.guardarTexturas(p)) painel(cat); } }, t("Guardar texturas para trocar (ZIP ou imagens)...")),
          el("button", { type: "button", class: "lnux-botao primario", onclick: () => salvar().then(() => painel(cat)).catch(LNUX.erro) }, t("Salvar")))));
    }

    function marcar() { mudou = true; const b = lado.querySelector("#editor-salvar"); if (b) b.textContent = t("Salvar"); }
    function restaurar() {
      ocultas = new Set(pecas.filter((x) => x.padraoOculta).map((x) => x.nome));
      for (const pc of pecas) C.mostrarPecaEm(pc, !ocultas.has(pc.nome));
      if (C.efeitos) for (const n of Object.keys(shaders)) { const a = texturaveis.get(n); if (a) C.efeitos.voltar(cena(), a); }
      shaders = {};
      for (const n of Object.keys(texturas)) { const a = texturaveis.get(n); if (a) C.voltarTexturaEm(a); }
      texturas = {};
      ajustes = {};
      C.ajustarPecasEm(pecas, ajustes, cena());
      marcar();
      ctx.listar().then(principal);
    }
    async function salvar() {
      if (!p || !roupa) return;
      roupa.ocultas = [...ocultas];
      roupa.pecasEscolhidas = true; // (daqui em diante vale o que a pessoa escolheu, não o padrão do autor)
      roupa.texturas = { ...texturas };
      roupa.shaders = { ...shaders };
      roupa.ajustesPecas = Object.fromEntries(Object.entries(ajustes).map(([n, a]) => [n, C.limparAjustePeca(a)]).filter(([, a]) => a));
      const trocouVersao = p.roupaAtual !== roupa.id;
      p.roupaAtual = roupa.id;
      await ctx.salvar(p, { trocouVersao });
      mudou = false;
      const b = lado.querySelector("#editor-salvar");
      if (b) b.textContent = t("Salvo");
      LNUX.aviso(t("{nome} salva.", { nome: (p.perfil && p.perfil.nome) || p.nome }), "ok");
    }
    async function usar() {
      if (mudou) await salvar();
      await ctx.usar(p.id);
      principal(await ctx.listar());
    }

    caixa.editor = { pecas: () => pecas, ocultas: () => [...ocultas], personagem: () => p, roupa: () => roupa, shaders: () => ({ ...shaders }), ajustes: () => ({ ...ajustes }), cena }; // (para os testes)
    escolherPersonagem(id).catch((e) => { LNUX.erro(e); mensagem(t("Não consegui abrir este avatar.")); });
    return { fechar() { if (fechado) return; fechado = true; previa.fechar(); } };
  };
})();
