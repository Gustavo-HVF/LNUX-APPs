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
    limpar() {
      if (!this.objeto) return;
      this.cena.remove(this.objeto);
      this.objeto.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); } } });
      this.objeto = null; this.vrm = null; this.gltf = null;
    }
    /** Mostra um .vrm (vrm: true) ou um .glb. */
    async mostrar(blob, { vrm = false } = {}) {
      await C.prepararVRM();
      const T = window.THREE, V = window.CompanhiaVRM;
      this.limpar();
      const carregador = vrm ? new V.GLTFLoader() : C.carregadorGLTF();
      if (vrm) carregador.register((p) => new V.VRMLoaderPlugin(p));
      let gltf;
      try { gltf = await carregador.parseAsync(await blob.arrayBuffer(), ""); } finally { if (carregador.soltar) carregador.soltar(); }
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
        el("button", { type: "button", class: "conversao-escolha", "data-tipo": "mapa", onclick: () => painel("mapa") }, svg("mapa"), el("span", {}, t("converter mapa"))));
    }

    /** O painel de um tipo: as opções, converter, e o resultado (baixar e usar). */
    function painel(qual) {
      const avatar = qual === "avatar";
      const pref = C.conversor.texturasEscolhidas();
      let arquivos = [];
      const nomeArq = el("span", { class: "conversao-arquivo-nome" }, t("Nenhum arquivo escolhido"));
      const escolher = el("button", { type: "button", class: "lnux-botao", id: "conversao-escolher", onclick: async () => {
        const a = await LNUX.arquivos.abrir({ titulo: avatar ? t("Avatar para converter (.unitypackage, .fbx, .glb, .blend, .vrm ou ZIP)") : t("Mapa para converter (.unitypackage, .blend, .fbx, .obj, .glb, ZIP...)"),
          aceitar: avatar ? ".unitypackage,.fbx,.glb,.gltf,.blend,.vrm,.zip" : C.conversor.ACEITAR, multiplos: !avatar });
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
          const nome = LNUX.nomeSemExtensao((arquivos.find((a) => C.conversor.MODELO.test(a.nome) || /\.(zip|unitypackage)$/i.test(a.nome)) || arquivos[0]).nome);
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
            el("button", { type: "button", class: "lnux-botao primario", id: "conversao-usar", onclick: async () => {
              try { await ctx.usarAvatar(res.saida); LNUX.aviso(t("{nome} virou a sua personagem (Personagem › Editor de personagem para trocar as versões).", { nome: nomeVrm.replace(/\.vrm$/i, "") }), "ok"); }
              catch (e) { LNUX.erro(e); }
            } }, t("Carregar o avatar"))));
        resultado.hidden = false;
      }
      async function mostrarMapa(r) {
        vazio.hidden = true;
        await previa.mostrar(r.glb);
        resultado.replaceChildren(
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
            } }, t("Usar como cenário"))));
        resultado.hidden = false;
      }
    }

    let painelAtual = null;
    if (tipo === "avatar" || tipo === "mapa") {
      painel(tipo);
      if (iniciais && iniciais.length && painelAtual) painelAtual.definirArquivos(tipo === "avatar" ? iniciais.slice(0, 1) : iniciais); // (vindos de Importar ou de soltar no palco)
    } else inicio();
    return { fechar() { if (fechado) return; fechado = true; previa.fechar(); } };
  };
})();
