/*
 * WEBC — a página CONVERSÃO do site: o único lugar onde avatares e mapas de outros programas viram os do WEBC.
 *
 *   ┌ CONVERSÃO ───────────────────────────────────────────────┐
 *   │ ┌──────────── prévia 3D ───────────┐  ┌ converter avatar ┐ │
 *   │ │ (o avatar ou o mapa convertido,  │  └──────────────────┘ │
 *   │ │  arraste para girar, a rodinha   │  ┌ converter mapa   ┐ │
 *   │ │  aproxima)                       │  └──────────────────┘ │
 *   │ └──────────────────────────────────┘                       │
 *   └──────────────────────────────────────────────────────────────┘
 * Um dos botões abre o painel (com o X para voltar): o arquivo, a resolução e o formato das texturas, a ajuda da IA
 * e, no avatar, os ossos e os shaders. Convertido, a prévia mostra o resultado e o painel diz o que foi feito, com
 * "Baixar" (.vrm ou .glb) e "Usar" (vira a personagem, ou vai para Movimento › Cenário).
 * Os outros dois botões: "converter roupa" (js/conversor-roupa.js) e "PC → Meta Quest" (js/quest.js: deixa um .vrm leve
 * para o óculos, com a tabela antes → depois da classificação do Quest).
 * Quem converte de verdade: js/avatar.js e js/conversor.js (pelo ctx que o app passa: converterAvatar, usarAvatar,
 * converterMapa, usarMapa, abrirShaders).
 *
 * C.abrirConversao(lugar, ctx, {tipo}) → {fechar}
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const { el } = LNUX;
  const t = (s, v) => C.t(s, v);

  const ICONES = {
    avatar: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><circle cx="32" cy="9" r="7"/><path d="M22 19h20a4 4 0 0 1 4 4v19a2.5 2.5 0 0 1-5 0V26h-1v33a3 3 0 0 1-6 0V41h-4v18a3 3 0 0 1-6 0V26h-1v16a2.5 2.5 0 0 1-5 0V23a4 4 0 0 1 4-4Z"/></svg>',
    mapa: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M32 6 4 30h8v26h14V40h12v16h14V30h8L46 18V8h-6v5Z"/></svg>',
    roupa: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M23 6h18c0 5-4 9-9 9s-9-4-9-9Zm-4 1 4-1c1 7 5 12 9 12s8-5 9-12l4 1 15 9-6 13-7-4v34H17V24l-7 4-6-13Z"/></svg>',
    quest: '<svg viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M12 18h40a8 8 0 0 1 8 8v14a8 8 0 0 1-8 8h-9a6 6 0 0 1-5-3l-3-5a3.5 3.5 0 0 0-6 0l-3 5a6 6 0 0 1-5 3h-9a8 8 0 0 1-8-8V26a8 8 0 0 1 8-8Zm4 9a6 6 0 1 0 0 12 6 6 0 0 0 0-12Zm32 0a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM20 10h24l3 6H17Z"/></svg>',
    fechar: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  };
  const svg = (k) => { const s = el("span", { class: "conversao-icone" }); s.innerHTML = ICONES[k]; return s; };

  /** A prévia 3D (o quadro azul): um .vrm ou um .glb, girando com o arraste e aproximando com a rodinha. */
  class Previa {
    constructor(lugar) {
      const T = window.THREE;
      this.lugar = lugar;
      this.render = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      this.render.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      this.render.outputColorSpace = T.SRGBColorSpace;
      this.render.domElement.className = "conversao-canvas";
      lugar.append(this.render.domElement);
      this.cena = new T.Scene();
      this.cena.add(new T.HemisphereLight(0xffffff, 0x445566, 2.2));
      const sol = new T.DirectionalLight(0xffffff, 2.2);
      sol.position.set(2, 4, 3);
      this.cena.add(sol);
      this.camera = new T.PerspectiveCamera(35, 1, 0.01, 5000);
      this.orbita = { alvo: new T.Vector3(0, 1, 0), dist: 4, giro: 0.5, altura: 0.25 };
      this.objeto = null; this.vrm = null;
      let arr = null;
      const c = this.render.domElement;
      c.addEventListener("pointerdown", (e) => { arr = { x: e.clientX, y: e.clientY }; try { c.setPointerCapture(e.pointerId); } catch (x) { /* sem captura */ } });
      c.addEventListener("pointermove", (e) => { if (!arr) return; this.orbita.giro -= (e.clientX - arr.x) * 0.008; this.orbita.altura = Math.max(-1.2, Math.min(1.4, this.orbita.altura + (e.clientY - arr.y) * 0.006)); arr = { x: e.clientX, y: e.clientY }; });
      c.addEventListener("pointerup", () => { arr = null; });
      c.addEventListener("wheel", (e) => { e.preventDefault(); this.orbita.dist = Math.max(0.2, Math.min(this.raio * 12 || 5000, this.orbita.dist * (e.deltaY > 0 ? 1.12 : 0.89))); }, { passive: false });
      this.observador = new ResizeObserver(() => this.tamanho());
      this.observador.observe(lugar);
      this.tamanho();
      this.relogio = new T.Clock();
      const quadro = () => {
        if (this.fechado) return;
        const dt = Math.min(0.05, this.relogio.getDelta());
        if (!arr && this.objeto) this.orbita.giro += dt * 0.25; // gira devagar sozinho
        if (this.vrm) this.vrm.update(dt);
        const o = this.orbita, ca = Math.cos(o.altura);
        this.camera.position.set(o.alvo.x + Math.sin(o.giro) * ca * o.dist, o.alvo.y + Math.sin(o.altura) * o.dist, o.alvo.z + Math.cos(o.giro) * ca * o.dist);
        this.camera.lookAt(o.alvo);
        this.render.render(this.cena, this.camera);
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    }
    tamanho() {
      const r = this.lugar.getBoundingClientRect(), w = Math.max(10, r.width), h = Math.max(10, r.height);
      this.render.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    /** Solta da placa de vídeo as malhas, os materiais e as texturas de um modelo. */
    static soltar(obj) {
      obj.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); } } });
    }
    /** Tira o modelo da prévia (e o que ainda estava abrindo não entra mais). */
    limpar() {
      this.vez = (this.vez || 0) + 1;
      if (!this.objeto) return;
      this.cena.remove(this.objeto);
      Previa.soltar(this.objeto);
      this.objeto = null; this.vrm = null; this.gltf = null;
    }
    /** Mostra um .vrm (vrm: true) ou um .glb. */
    async mostrar(blob, { vrm = false } = {}) {
      // cada pedido tem a sua vez: se outro começou (ou a prévia foi limpa ou fechada) enquanto este abria, este é
      // jogado fora (antes, dois pedidos seguidos deixavam o primeiro modelo para sempre na cena, um dentro do outro)
      const vez = (this.vez = (this.vez || 0) + 1);
      await C.prepararVRM();
      const T = window.THREE, V = window.CompanhiaVRM;
      const carregador = vrm ? new V.GLTFLoader() : C.carregadorGLTF();
      if (vrm) carregador.register((p) => new V.VRMLoaderPlugin(p));
      let gltf;
      try { gltf = await carregador.parseAsync(await blob.arrayBuffer(), ""); } finally { if (carregador.soltar) carregador.soltar(); }
      if (vez !== this.vez || this.fechado) { Previa.soltar(gltf.scene); return false; }
      this.limpar();
      const obj = gltf.scene;
      this.gltf = gltf;
      if (vrm && gltf.userData.vrm) { this.vrm = gltf.userData.vrm; if (this.vrm.meta && this.vrm.meta.metaVersion === "0") obj.rotation.y = Math.PI; }
      // as peças só de colisão dos mapas convertidos ficam escondidas (como no jogo)
      obj.traverse((o) => { if (o.userData && o.userData.webc && o.userData.webc.soColisao) o.visible = false; });
      this.cena.add(obj);
      this.objeto = obj;
      obj.updateMatrixWorld(true);
      const caixa = new T.Box3().setFromObject(obj), centro = caixa.getCenter(new T.Vector3()), tam = caixa.getSize(new T.Vector3());
      this.raio = Math.max(tam.x, tam.y, tam.z) || 1;
      this.orbita.alvo.copy(centro);
      this.orbita.dist = vrm ? Math.max(2, tam.y * 2.4) : this.raio * 1.3; // (de corpo inteiro, com folga)
      this.orbita.altura = vrm ? 0.12 : 0.55;
      this.orbita.giro = vrm ? 0 : 0.6;
      this.camera.near = Math.max(0.01, this.raio / 2000);
      this.camera.far = this.raio * 50;
      this.camera.updateProjectionMatrix();
      return true;
    }
    fechar() { this.fechado = true; this.observador.disconnect(); this.limpar(); this.render.dispose(); }
  }

  C.PreviaConversao = Previa; // (o Editor de personagem usa a mesma prévia)

  C.abrirConversao = function (lugar, ctx, { tipo = "", arquivos: iniciais = [] } = {}) {
    const vazio = el("div", { class: "conversao-vazio" }, el("b", {}, t("A prévia aparece aqui")), el("span", {}, t("Escolha converter um avatar ou um mapa.")));
    const quadro = el("div", { class: "conversao-previa", "aria-label": t("Prévia 3D") }, vazio);
    const lado = el("div", { class: "conversao-lado" });
    const caixa = el("section", { class: "webc-painel webc-loja conversao", "aria-label": t("Conversão") },
      el("header", { class: "webc-painel-topo" }, el("h1", { class: "webc-painel-titulo" }, t("CONVERSÃO"))),
      el("div", { class: "conversao-corpo" }, quadro, lado));
    lugar.append(caixa);
    const previa = new Previa(quadro);
    let fechado = false;

    function inicio() {
      lado.replaceChildren(
        el("button", { type: "button", class: "conversao-escolha", "data-tipo": "avatar", onclick: () => painel("avatar") }, svg("avatar"), el("span", {}, t("converter avatar"))),
        el("button", { type: "button", class: "conversao-escolha", "data-tipo": "mapa", onclick: () => painel("mapa") }, svg("mapa"), el("span", {}, t("converter mapa"))),
        ctx.vestirRoupa ? el("button", { type: "button", class: "conversao-escolha", "data-tipo": "roupa", onclick: () => painelRoupa() }, svg("roupa"), el("span", {}, t("converter roupa"))) : null,
        C.quest ? el("button", { type: "button", class: "conversao-escolha", "data-tipo": "quest", onclick: () => painelQuest() }, svg("quest"), el("span", {}, t("PC → Meta Quest"))) : null);
    }

    /**
     * O painel PC → META QUEST (js/quest.js): a personagem (ou um .vrm), o nível que se quer na classificação do Quest,
     * o tamanho das texturas, juntar os materiais e tirar o balanço; otimizado, a prévia e a tabela antes → depois,
     * com "Baixar .vrm", "Salvar como versão da personagem" e "Carregar o avatar".
     */
    function painelQuest(vindo) {
      let fonte = vindo || null, resultado = null; // fonte: {nome, blob, id?}
      const nomeArq = el("span", { class: "conversao-arquivo-nome" }, vindo ? vindo.nome : t("Nenhum arquivo escolhido"));
      const selPersonagem = el("select", { class: "lnux-selecao", id: "quest-personagem", "aria-label": t("Personagem") }, el("option", { value: "" }, t("Carregando...")));
      const nivel = el("select", { class: "lnux-selecao", id: "quest-nivel", "aria-label": t("Nível no Quest") },
        [[7500, "Excelente (até 7.500 triângulos)"], [10000, "Bom (até 10.000 triângulos)"], [15000, "Médio (até 15.000 triângulos)"], [20000, "Ruim (até 20.000 triângulos)"], [0, "Só texturas e materiais"]]
          .map(([v, r]) => el("option", { value: v, selected: v === 10000 }, t(r))));
      const textura = el("select", { class: "lnux-selecao", id: "quest-textura", "aria-label": t("Texturas") },
        [[512, "512 px (mais leve)"], [1024, "1024 px (recomendado)"], [2048, "2048 px (mais nítido)"]].map(([v, r]) => el("option", { value: v, selected: v === 1024 }, t(r))));
      const atlas = el("input", { type: "checkbox", id: "quest-atlas", checked: true });
      const semBalanco = el("input", { type: "checkbox", id: "quest-balanco" });
      const otimizar = el("button", { type: "button", class: "lnux-botao primario conversao-converter", id: "quest-otimizar", disabled: !vindo, onclick: () => fazer().catch((e) => { LNUX.erro(e); otimizar.disabled = false; }) }, t("Otimizar para o Quest"));
      const medidas = el("div", { class: "quest-medidas" });
      const area = el("div", { class: "conversao-resultado", hidden: true });
      const atualizar = () => { otimizar.disabled = !fonte; };
      const usarFonte = async (f) => {
        fonte = f; resultado = null; area.hidden = true;
        nomeArq.textContent = f.nome;
        atualizar();
        vazio.hidden = true;
        await previa.mostrar(f.blob, { vrm: true });
        const m = await C.quest.medir(f.blob);
        if (fonte !== f) return; // (escolheu outra enquanto esta abria)
        medidas.replaceChildren(el("p", {}, t("Agora: {nivel} no Quest ({tri} triângulos, {mat} materiais, {mb} MB de texturas).",
          { nivel: C.quest.nomeDoNivel(m.classificacao.geral), tri: m.triangulos.toLocaleString(), mat: m.materiais, mb: m.texturasMB })));
      };
      if (ctx.personagensVRM) ctx.personagensVRM().then((lista) => {
        selPersonagem.replaceChildren(el("option", { value: "" }, lista.length ? t("(escolha)") : t("Nenhuma personagem .vrm")), ...lista.map((p) => el("option", { value: p.id }, p.nome)));
        const atual = lista.find((p) => p.atual);
        if (atual && !fonte) { selPersonagem.value = atual.id; selPersonagem.dispatchEvent(new Event("change")); } // (já abre com a personagem de agora)
      }).catch(LNUX.erro);
      selPersonagem.addEventListener("change", async () => {
        if (!selPersonagem.value) return;
        try {
          const p = await ctx.lerPersonagem(selPersonagem.value);
          const v = p.roupas.find((r) => r.id === p.roupaAtual) || p.roupas[0];
          await usarFonte({ nome: p.nome, blob: v.blob, id: p.id });
        } catch (e) { LNUX.erro(e); }
      });
      const definir = async (l) => { const a = l[0]; if (!/\.(vrm|glb)$/i.test(a.nome)) { LNUX.aviso(t("Escolha um .vrm (converta o avatar antes, em \"converter avatar\")."), "erro"); return; } selPersonagem.value = ""; await usarFonte({ nome: LNUX.nomeSemExtensao(a.nome), blob: await a.blob() }); };
      painelAtual = { definirArquivos: (l) => definir(l).catch(LNUX.erro) };
      const escolher = el("button", { type: "button", class: "lnux-botao", id: "quest-escolher", onclick: async () => {
        const a = await LNUX.arquivos.abrir({ titulo: t("Avatar .vrm para otimizar"), aceitar: ".vrm,.glb" });
        if (a && a.length) await definir(a);
      } }, t("Escolher arquivo .vrm..."));
      lado.replaceChildren(el("div", { class: "conversao-painel", "data-tipo": "quest" },
        el("header", { class: "conversao-painel-topo" }, svg("quest"), el("h2", {}, t("PC → Meta Quest")),
          el("button", { type: "button", class: "conversao-fechar", "aria-label": t("Fechar"), title: t("Fechar"), onclick: () => { previa.limpar(); vazio.hidden = false; inicio(); } }, svg("fechar"))),
        el("p", { class: "quest-explica" }, t("Deixa o avatar leve para o óculos: menos triângulos, os materiais juntos numa textura só e texturas menores. Sai um .vrm para usar no WEBC no Quest (pelo navegador do óculos) ou levar ao Unity com o UniVRM.")),
        el("div", { class: "conversao-linhas" },
          el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Personagem")), selPersonagem),
          el("div", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Ou um arquivo")), el("div", { class: "conversao-arquivo" }, escolher, nomeArq)),
          medidas,
          el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Nível no Quest")), nivel),
          el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Texturas")), textura),
          el("label", { class: "conversao-linha conversao-alternar" }, atlas, el("span", {}, el("b", {}, t("Juntar malhas e materiais (atlas)")), el("small", {}, t("As malhas presas nos ossos viram uma, as texturas viram uma só e as partes com o mesmo tipo de material viram uma (menos desenhos por quadro).")))),
          el("label", { class: "conversao-linha conversao-alternar" }, semBalanco, el("span", {}, el("b", {}, t("Tirar o balanço")), el("small", {}, t("Sem os spring bones do cabelo e da roupa (o Quest conta cada um)."))))),
        otimizar, area));
      caixa.ondragover = (e) => { e.preventDefault(); caixa.classList.add("soltando"); };
      caixa.ondragleave = () => caixa.classList.remove("soltando");
      caixa.ondrop = (e) => { e.preventDefault(); caixa.classList.remove("soltando"); const fs = [...(e.dataTransfer.files || [])].map((f) => ({ nome: f.name, blob: async () => f })); if (fs.length) definir(fs).catch(LNUX.erro); };
      if (vindo) usarFonte(vindo).catch(LNUX.erro);

      async function fazer() {
        otimizar.disabled = true;
        const prog = el("p", { class: "ia-resultado testando" }, t("Lendo o avatar..."));
        area.replaceChildren(prog); area.hidden = false;
        const de = fonte;
        const r = await C.quest.otimizar(de.blob, { triangulos: +nivel.value, textura: +textura.value, atlas: atlas.checked, semBalanco: semBalanco.checked }, (s) => { prog.textContent = s; });
        if (fonte !== de) return; // escolheu outro avatar enquanto otimizava: este resultado não vale mais
        resultado = r;
        await previa.mostrar(resultado.vrm, { vrm: true });
        mostrar();
        otimizar.disabled = false;
      }
      function mostrar() {
        const { antes, depois } = resultado, N = C.quest.nomeDoNivel;
        const chip = (n) => el("span", { class: "quest-nivel", "data-nivel": n, translate: "no" }, N(n));
        const linha = (rotulo, k, fmt = (x) => x.toLocaleString()) => el("tr", {}, el("th", {}, rotulo),
          el("td", {}, fmt(antes[k]), " ", chip(antes.classificacao.itens[k])), el("td", {}, fmt(depois[k]), " ", chip(depois.classificacao.itens[k])));
        const nome = `${fonte.nome} (Quest)`;
        area.replaceChildren(...[
          el("h3", {}, t("No Quest: {antes} → {depois}", { antes: N(antes.classificacao.geral), depois: N(depois.classificacao.geral) })),
          el("table", { class: "quest-tabela" },
            el("thead", {}, el("tr", {}, el("th", {}, ""), el("th", {}, t("Antes")), el("th", {}, t("Depois")))),
            el("tbody", {},
              linha(t("Triângulos"), "triangulos"),
              linha(t("Materiais"), "materiais"),
              linha(t("Malhas"), "malhas"),
              linha(t("Ossos"), "ossos"),
              linha(t("Balanço"), "balanco"),
              linha(t("Texturas (MB no óculos)"), "texturasMB", (x) => x.toLocaleString()))),
          el("ul", { class: "conversao-resumo" }, el("li", {}, t("Arquivo: {a} → {b}", { a: LNUX.bytes(fonte.blob.size), b: LNUX.bytes(resultado.vrm.size) })),
            depois.classificacao.itens.malhas > 1 ? el("li", {}, t("Para chegar a Bom, as malhas separadas precisam virar uma (no Blender ou no Unity).")) : null),
          resultado.avisos.length ? el("div", { class: "conversao-avisos" }, resultado.avisos.map((a) => el("p", {}, a))) : null,
          el("div", { class: "conversao-acoes" },
            el("button", { type: "button", class: "lnux-botao", id: "quest-baixar", onclick: () => LNUX.arquivos.salvar(resultado.vrm, nome + ".vrm", { titulo: t("Salvar o avatar para o Quest (.vrm)") }).catch(LNUX.erro) }, t("Baixar .vrm")),
            fonte.id && ctx.vestirRoupa ? el("button", { type: "button", class: "lnux-botao", id: "quest-versao", onclick: async () => {
              try { await ctx.vestirRoupa(fonte.id, resultado.vrm, "Meta Quest"); LNUX.aviso(t("A versão \"Meta Quest\" de {nome} foi salva (troque no Editor de personagem).", { nome: fonte.nome }), "ok"); }
              catch (e) { LNUX.erro(e); }
            } }, t("Salvar como versão da personagem")) : null,
            el("button", { type: "button", class: "lnux-botao primario", id: "quest-usar", onclick: async () => {
              try { await ctx.usarAvatar(new Map([[nome + ".vrm", resultado.vrm]])); LNUX.aviso(t("{nome} virou a sua personagem.", { nome }), "ok"); }
              catch (e) { LNUX.erro(e); }
            } }, t("Carregar o avatar"))),
          el("p", { class: "quest-explica" }, t("Para o VRChat no Quest, o avatar ainda precisa ser enviado pelo Unity (o VRChat só aceita os pacotes que o Unity gera): importe este .vrm com o UniVRM e envie para Android."))].filter(Boolean));
        area.hidden = false;
      }
    }

    /**
     * O painel da roupa (js/conversor-roupa.js): o arquivo da roupa, a personagem que vai vestir, a textura (as cores
     * que vieram junto) e, convertida, o ajuste (o osso onde prender, o tamanho, a altura e a frente) com a prévia.
     */
    function painelRoupa() {
      const pref = C.conversor.texturasEscolhidas();
      let arquivos = null, nomeRoupa = "", roupa = null, avatar = null, resultado = null, ajuste = null, refazer = null;
      const nomeArq = el("span", { class: "conversao-arquivo-nome" }, t("Nenhum arquivo escolhido"));
      const selPersonagem = el("select", { class: "lnux-selecao", id: "roupa-personagem", "aria-label": t("Quem veste") }, el("option", { value: "" }, t("Carregando...")));
      const selTextura = el("select", { class: "lnux-selecao", id: "roupa-textura", "aria-label": t("Textura da roupa") }, el("option", { value: "" }, t("A do arquivo")));
      const resolucao = el("select", { class: "lnux-selecao", id: "roupa-resolucao", "aria-label": t("Resolução das texturas") },
        [[512, "512 px (leve, celular)"], [1024, "1024 px (recomendado)"], [2048, "2048 px (mais nítido)"], [4096, "4096 px (máximo)"]].map(([v, r]) => el("option", { value: v, selected: v === pref.maior }, t(r))));
      const balanco = el("input", { type: "checkbox", id: "roupa-balanco", checked: true });
      const converter = el("button", { type: "button", class: "lnux-botao primario conversao-converter", id: "roupa-converter", disabled: true, onclick: () => fazer().catch((e) => { LNUX.erro(e); converter.disabled = false; }) }, t("Vestir e converter"));
      const area = el("div", { class: "conversao-resultado", hidden: true });
      ctx.personagensVRM().then((lista) => {
        selPersonagem.replaceChildren(...(lista.length ? lista.map((p) => el("option", { value: p.id, selected: p.atual }, p.nome)) : [el("option", { value: "" }, t("Nenhuma personagem .vrm: importe ou converta um avatar primeiro"))]));
        atualizarBotao();
      }).catch(LNUX.erro);
      const atualizarBotao = () => { converter.disabled = !(arquivos && selPersonagem.value); };
      selPersonagem.addEventListener("change", () => { avatar = null; atualizarBotao(); });
      const definir = async (lista) => {
        // o arquivo: um .fbx/.glb solto, um ZIP ou um .unitypackage
        const mapa = new Map();
        for (const a of lista) {
          const b = await a.blob();
          if (C.ehPacote(a.nome)) for (const [n, x] of await C.pacoteDoZip(b)) mapa.set(n, x);
          else if (/\.unitypackage$/i.test(a.nome)) for (const [n, x] of await C.lerUnityPackage(b)) mapa.set(n, x);
          else mapa.set(a.nome, b);
        }
        arquivos = mapa; nomeRoupa = LNUX.nomeSemExtensao(lista[0].nome); roupa = null;
        nomeArq.textContent = lista.map((x) => x.nome).join(", ");
        const imagens = [...mapa.keys()].filter((n) => /\.(png|jpe?g|webp)$/i.test(n) && !/(^|\/)(__MACOSX|\.)/.test(n)).sort();
        selTextura.replaceChildren(el("option", { value: "" }, t("A do arquivo")), ...imagens.map((n) => el("option", { value: n }, n.split("/").pop().replace(/\.[^.]+$/, ""))));
        if (imagens.length) selTextura.value = imagens[0];
        atualizarBotao();
      };
      painelAtual = { definirArquivos: (l) => definir(l).catch(LNUX.erro) };
      const escolher = el("button", { type: "button", class: "lnux-botao", id: "roupa-escolher", onclick: async () => {
        const a = await LNUX.arquivos.abrir({ titulo: t("Roupa ou acessório (.fbx, .glb, ZIP, .7z, .rar ou .unitypackage)"), aceitar: ".fbx,.glb,.gltf,.zip,.7z,.rar,.unitypackage", multiplos: true });
        if (a && a.length) await definir(a);
      } }, t("Escolher arquivo..."));
      lado.replaceChildren(el("div", { class: "conversao-painel", "data-tipo": "roupa" },
        el("header", { class: "conversao-painel-topo" }, svg("roupa"), el("h2", {}, t("converter roupa")),
          el("button", { type: "button", class: "conversao-fechar", "aria-label": t("Fechar"), title: t("Fechar"), onclick: () => { previa.limpar(); vazio.hidden = false; inicio(); } }, svg("fechar"))),
        el("div", { class: "conversao-linhas" },
          el("div", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Roupa ou acessório")), el("div", { class: "conversao-arquivo" }, escolher, nomeArq)),
          el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Quem veste")), selPersonagem),
          el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Textura (as cores que vieram junto)")), selTextura),
          el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Resolução das texturas")), resolucao),
          el("label", { class: "conversao-linha conversao-alternar" }, balanco, el("span", {}, el("b", {}, t("Balanço")), el("small", {}, t("Os ossos que a roupa traz (rabo, saia, fitas) balançam com o movimento."))))),
        converter, area));
      caixa.ondragover = (e) => { e.preventDefault(); caixa.classList.add("soltando"); };
      caixa.ondragleave = () => caixa.classList.remove("soltando");
      caixa.ondrop = (e) => { e.preventDefault(); caixa.classList.remove("soltando"); const fs = [...(e.dataTransfer.files || [])].map((f) => ({ nome: f.name, blob: async () => f })); if (fs.length) definir(fs).catch(LNUX.erro); };

      async function fazer() {
        converter.disabled = true;
        const prog = el("p", { class: "ia-resultado testando" }, t("Lendo a roupa..."));
        area.replaceChildren(prog); area.hidden = false;
        if (!roupa) roupa = await C.roupa.ler(arquivos);
        prog.textContent = t("Lendo a personagem...");
        const p = await ctx.lerPersonagem(selPersonagem.value);
        const versao = p.roupas.find((r) => r.id === p.roupaAtual) || p.roupas[0];
        if (!avatar || avatar.id !== p.id) { avatar = await C.roupa.lerAvatar(versao.blob); avatar.id = p.id; avatar.personagem = p; }
        ajuste = C.roupa.ajustePadrao(roupa, avatar);
        try { LNUX.preferencia.gravar("companhia.texturas", JSON.stringify({ ...pref, maior: +resolucao.value })); } catch (e) { /* sem armazenamento */ }
        await gerar();
        mostrarAjuste();
        converter.disabled = false;
      }
      let geracao = 0;
      async function gerar() {
        const minha = ++geracao, textura = selTextura.value ? arquivos.get(selTextura.value) : null;
        const r = await C.roupa.vestir(roupa, avatar, ajuste, { textura, maior: +resolucao.value, balanco: balanco.checked });
        if (minha !== geracao) return; // mexeu no ajuste de novo enquanto vestia: vale a mais nova
        resultado = r;
        vazio.hidden = true;
        await previa.mostrar(resultado.vrm, { vrm: true });
      }
      const OSSOS = [["hips", "Quadril"], ["spine", "Barriga"], ["chest", "Peito"], ["upperChest", "Peito (de cima)"], ["neck", "Pescoço"], ["head", "Cabeça"],
        ["leftHand", "Mão esquerda"], ["rightHand", "Mão direita"], ["leftUpperLeg", "Coxa esquerda"], ["rightUpperLeg", "Coxa direita"], ["leftFoot", "Pé esquerdo"], ["rightFoot", "Pé direito"]];
      function mostrarAjuste() {
        const deslizante = (id, rotulo, min, max, passo, valor, fmt, aplicar) => {
          const i = el("input", { type: "range", id, min, max, step: passo, value: valor, "aria-label": rotulo });
          const v = el("span", { class: "roupa-valor" }, fmt(valor));
          i.addEventListener("input", () => { v.textContent = fmt(+i.value); aplicar(+i.value); agendar(); });
          return el("label", { class: "conversao-linha roupa-deslizante" }, el("span", { class: "conversao-rotulo" }, rotulo, " ", v), i);
        };
        const prender = el("select", { class: "lnux-selecao", id: "roupa-prender", "aria-label": t("Prender em") },
          OSSOS.filter(([k]) => avatar.humanos[k] !== undefined).map(([k, n]) => el("option", { value: k, selected: k === ajuste.prender }, t(n))));
        prender.addEventListener("change", () => { ajuste.prender = prender.value; agendar(); });
        const corpo = ajuste.modo === "corpo";
        area.replaceChildren(
          el("h3", {}, t("{roupa} em {nome}", { roupa: nomeRoupa, nome: avatar.personagem.perfil ? avatar.personagem.perfil.nome : avatar.personagem.nome })),
          el("ul", { class: "conversao-resumo" },
            el("li", {}, corpo ? t("Roupa com os ossos do corpo: {n} ossos ligados aos da personagem (cada parte acompanha o osso dela).", { n: ajuste.ligados })
              : t("Acessório: preso no osso escolhido, no tamanho da personagem.")),
            el("li", {}, resultado.cadeias ? t("Balanço: {n} cadeia(s) de ossos.", { n: resultado.cadeias }) : t("Sem balanço (a roupa não traz ossos próprios).")),
            el("li", {}, LNUX.bytes(resultado.vrm.size))),
          corpo ? null : el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Prender em")), prender),
          deslizante("roupa-tamanho", t("Tamanho"), 0.3, 3, 0.05, ajuste.tamanho, (x) => Math.round(x * 100) + "%", (x) => { ajuste.tamanho = x; }),
          corpo ? null : deslizante("roupa-altura", t("Altura"), -0.4, 0.4, 0.01, ajuste.altura, (x) => (x >= 0 ? "+" : "") + Math.round(x * 100) + " cm", (x) => { ajuste.altura = x; }),
          corpo ? null : deslizante("roupa-frente", t("Para a frente"), -0.4, 0.4, 0.01, ajuste.frente, (x) => (x >= 0 ? "+" : "") + Math.round(x * 100) + " cm", (x) => { ajuste.frente = x; }),
          el("div", { class: "conversao-acoes" },
            el("button", { type: "button", class: "lnux-botao", id: "roupa-baixar", onclick: () => LNUX.arquivos.salvar(resultado.vrm, `${avatar.personagem.nome || "personagem"} + ${nomeRoupa}.vrm`, { titulo: t("Salvar a personagem vestida (.vrm)") }).catch(LNUX.erro) }, t("Baixar .vrm")),
            el("button", { type: "button", class: "lnux-botao primario", id: "roupa-vestir", onclick: async () => {
              try { await ctx.vestirRoupa(avatar.id, resultado.vrm, nomeRoupa); LNUX.aviso(t("\"{roupa}\" virou uma versão de {nome} (troque no Editor de personagem).", { roupa: nomeRoupa, nome: avatar.personagem.nome }), "ok"); }
              catch (e) { LNUX.erro(e); }
            } }, t("Vestir na personagem"))));
      }
      // mexer no ajuste refaz a prévia (depois de parar de mexer)
      const agendar = () => {
        clearTimeout(refazer);
        area.dataset.refazendo = "1"; // (a prévia escurece um pouco enquanto refaz)
        refazer = setTimeout(() => gerar().then(() => { const li = area.querySelector(".conversao-resumo li:last-child"); if (li) li.textContent = LNUX.bytes(resultado.vrm.size); })
          .catch(LNUX.erro).finally(() => { delete area.dataset.refazendo; }), 450);
      };
    }

    /** O painel de um tipo: as opções, converter, e o resultado (baixar e usar). */
    function painel(qual) {
      const avatar = qual === "avatar";
      const pref = C.conversor.texturasEscolhidas();
      let arquivos = [];
      const nomeArq = el("span", { class: "conversao-arquivo-nome" }, t("Nenhum arquivo escolhido"));
      const escolher = el("button", { type: "button", class: "lnux-botao", id: "conversao-escolher", onclick: async () => {
        const a = await LNUX.arquivos.abrir({ titulo: avatar ? t("Avatar para converter (.unitypackage, .fbx, .glb, .blend, .vrm, ZIP, .7z ou .rar)") : t("Mapa para converter (.unitypackage, .blend, .fbx, .obj, .glb, ZIP, .7z, .rar...)"),
          aceitar: avatar ? ".unitypackage,.fbx,.glb,.gltf,.blend,.vrm,.zip,.7z,.rar" : C.conversor.ACEITAR, multiplos: !avatar });
        if (a && a.length) definirArquivos(a);
      } }, t("Escolher arquivo..."));
      const definirArquivos = (a) => { arquivos = a; nomeArq.textContent = a.map((x) => x.nome).join(", "); converter.disabled = false; };
      painelAtual = { definirArquivos };
      const resolucao = el("select", { class: "lnux-selecao", id: "conversao-resolucao", "aria-label": t("Resolução das texturas") },
        [[512, "512 px (leve, celular)"], [1024, "1024 px (recomendado)"], [2048, "2048 px (mais nítido)"], [4096, "4096 px (máximo)"]].map(([v, r]) => el("option", { value: v, selected: v === pref.maior }, t(r))));
      const formato = el("select", { class: "lnux-selecao", id: "conversao-formato", "aria-label": t("Formato das texturas") },
        [["auto", "Automático: JPG nas fotos, PNG com transparência"], ["jpeg", "JPG (menor; PNG só onde há transparência)"], ["png", "PNG (sem perda)"], ...(avatar ? [] : [["ktx2", "KTX2 (comprimida na placa de vídeo)"]]), ["original", "Como vieram (sem mudar)"]]
          .map(([v, r]) => el("option", { value: v, selected: v === pref.formato }, t(r))));
      const ia = el("input", { type: "checkbox", id: "conversao-ia", checked: !!pref.ajudaIA });
      const qualIA = C.ajudaIA && C.ajudaIA.qual();
      const linhaIA = el("label", { class: "conversao-linha conversao-alternar" }, ia,
        el("span", {}, el("b", {}, t("Ajuda da IA")), el("small", {}, qualIA ? t("{ia}: quando o arquivo não diz, a IA sugere as texturas{ossos}. Só os nomes vão para a IA.", { ia: qualIA, ossos: avatar ? t(" e os ossos") : "" })
          : t("Configure o Gemini (ou outra IA) em IA › Provedores para usar."))));
      if (!qualIA) { ia.checked = false; ia.disabled = true; }
      const ossosMao = el("input", { type: "checkbox", id: "conversao-ossos" });
      const converter = el("button", { type: "button", class: "lnux-botao primario conversao-converter", id: "conversao-converter", disabled: true, onclick: () => fazer().catch((e) => { LNUX.erro(e); converter.disabled = false; }) }, t("Converter"));
      const resultado = el("div", { class: "conversao-resultado", hidden: true });
      const gravarPref = () => { try { LNUX.preferencia.gravar("companhia.texturas", JSON.stringify({ maior: +resolucao.value, formato: formato.value === "ktx2" && avatar ? "auto" : formato.value, ajudaIA: ia.checked })); } catch (e) { /* sem armazenamento */ } };
      for (const x of [resolucao, formato, ia]) x.addEventListener("change", gravarPref);
      const linhas = el("div", { class: "conversao-linhas" },
        el("div", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Arquivo")), el("div", { class: "conversao-arquivo" }, escolher, nomeArq)),
        el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Resolução das texturas")), resolucao),
        el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Formato das texturas")), formato),
        avatar ? el("label", { class: "conversao-linha conversao-alternar" }, ossosMao, el("span", {}, el("b", {}, t("Escolher os ossos à mão")), el("small", {}, t("Sem marcar, o conversor reconhece sozinho e só pergunta se não achar.")))) : null,
        avatar ? el("div", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("Shaders do Unity")), el("button", { type: "button", class: "lnux-botao", id: "conversao-shaders", onclick: () => ctx.abrirShaders().catch(LNUX.erro) }, t("Biblioteca de shaders..."))) : null,
        linhaIA);
      lado.replaceChildren(el("div", { class: "conversao-painel", "data-tipo": qual },
        el("header", { class: "conversao-painel-topo" }, svg(qual), el("h2", {}, avatar ? t("converter avatar") : t("converter mapa")),
          el("button", { type: "button", class: "conversao-fechar", "aria-label": t("Fechar"), title: t("Fechar"), onclick: () => { previa.limpar(); vazio.hidden = false; inicio(); } }, svg("fechar"))),
        linhas, converter, resultado));
      // soltar o arquivo na página também serve
      caixa.ondragover = (e) => { e.preventDefault(); caixa.classList.add("soltando"); };
      caixa.ondragleave = () => caixa.classList.remove("soltando");
      caixa.ondrop = (e) => {
        e.preventDefault(); caixa.classList.remove("soltando");
        const fs = [...(e.dataTransfer.files || [])].map((f) => ({ nome: f.name, blob: async () => f }));
        if (fs.length) definirArquivos(avatar ? fs.slice(0, 1) : fs);
      };

      async function fazer() {
        if (!arquivos.length) return;
        gravarPref();
        converter.disabled = true;
        resultado.hidden = true;
        const texturas = { maior: +resolucao.value, formato: formato.value, ajudaIA: ia.checked };
        if (avatar) {
          let r = await ctx.converterAvatar(arquivos[0], { texturas, ajudaIA: ia.checked, escolherOssos: ossosMao.checked });
          if (r instanceof Map) r = { saida: r, r: null };
          if (!r) { converter.disabled = false; return; }
          if (ossosMao.checked && r.refazerOssos) { const de = await r.refazerOssos(); if (de) r = de; }
          await mostrarAvatar(r);
        } else {
          const entrada = new Map();
          for (const a of arquivos) entrada.set(a.nome, await a.blob());
          const nome = LNUX.nomeSemExtensao((arquivos.find((a) => C.conversor.MODELO.test(a.nome) || /\.(zip|7z|rar|unitypackage)$/i.test(a.nome)) || arquivos[0]).nome);
          const r = await ctx.converterMapa(entrada, nome);
          if (!r) { converter.disabled = false; return; }
          await mostrarMapa(r);
        }
        converter.disabled = false;
      }
      const lista = (itens) => el("ul", { class: "conversao-resumo" }, itens.filter(Boolean).map((x) => el("li", {}, x)));
      const avisos = (av) => (av && av.length ? el("div", { class: "conversao-avisos" }, av.map((a) => el("p", {}, a))) : null);
      async function mostrarAvatar(res) {
        const [nomeVrm, vrm] = [...res.saida].find(([n]) => /\.vrm$/i.test(n));
        vazio.hidden = true;
        await previa.mostrar(vrm, { vrm: true });
        resultado.replaceChildren(
          el("h3", {}, t("Avatar convertido: {nome}", { nome: nomeVrm.replace(/\.vrm$/i, "") })),
          res.resumo ? res.resumo() : lista([t("Já era um .vrm: entra como está.")]),
          el("div", { class: "conversao-acoes" },
            el("button", { type: "button", class: "lnux-botao", id: "conversao-baixar", onclick: () => LNUX.arquivos.salvar(vrm, nomeVrm, { titulo: t("Salvar o avatar convertido (.vrm)") }).catch(LNUX.erro) }, t("Baixar .vrm")),
            res.refazerOssos ? el("button", { type: "button", class: "lnux-botao", onclick: async () => { const de = await res.refazerOssos(); if (de) await mostrarAvatar(de); } }, t("Escolher os ossos...")) : null,
            C.quest ? el("button", { type: "button", class: "lnux-botao", id: "conversao-quest", onclick: () => painelQuest({ nome: nomeVrm.replace(/\.vrm$/i, ""), blob: vrm }) }, t("Otimizar para Meta Quest")) : null,
            el("button", { type: "button", class: "lnux-botao primario", id: "conversao-usar", onclick: async () => {
              try { await ctx.usarAvatar(res.saida); LNUX.aviso(t("{nome} virou a sua personagem (Personagem › Editor de personagem para trocar as versões).", { nome: nomeVrm.replace(/\.vrm$/i, "") }), "ok"); }
              catch (e) { LNUX.erro(e); }
            } }, t("Carregar o avatar"))));
        resultado.hidden = false;
      }
      async function mostrarMapa(r) {
        vazio.hidden = true;
        await previa.mostrar(r.glb);
        resultado.replaceChildren(...[
          el("h3", {}, t("Mapa convertido: {nome}", { nome: r.nome })),
          lista([t("Convertido {como}", { como: t(r.como || "") }), r.triangulos ? t("{tam} · {tri} triângulos", { tam: LNUX.bytes(r.glb.size), tri: r.triangulos.toLocaleString() }) : LNUX.bytes(r.glb.size)]),
          avisos(r.avisos),
          el("div", { class: "conversao-acoes" },
            el("button", { type: "button", class: "lnux-botao", id: "conversao-baixar", onclick: () => LNUX.arquivos.salvar(r.glb, r.nome + ".glb", { titulo: t("Salvar o mapa convertido (.glb)") }).catch(LNUX.erro) }, t("Baixar .glb")),
            el("button", { type: "button", class: "lnux-botao primario", id: "conversao-usar", onclick: async () => {
              try {
                const u = await ctx.usarMapa(r);
                LNUX.aviso(u.aberto ? t("\"{nome}\" é o cenário agora (e fica em Movimento › Cenário).", { nome: r.nome }) : t("\"{nome}\" foi para Movimento › Cenário: abra uma personagem VRoid para andar nele.", { nome: r.nome }), "ok");
              } catch (e) { LNUX.erro(e); }
            } }, t("Usar como cenário")))].filter(Boolean));
        resultado.hidden = false;
      }
    }

    let painelAtual = null;
    if (tipo === "roupa" && ctx.vestirRoupa) {
      painelRoupa();
      if (iniciais && iniciais.length && painelAtual) painelAtual.definirArquivos(iniciais);
    } else if (tipo === "quest" && C.quest) {
      painelQuest();
      if (iniciais && iniciais.length && painelAtual) painelAtual.definirArquivos(iniciais.slice(0, 1));
    } else if (tipo === "avatar" || tipo === "mapa") {
      painel(tipo);
      if (iniciais && iniciais.length && painelAtual) painelAtual.definirArquivos(tipo === "avatar" ? iniciais.slice(0, 1) : iniciais); // (vindos de Importar ou de soltar no palco)
    } else inicio();
    return { fechar() { if (fechado) return; fechado = true; previa.fechar(); } };
  };
})();
