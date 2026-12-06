/*
 * WEBC — efeitos de partículas na personagem (Opções › Efeitos e o menu de ações, tecla B).
 *
 * Os efeitos vêm dos pacotes do Unity/VRChat (.unitypackage, .zip com eles, ou .prefab soltos): cada prefab com
 * ParticleSystem vira um efeito (fogo, aura, faíscas, pegadas...), lido por js/particulas.js. Junto vão os
 * materiais (a mistura, a cor e a textura, que fica guardada pequena: até 512 px) e um palpite de onde ele fica no
 * corpo, pelo nome (pés, boca, mão, peito...), que dá para trocar. Os prefabs repetidos (as versões "com Modular
 * Avatar" e "sem") entram uma vez só.
 *
 * No VRChat, o efeito liga por um botão do menu de ações (uma animação que ativa o objeto) e, em alguns, só dispara
 * com um gesto da mão (o "punho" das camadas Gesture do Animator: o lança-chamas sai quando as mãos fecham). Aqui:
 *   - o menu de ações (B) tem a pasta "Efeitos": cada um liga e desliga;
 *   - os efeitos "de punho" só soltam partículas com a mão fechada: segure Z no teclado, ou feche a mão no VR
 *     (o gatilho e o aperto juntos, ou os dedos de verdade);
 *   - numa sala, os outros veem os seus efeitos: a descrição vai uma vez (com as texturas pequenas, até 256 px) e o
 *     que está ligado vai com a sua posição (js/sala.js).
 *
 * C.efeitosParticulas = {lista(), importar(arquivos) → {novos, erros}, lerPacote(arquivos, nome), temParticulas(arquivos),
 *   apagar(id), renomear(id, nome), definirLugar(id, lugar), carregar(id), paraSala(ids), deSala(json), LUGARES,
 *   Vivos (os efeitos presos a uma personagem: ligar(id, sim), alternar(id), ativos, atualizar(dt)), punho}
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const LISTA = "companhia:efeitos";
  const chave = (id) => "companhia:efeito:" + id;
  const t = (s, v) => (C.t ? C.t(s, v) : s);

  // onde o efeito fica: o osso (dos ossos normalizados do VRM) e um deslocamento (em metros, olhando para a frente)
  const LUGARES = {
    raiz: { nome: "Pés (no chão)", osso: null },
    quadril: { nome: "Quadril", osso: "hips" },
    peito: { nome: "Peito", osso: "chest" },
    cabeca: { nome: "Cabeça", osso: "head" },
    boca: { nome: "Boca", osso: "head", desl: [0, 0.05, 0.1] },
    maoD: { nome: "Mão direita", osso: "rightHand" },
    maoE: { nome: "Mão esquerda", osso: "leftHand" },
    peD: { nome: "Pé direito", osso: "rightFoot" },
    peE: { nome: "Pé esquerdo", osso: "leftFoot" },
  };
  /** O palpite de onde o efeito fica, pelo nome do prefab e dos objetos. */
  function palpiteDeLugar(nome, caminhos) {
    const n = (nome + " " + caminhos.join(" ")).toLowerCase();
    if (/\b(paw|foot|feet|step|pegada|足|あしあと)/.test(n)) return /(\bl\b|left|_l\b| l$|esq|左)/.test(nome.toLowerCase()) ? "peE" : /(\br\b|right|_r\b| r$|dir|右)/.test(nome.toLowerCase()) ? "peD" : "raiz";
    if (/(mouth|breath|boca|口|火炎|flamethrower|lança|vomit)/.test(n)) return "boca";
    if (/(hand|palm|finger|mão|mao|手)/.test(n)) return /(left|\bl\b|esq|左)/.test(n) ? "maoE" : "maoD";
    if (/(head|halo|crown|cabe|頭|天使の輪)/.test(n)) return "cabeca";
    if (/(chest|heart|peito|胸|black ?hole|blackhole)/.test(n)) return "peito";
    return "raiz";
  }

  // ── imagens: pequenas, para guardar e para mandar ────────────────────
  async function telaDe(caminho, blob, arquivos) {
    const tela = document.createElement("canvas");
    if (/\.(tga|psd)$/i.test(caminho) && C.avatar) {
      const d = new Uint8Array(await blob.arrayBuffer()), dd = /\.psd$/i.test(caminho) ? C.avatar.lerPSD(d) : C.avatar.lerTGA(d);
      tela.width = dd.width; tela.height = dd.height; tela.getContext("2d").putImageData(dd, 0, 0);
      return tela;
    }
    if (/\.asset$/i.test(caminho) && C.unityTextura) {
      const r = await C.unityTextura.imagem(await blob.text(), (arquivos.previas || new Map()).get(caminho), { maior: 512 });
      return r ? r.tela : null;
    }
    const bmp = await createImageBitmap(blob);
    tela.width = bmp.width; tela.height = bmp.height; tela.getContext("2d").drawImage(bmp, 0, 0); bmp.close();
    return tela;
  }
  function reduzir(tela, maior) {
    const k = Math.min(1, maior / Math.max(tela.width, tela.height));
    if (k >= 1) return tela;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(tela.width * k)); c.height = Math.max(1, Math.round(tela.height * k));
    c.getContext("2d").drawImage(tela, 0, 0, c.width, c.height);
    return c;
  }
  const paraBlob = (tela) => new Promise((ok) => tela.toBlob((b) => ok(b), "image/png"));
  const paraDados = (blob) => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = erro; r.readAsDataURL(blob); });

  /** Se um .unitypackage aberto (Map caminho → Blob) tem prefabs com partículas. */
  async function temParticulas(arquivos) {
    for (const [c, b] of arquivos) if (/\.prefab$/i.test(c) && b.size < 40e6 && C.particulas.temParticulas(await b.text())) return true;
    return false;
  }
  /** Se o pacote liga as coisas com o punho (as camadas Gesture do VRChat: GestureLeft/GestureRight = 1). */
  async function usaPunho(arquivos) {
    for (const [c, b] of arquivos) {
      if (!/\.controller$/i.test(c)) continue;
      const tx = await b.text();
      if (/m_ConditionEvent:\s*Gesture(Left|Right)\s*\r?\n\s*m_EventTreshold:\s*1\b/.test(tx)) return true;
    }
    return false;
  }

  /**
   * Os efeitos de um pacote aberto (Map caminho → Blob, com .guids de C.lerUnityPackage ou sem): um por prefab com
   * partículas. → [{nome, lugar, punho, def: {sistemas}, materiais: {guid: {mistura, cor, textura}}, texturas: {guid: Blob}}]
   */
  async function lerPacote(arquivos, nomePacote = "") {
    if (!window.THREE && C.prepararVRM) await C.prepararVRM(); // (o leitor usa as matrizes do three.js, que só carrega quando precisa)
    const guids = arquivos.guids || new Map();
    if (!guids.size) for (const [c, b] of arquivos) if (/\.meta$/i.test(c)) { const g = /guid:\s*([0-9a-f]{32})/.exec(await b.text()); if (g) guids.set(g[1], c.replace(/\.meta$/i, "")); }
    const porGuid = (g) => { const c = guids.get(g); return c && arquivos.has(c) ? c : null; };
    const punho = await usaPunho(arquivos);
    const efeitos = [], vistos = new Set();
    const telas = new Map();
    for (const [caminho, blob] of [...arquivos].sort((a, b) => a[0].localeCompare(b[0]))) {
      if (!/\.(prefab|unity)$/i.test(caminho) || blob.size > 40e6) continue;
      const texto = await blob.text();
      if (!texto.startsWith("%YAML") || !C.particulas.temParticulas(texto)) continue;
      let lido;
      try { lido = C.particulas.ler(texto); } catch (e) { console.warn("partículas não lidas:", caminho, e); continue; }
      if (!lido.sistemas.length) continue;
      // repetido (a mesma coisa em outro prefab: "com MA" e "sem MA")
      const assinatura = JSON.stringify(lido.sistemas.map(({ id, objeto, caminho: _c, ...resto }) => resto));
      if (vistos.has(assinatura)) continue;
      vistos.add(assinatura);
      const nome = caminho.split("/").pop().replace(/\.(prefab|unity)$/i, "");
      const materiais = {}, texturas = {};
      for (const s of lido.sistemas) for (const g of s.desenho.materiais) {
        if (!g || materiais[g]) continue;
        const cm = porGuid(g);
        if (!cm || !/\.mat$/i.test(cm)) continue;
        try {
          const mat = C.avatar.lerMat(await arquivos.get(cm).text());
          const cs = mat.shader && mat.shader.guid ? porGuid(mat.shader.guid) : null;
          const textoShader = cs && /\.shader$/i.test(cs) ? await arquivos.get(cs).text() : null;
          const m = C.particulas.materialDoUnity(mat, textoShader);
          materiais[g] = m;
          if (m.textura && !texturas[m.textura]) {
            const ct = porGuid(m.textura);
            if (ct) {
              if (!telas.has(ct)) { let tela = null; try { tela = await telaDe(ct, arquivos.get(ct), arquivos); } catch (e) { tela = null; } telas.set(ct, tela ? await paraBlob(reduzir(tela, 512)) : null); }
              if (telas.get(ct)) texturas[m.textura] = telas.get(ct); else m.textura = null;
            } else m.textura = null;
          }
        } catch (e) { console.warn("material de partícula não lido:", cm, e); }
      }
      efeitos.push({ nome, pacote: nomePacote, lugar: palpiteDeLugar(nome, lido.sistemas.map((s) => s.caminho)), punho, def: { sistemas: lido.sistemas }, materiais, texturas,
        n: lido.sistemas.length });
    }
    return efeitos;
  }

  const semExt = (n) => String(n).split("/").pop().replace(/\.[^.]+$/, "");
  const prontos = new Map(); // id → {def, materiais, texturas: Map guid → Texture}

  /** As texturas (Blob ou endereço de dados) → Texture do three.js. */
  /** A imagem não tem transparência nenhuma (as máscaras em preto e branco dos shaders próprios, que usam a luz como alfa)? */
  function semAlfa(bmp) {
    try {
      const tela = document.createElement("canvas"); tela.width = tela.height = 32;
      const c = tela.getContext("2d", { willReadFrequently: true }); c.drawImage(bmp, 0, 0, 32, 32);
      const d = c.getImageData(0, 0, 32, 32).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return false;
      return true;
    } catch (e) { return false; }
  }
  async function texturasProntas(fonte) {
    const T = window.THREE, mapa = new Map();
    for (const [g, x] of Object.entries(fonte || {})) {
      try {
        const blob = typeof x === "string" ? await (await fetch(x)).blob() : x;
        const bmp = await createImageBitmap(blob, { imageOrientation: "flipY" });
        const tx = new T.Texture(bmp);
        tx.flipY = false; tx.colorSpace = T.SRGBColorSpace; tx.needsUpdate = true;
        tx.wrapS = tx.wrapT = T.ClampToEdgeWrapping;
        tx.userData.semAlfa = semAlfa(bmp);
        mapa.set(g, tx);
      } catch (e) { console.warn("textura de partícula não abriu", e); }
    }
    return mapa;
  }

  C.efeitosParticulas = {
    LUGARES, palpiteDeLugar, lerPacote, temParticulas, texturasProntas,
    async lista() { return (await LNUX.guardado.ler(LISTA)) || []; },
    /** Importa efeitos de arquivos (Map nome → Blob: .unitypackage, .zip com eles, .prefab com os .mat e as imagens). */
    async importar(arquivos) {
      const novos = [], erros = [], abertos = [];
      const soltos = new Map();
      for (const [nome, blob] of arquivos) {
        try {
          if (/\.unitypackage$/i.test(nome)) abertos.push([semExt(nome), await C.lerUnityPackage(blob)]);
          else if (/\.(zip|7z|rar)$/i.test(nome)) {
            const z = await C.pacoteDoZip(blob), dentro = new Map();
            for (const [c, b] of z) {
              if (/(^|\/)(__MACOSX|\.)/.test(c)) continue;
              if (/\.unitypackage$/i.test(c)) abertos.push([semExt(c), await C.lerUnityPackage(b)]); else dentro.set(c, b);
            }
            if ([...dentro.keys()].some((c) => /\.prefab$/i.test(c))) abertos.push([semExt(nome), dentro]);
          } else soltos.set(nome, blob);
        } catch (e) { erros.push(`${semExt(nome)}: ${e.message}`); }
      }
      if ([...soltos.keys()].some((c) => /\.prefab$/i.test(c))) abertos.push([semExt([...soltos.keys()].find((c) => /\.prefab$/i.test(c))), soltos]);
      const l = await C.efeitosParticulas.lista();
      for (const [pacote, dentro] of abertos) {
        let lidos = [];
        try { lidos = await lerPacote(dentro, pacote); } catch (e) { erros.push(`${pacote}: ${e.message}`); continue; }
        if (!lidos.length) { erros.push(t("\"{nome}\" não tem partículas (ParticleSystem) em texto.", { nome: pacote })); continue; }
        for (const ef of lidos) {
          const id = LNUX.id("ef");
          const reg = { id, nome: ef.nome, pacote, lugar: ef.lugar, punho: ef.punho, sistemas: ef.n, criado: Date.now() };
          await LNUX.guardado.gravar(chave(id), { def: ef.def, materiais: ef.materiais, texturas: ef.texturas });
          l.push(reg); novos.push(reg);
        }
      }
      await LNUX.guardado.gravar(LISTA, l);
      return { novos, erros };
    },
    async apagar(ids) {
      ids = [].concat(ids);
      for (const id of ids) { prontos.delete(id); await LNUX.guardado.apagar(chave(id)); }
      await LNUX.guardado.gravar(LISTA, (await C.efeitosParticulas.lista()).filter((x) => !ids.includes(x.id)));
    },
    async atualizar(id, mudancas) { const l = await C.efeitosParticulas.lista(), r = l.find((x) => x.id === id); if (r) { Object.assign(r, mudancas); await LNUX.guardado.gravar(LISTA, l); } return r; },
    renomear(id, nome) { return C.efeitosParticulas.atualizar(id, { nome }); },
    definirLugar(id, lugar) { return C.efeitosParticulas.atualizar(id, { lugar: LUGARES[lugar] ? lugar : "raiz" }); },
    definirPunho(id, punho) { return C.efeitosParticulas.atualizar(id, { punho: !!punho }); },
    /** {reg, def, materiais, texturas: Map guid → Texture} de um efeito guardado (uma vez só). */
    async carregar(id) {
      if (prontos.has(id)) return prontos.get(id);
      const reg = (await C.efeitosParticulas.lista()).find((x) => x.id === id), dados = await LNUX.guardado.ler(chave(id));
      if (!reg || !dados) throw new Error(t("Esse efeito não está mais guardado."));
      const r = { reg, def: dados.def, materiais: dados.materiais || {}, texturas: await texturasProntas(dados.texturas) };
      prontos.set(id, r);
      return r;
    },
    /** A descrição de alguns efeitos para a sala (JSON, com as texturas pequenas em endereço de dados). */
    async paraSala(ids) {
      const l = await C.efeitosParticulas.lista(), saida = [];
      for (const id of ids) {
        const reg = l.find((x) => x.id === id), dados = reg && (await LNUX.guardado.ler(chave(id)));
        if (!dados) continue;
        const texturas = {};
        for (const [g, b] of Object.entries(dados.texturas || {})) {
          try { const bmp = await createImageBitmap(b), c = document.createElement("canvas"); c.width = bmp.width; c.height = bmp.height; c.getContext("2d").drawImage(bmp, 0, 0); bmp.close(); texturas[g] = await paraDados(await paraBlob(reduzir(c, 256))); }
          catch (e) { /* sem a textura: desenha a bolinha */ }
        }
        saida.push({ id, nome: reg.nome, lugar: reg.lugar, punho: !!reg.punho, def: dados.def, materiais: dados.materiais, texturas });
      }
      return { versao: 1, efeitos: saida };
    },
    /** O que veio da sala → Map id → {reg, def, materiais, texturas: Map guid → Texture}. */
    async deSala(json) {
      const mapa = new Map();
      for (const ef of (json && Array.isArray(json.efeitos) ? json.efeitos : []).slice(0, 24)) {
        if (!ef || !ef.def || !Array.isArray(ef.def.sistemas)) continue;
        mapa.set(String(ef.id), { reg: { id: String(ef.id), nome: String(ef.nome || ""), lugar: LUGARES[ef.lugar] ? ef.lugar : "raiz", punho: !!ef.punho },
          def: { sistemas: ef.def.sistemas.slice(0, 64) }, materiais: ef.materiais || {}, texturas: await texturasProntas(ef.texturas) });
      }
      return mapa;
    },
  };

  /** O ponto médio dos sistemas que desenham alguma coisa (sem os sub-emissores), no espaço do efeito. */
  function meioDosEmissores(def) {
    const T = window.THREE, ss = def.sistemas || [], mats = [];
    const local = (s) => new T.Matrix4().compose(new T.Vector3(...s.lugar.pos), new T.Quaternion(...s.lugar.rot), new T.Vector3(...s.lugar.esc));
    const deMundo = (i, fundo = 0) => {
      if (mats[i]) return mats[i];
      const s = ss[i], m = local(s);
      if (s.pai >= 0 && s.pai !== i && fundo < 64) m.premultiply(deMundo(s.pai, fundo + 1));
      return (mats[i] = m);
    };
    const soma = new T.Vector3(), p = new T.Vector3();
    let n = 0;
    ss.forEach((s, i) => { if (!s.ehSub && s.desenho && s.desenho.modo !== "nenhum") { soma.add(p.setFromMatrixPosition(deMundo(i))); n++; } });
    return n ? soma.divideScalar(n) : null;
  }

  /**
   * Os efeitos presos a uma personagem: o palco (o seu) ou o avatar de alguém da sala.
   * new Vivos({cena, alvo: () => ({nos, v0, raiz}), chao: (x,y,z) → altura, carregar: (id) → Promise<{reg, def, materiais, texturas}>})
   */
  class Vivos {
    constructor({ cena, alvo, chao, carregar = (id) => C.efeitosParticulas.carregar(id), limite = 3000 }) {
      this.cena = cena; this.alvo = alvo; this.chao = chao; this.carregar = carregar; this.limite = limite;
      this.vivos = new Map(); // id → {ef, base, reg, ligado}
      this.punho = false;
      this.versao = 0;
    }
    get ativos() { return [...this.vivos].filter(([, v]) => v.ligado).map(([id]) => id); }
    ligado(id) { const v = this.vivos.get(id); return !!(v && v.ligado); }
    async alternar(id) { return this.ligar(id, !this.ligado(id)); }
    async ligar(id, sim) {
      let v = this.vivos.get(id);
      if (sim && !v) {
        const dados = await this.carregar(id);
        if (this.vivos.has(id)) return this.ligar(id, true); // (ligou duas vezes enquanto carregava)
        const T = window.THREE;
        // todos os sistemas aparecem (no VRChat, quem liga é a animação do menu: o prefab costuma vir desligado)
        const def = { ...dados.def, nome: dados.reg.nome, sistemas: dados.def.sistemas.map((s) => ({ ...s, ativo: true })) };
        const ef = new C.particulas.Efeito(def, { cena: this.cena, texturas: dados.texturas, materiais: dados.materiais, limite: this.limite, semente: Math.floor(Math.random() * 1e9) });
        const base = new T.Group();
        base.name = "efeito-base";
        base.add(ef.raiz);
        // os de uma vez só (nenhum sistema repete), como as pegadas: no VRChat uma animação liga a cada passo; aqui tocam de
        // novo cada vez que o lugar anda um passo
        const soltos = def.sistemas.filter((s) => !s.ehSub);
        const passo = soltos.length > 0 && soltos.every((s) => !s.repetir && s.duracao <= 1);
        v = { ef, base, reg: dados.reg, ligado: true, nos: null, passo, ultimo: null };
        this.vivos.set(id, v);
        this.prender(v);
      } else if (v) { v.ligado = !!sim; if (sim) v.ef.reiniciar(); }
      this.versao++;
      return !!(v && v.ligado);
    }
    /** Põe a base do efeito no osso (ou na raiz da personagem), virada para a frente dela. */
    prender(v) {
      const a = this.alvo && this.alvo();
      if (!a) return false;
      const lugar = LUGARES[v.reg.lugar] || LUGARES.raiz;
      const osso = lugar.osso ? (a.nos[lugar.osso] || (lugar.osso === "chest" ? a.nos.upperChest || a.nos.spine : null) || a.nos.hips) : null;
      const pai = osso || a.raiz;
      if (!pai) return false;
      v.base.rotation.set(0, osso && a.v0 ? Math.PI : 0, 0);
      v.base.position.set(0, 0, 0);
      if (lugar.desl) v.base.position.set(lugar.desl[0] * (osso && a.v0 ? -1 : 1), lugar.desl[1], lugar.desl[2] * (osso && a.v0 ? -1 : 1));
      // num osso, o meio dos emissores fica no osso: o prefab costuma vir montado na raiz do avatar dele (o lança-chamas a
      // 0,77 m do chão, na altura da boca), e somar essa altura à do osso jogava o efeito para cima da cabeça
      const meio = osso ? meioDosEmissores(v.ef.def || { sistemas: [] }) : null;
      v.ef.raiz.position.set(meio ? -meio.x : 0, meio ? -meio.y : 0, meio ? -meio.z : 0);
      if (v.base.parent !== pai) pai.add(v.base);
      v.nos = a.nos;
      return true;
    }
    /** Toca de novo um efeito "de passo" quando o lugar dele andou uns 45 cm (no chão: medido de lado, sem a altura). */
    passo(v) {
      const T = window.THREE, p = (this._passo || (this._passo = new T.Vector3())).setFromMatrixPosition(v.base.matrixWorld);
      if (!v.ultimo) { v.ultimo = p.clone(); return; }
      if (Math.hypot(p.x - v.ultimo.x, p.z - v.ultimo.z) < 0.45) return;
      v.ultimo.copy(p);
      v.ef.reiniciar();
    }
    /** Troca o lugar de um efeito ligado (Opções › Efeitos). */
    mudarLugar(id, lugar) { const v = this.vivos.get(id); if (v) { v.reg = { ...v.reg, lugar }; this.prender(v); } }
    atualizar(dt) {
      const a = this.alvo && this.alvo();
      for (const [id, v] of this.vivos) {
        if (a && v.nos !== a.nos) this.prender(v); // outro avatar: muda de osso
        v.ef.emitindo = v.ligado && (!v.reg.punho || this.punho);
        if (v.ef.emitindo && v.passo) this.passo(v); // (de punho e com a mão aberta, andar não deixa rastro)
        v.ef.atualizar(dt, { chao: this.chao });
        // desligado e sem nenhuma partícula: sai da cena (volta inteiro se ligar de novo)
        if (!v.ligado && !v.ef.vivas) { v.ef.descartar(); v.base.removeFromParent(); this.vivos.delete(id); }
      }
    }
    /** Deixa ligados só estes (o que veio da sala). */
    async definir(ids) {
      const quero = new Set(ids);
      for (const id of [...this.vivos.keys()]) if (!quero.has(id)) this.ligar(id, false);
      for (const id of quero) if (!this.ligado(id)) { try { await this.ligar(id, true); } catch (e) { /* esse ainda não chegou */ } }
    }
    descartar() { for (const v of this.vivos.values()) { v.ef.descartar(); v.base.removeFromParent(); } this.vivos.clear(); }
  }
  C.efeitosParticulas.Vivos = Vivos;
})();
