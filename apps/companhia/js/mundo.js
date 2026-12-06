/*
 * Companhia — cenário (mapa) e andar, para as personagens VRoid (.vrm).
 *
 *   - Cenário: um modelo 3D (.glb/.gltf, .fbx ou .obj; ZIP com as texturas junto) vira o lugar onde a personagem
 *     está. No retrato ele aparece atrás dela; em "Andar pelo cenário" ela anda por ele.
 *   - Andar: W A S D (ou as setas), Shift para correr, Espaço para pular; arrastar gira a câmera e a rodinha
 *     aproxima. No celular aparecem um direcional e um botão de pulo. Sem cenário, há um chão simples.
 *   - Voar (V): sem gravidade e atravessando as paredes; Espaço sobe, C desce. Serve para entrar num mapa fechado e
 *     marcar o ponto de partida. Numa sala, só quem criou pode (quem usa o mundo decide, por podeVoar).
 *   - Ponto de partida: o guardado ou, sem ele, o chão do meio do mapa; num mapa fechado, o de dentro (não o telhado).
 *   - Colisão: a personagem é uma cápsula que desliza no chão, nas paredes e nas rampas do cenário. As malhas do
 *     mapa são juntadas numa árvore (three-mesh-bvh, MIT), então mapas grandes não pesam a cada quadro.
 *   - Câmeras (F troca): terceira pessoa (atrás, com a altura e o lado ajustáveis), no ombro (Q troca o lado) e primeira
 *     pessoa (nos olhos: a cabeça some e, olhando para baixo, aparece o corpo; a cabeça acompanha o olhar para cima e para
 *     baixo, e a câmera segue a cabeça nos movimentos grandes, como um mortal ou uma dança).
 *   - Boneco de pano (R, ou ao despencar de muito alto): a personagem cai mole (js/ragdoll.js); R ou andar levanta.
 *   - As pessoas da sala são sólidas: ninguém atravessa ninguém (outros() diz onde elas estão).
 *   - O andar/correr/pular tem um movimento próprio (calculado aqui); um movimento de um pacote pode ficar no
 *     lugar de cada um (Movimento › Pacotes de movimento › "Usar ao andar").
 *
 * Mapas do VRChat: um mundo publicado (.vrcw) é um pacote do Unity, com malhas, materiais e scripts num formato
 * próprio do motor, que não abre fora dele (e baixar o mundo dos outros fere os termos do VRChat). O que abre
 * aqui é o cenário exportado em glTF/GLB (no Unity: UnityGLTF ou "Export GLB"; no Blender: Exportar › glTF) ou
 * os modelos .fbx/.obj que vêm dentro de um .unitypackage (a Companhia abre o pacote e lista os modelos).
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const { el } = LNUX;
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const LISTA = "companhia:mapas";
  const chaveMapa = (id) => "companhia:mapa:" + id;
  const MODELO = /\.(glb|gltf|fbx|obj)$/i;
  /** Solta da placa de vídeo as malhas, os materiais e as texturas de um modelo. */
  const soltarModelo = (obj) => obj.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); }
  });
  const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

  /**
   * Abre um .unitypackage (um .tar.gz do Unity: <guid>/pathname + <guid>/asset + <guid>/asset.meta) e devolve
   * Map caminho → Blob. O Map leva junto .metas (caminho → texto da ficha .meta) e .guids (guid → caminho), que o
   * conversor de avatares usa para ligar os materiais às texturas.
   */
  C.lerUnityPackage = async function (blob) {
    if (!window.DecompressionStream) throw new Error("Este navegador não abre .unitypackage (falta a descompressão). Extraia o pacote e escolha os modelos .fbx/.glb.");
    let dados;
    try { dados = new Uint8Array(await new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); }
    catch (e) { throw new Error("Esse arquivo não parece um .unitypackage (não deu para descompactar)."); }
    const texto = new TextDecoder();
    const partes = new Map(); // guid → {pathname, asset}
    for (let p = 0; p + 512 <= dados.length;) {
      const nome = texto.decode(dados.subarray(p, p + 100)).replace(/\0.*$/, "");
      if (!nome) break;
      const tamanho = parseInt(texto.decode(dados.subarray(p + 124, p + 136)).replace(/\0.*$/, "").trim() || "0", 8) || 0;
      const corpo = dados.subarray(p + 512, p + 512 + tamanho);
      const m = nome.replace(/^\.\//, "").match(/^([0-9a-f]{32})\/(pathname|asset|asset\.meta|preview\.png)$/i);
      if (m) {
        if (!partes.has(m[1])) partes.set(m[1], {});
        if (m[2] === "pathname") partes.get(m[1]).pathname = texto.decode(corpo).split("\n")[0].trim();
        else if (m[2] === "asset") partes.get(m[1]).asset = corpo;
        else if (m[2] === "preview.png") partes.get(m[1]).previa = corpo; // a miniatura que o Unity guarda (serve quando a textura não dá para ler)
        else partes.get(m[1]).meta = texto.decode(corpo);
      }
      p += 512 + Math.ceil(tamanho / 512) * 512;
    }
    const arquivos = new Map();
    arquivos.metas = new Map();
    arquivos.guids = new Map();
    arquivos.previas = new Map();
    for (const [guid, { pathname, asset, meta, previa }] of partes) {
      if (!pathname || !asset) continue;
      arquivos.set(pathname, new Blob([asset]));
      if (previa && /\.asset$/i.test(pathname)) arquivos.previas.set(pathname, new Blob([previa], { type: "image/png" }));
      arquivos.guids.set(guid.toLowerCase(), pathname);
      if (meta) arquivos.metas.set(pathname, meta);
    }
    if (!arquivos.size) throw new Error("Esse .unitypackage veio vazio (ou não é um pacote do Unity).");
    return arquivos;
  };

  /**
   * O movimento próprio de andar, correr e pular, somado numa pose (espaço canônico do VRM). Serve para a personagem
   * de quem joga (C.Mundo) e para as dos outros numa sala (js/sala.js).
   * s: {fase, andar (0 a 1), correr (0 a 1), pulo (0 a 1), subindo, altura}; livre: quanto vale (0 a 1). Devolve o peso.
   */
  let _q = null, _e = null;
  C.poseDeAndar = function (pose, quadril, s, livre = 1) {
    const T = window.THREE;
    _q = _q || new T.Quaternion();
    _e = _e || new T.Euler();
    const a = s.andar * livre, c = s.correr, p = s.pulo * livre;
    if (a < 0.002 && p < 0.002) return 0;
    const q = _q, e = _e, sn = Math.sin(s.fase), co = Math.cos(s.fase);
    const antes = (n, x, y, z) => { if (pose[n]) pose[n].premultiply(q.setFromEuler(e.set(x, y, z))); }; // nos eixos do corpo
    const depois = (n, x, y, z) => { if (pose[n]) pose[n].multiply(q.setFromEuler(e.set(x, y, z))); };   // nos eixos do osso
    if (a >= 0.002) {
      const passo = (0.42 + 0.38 * c) * a, joelho = (0.75 + 0.55 * c) * a, braco = (0.32 + 0.55 * c) * a;
      // pernas: a esquerda vai para a frente quando o seno é positivo; o joelho dobra enquanto a perna vem
      antes("leftUpperLeg", -passo * sn - 0.08 * c * a, 0, 0);
      antes("rightUpperLeg", passo * sn - 0.08 * c * a, 0, 0);
      const jE = 0.08 * a + joelho * Math.max(0, co), jD = 0.08 * a + joelho * Math.max(0, -co);
      depois("leftLowerLeg", jE, 0, 0);
      depois("rightLowerLeg", jD, 0, 0);
      depois("leftFoot", -0.35 * jE + 0.25 * passo * sn, 0, 0);
      depois("rightFoot", -0.35 * jD - 0.25 * passo * sn, 0, 0);
      // braços ao contrário das pernas; correndo, os cotovelos dobram
      antes("leftUpperArm", braco * sn, 0, 0);
      antes("rightUpperArm", -braco * sn, 0, 0);
      depois("leftLowerArm", 0, -(0.15 + 1.0 * c) * a, 0);
      depois("rightLowerArm", 0, (0.15 + 1.0 * c) * a, 0);
      // tronco: gira contra as pernas, inclina para a frente na corrida; o quadril sobe e desce a cada passo
      depois("hips", 0.04 * c * a, 0.07 * sn * a, 0);
      depois("spine", 0.1 * c * a, -0.09 * sn * a, 0);
      depois("chest", 0.04 * c * a, -0.06 * sn * a, 0);
      quadril.y += (Math.cos(s.fase * 2) * 0.014 * (1 + c) - 0.012 - 0.02 * c) * a * s.altura;
    }
    if (p >= 0.002) {
      // no ar: joelhos encolhidos, braços abertos
      const sobe = s.subindo ? 1 : 0.6;
      antes("leftUpperLeg", -0.55 * p * sobe, 0, 0);
      antes("rightUpperLeg", -0.25 * p * sobe, 0, 0);
      depois("leftLowerLeg", 0.95 * p * sobe, 0, 0);
      depois("rightLowerLeg", 0.6 * p * sobe, 0, 0);
      antes("leftUpperArm", 0, 0, 0.45 * p);
      antes("rightUpperArm", 0, 0, -0.45 * p);
      depois("spine", -0.06 * p, 0, 0);
    }
    return Math.max(a, p) * 0.85;
  };

  class Mundo {
    constructor(palco) {
      const T = window.THREE;
      this.palco = palco;
      this.andando = false;
      this.mapa = null;         // o cenário na cena
      this.info = null;         // {id, nome, ajuste: {escala, giro, partida: [x, y, z, rumo] | null}}
      this.colisor = null;      // malha única com a árvore de colisão
      this.caixa = new T.Box3(new T.Vector3(-30, 0, -30), new T.Vector3(30, 3, 30));
      this.vel = new T.Vector3();
      this.noChao = true;
      this.rumo = 0;            // para onde a personagem olha (radianos em volta de Y; 0 = +Z)
      this.cam = { giro: Math.PI, altura: 0.25, dist: 3.2, alvo: new T.Vector3() };
      this.teclas = new Set();
      this.direcional = { x: 0, y: 0 };
      this.querPular = false;
      this.voando = false;      // voar: sem gravidade, atravessando as paredes (na sala, só quem criou)
      this.podeVoar = () => true; // quem usa o mundo decide (a tela troca quando entra numa sala)
      // Opções › Controle e Câmera. camera: terceira | ombro | primeira; camLado/camAltura: o deslocamento da terceira pessoa
      this.cfg = { velocidade: 1, sensibilidade: 1, inverterY: false, camera: "terceira", camLado: 0, camAltura: 0, ombroLado: 1, ombroAfastar: 0.5, ombroDistancia: 1.8, fovPrimeira: 75, ragdollQueda: true };
      try { Object.assign(this.cfg, JSON.parse(LNUX.preferencia.ler("companhia.mundo", "{}"))); } catch (e) { /* padrão */ }
      if (+this.cfg.distancia > 0) this.cam.dist = Math.min(8, Math.max(1.2, +this.cfg.distancia)); // Opções › Câmera
      this.estado = "parado";   // parado | andando | correndo | pulando
      this.fase = 0;
      this.pesoAndar = 0;
      this.pesoCorrer = 0;
      this.pesoPulo = 0;
      this.clips = {};          // estado → AnimationClip (movimentos do pacote no lugar do andar próprio)
      this.clipTocando = null;
      this._v = new T.Vector3();
      this._v2 = new T.Vector3();
      this._q = new T.Quaternion();
      this._e = new T.Euler();
      this._seg = new T.Line3();
      this._caixa = new T.Box3();
      this._raio = new T.Ray(); // os raios do quadro (o chão embaixo e a câmera contra as paredes), reutilizados
      // chão simples (quando não há cenário) e a sombra redonda embaixo da personagem
      this.chao = new T.GridHelper(60, 60, 0x8891a8, 0xb9c0d4);
      this.chao.material.transparent = true;
      this.chao.material.opacity = 0.55;
      this.chao.visible = false;
      const telaSombra = document.createElement("canvas");
      telaSombra.width = telaSombra.height = 64;
      const g = telaSombra.getContext("2d"), grad = g.createRadialGradient(32, 32, 2, 32, 32, 30);
      grad.addColorStop(0, "rgba(0,0,0,.45)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      this.sombra = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(telaSombra), transparent: true, depthWrite: false }));
      this.sombra.rotation.x = -Math.PI / 2;
      this.sombra.visible = false;
      this.sombra.renderOrder = 1;
      palco.cena.add(this.chao, this.sombra);
      this.luzes = C.LuzesDoMapa ? new C.LuzesDoMapa(this) : null; // as luzes do mapa e a luz calculada por raios (js/luzes.js)
      this.ragdoll = C.Ragdoll ? new C.Ragdoll(palco, this) : null; // o boneco de pano (js/ragdoll.js)
      this.outros = null;       // () → [{p: Vector3 (os pés), raio, altura}]: as pessoas da sala, que não dá para atravessar
      this.olharCabeca = 0;     // em primeira pessoa: quanto a cabeça abaixa (+) ou levanta (−), em radianos (os outros veem)
      this.fisica = C.Fisica ? new C.Fisica(this) : null; // os objetos com física do mapa (js/fisica.js)
      this.companheiro = C.Companheiro ? new C.Companheiro(this) : null; // o bot que anda com você (js/companheiro.js)
      this.plantas = null;      // as plantas que dobram (js/colisao.js)
      this.temItemNaMao = () => false; // a mochila diz se há um item na mão (aí o E usa o item)
      this.apertouE = 0;
      this.emVR = false;        // no óculos de VR (js/vr.js): a câmera e a cabeça são as de quem joga
      this.ligarEntradas();
    }
    salvarCfg() { LNUX.preferencia.gravar("companhia.mundo", JSON.stringify(this.cfg)); }
    get primeira() { return this.andando && (this.emVR || this.cfg.camera === "primeira"); } // no VR, sempre nos olhos
    get caido() { return !!(this.ragdoll && this.ragdoll.ativo); }
    /** Troca a câmera: terceira → ombro → primeira (ou a pedida). Devolve o modo. */
    trocarCamera(modo) {
      const ordem = ["terceira", "ombro", "primeira"];
      this.cfg.camera = ordem.includes(modo) ? modo : ordem[(ordem.indexOf(this.cfg.camera) + 1) % ordem.length];
      if (this.cfg.camera === "primeira") this.cam.altura = limitar(this.cam.altura, -1.2, 1.3);
      else this.cam.altura = limitar(this.cam.altura, -0.35, 1.3);
      this.salvarCfg();
      this.palco.emit("camera", this.cfg.camera);
      return this.cfg.camera;
    }
    /** No ombro: troca o lado (direito ↔ esquerdo). */
    trocarOmbro() { this.cfg.ombroLado = this.cfg.ombroLado < 0 ? 1 : -1; this.salvarCfg(); this.palco.emit("camera", this.cfg.camera); return this.cfg.ombroLado; }
    /** Cai como boneco de pano (ou levanta, se já caiu). */
    alternarRagdoll() {
      if (!this.ragdoll || !this.andando || this.voando) return false;
      if (this.ragdoll.ativo) { this.ragdoll.levantar(); return false; }
      return this.ragdoll.cair(this.vel.clone());
    }
    get altura() { return this.palco.altura || 1.5; }
    get raio() { return Math.max(0.12, this.altura * 0.16); }

    // ── entrar e sair do modo de andar ──────────────────────────────
    entrar() {
      if (this.andando || !this.palco.vrm) return false;
      this.andando = true;
      this.vel.set(0, 0, 0);
      this.rumo = this.palco.raiz.rotation.y;
      this.cam.giro = this.rumo + Math.PI; // a câmera começa atrás dela
      this.cam.altura = 0.25;
      this.cam.dist = 3.2 * (this.altura / 1.5);
      this.cam.alvo.copy(this.palco.raiz.position).y += this.altura * 0.8;
      this.chao.visible = !this.mapa;
      this.sombra.visible = true;
      this.mostrarControles(true);
      this.atualizarCeu();
      this.palco.emit("mundo", true);
      return true;
    }
    /**
     * O céu do cenário: um degradê próprio (azul claro no alto, claro no horizonte), igual para todos os temas — ou o
     * céu do Unity (o que veio com o mapa ou o escolhido em Cenário › Céu). Sem cenário e sem andar (o retrato da
     * personagem), fica o fundo do tema da pessoa.
     */
    atualizarCeu() {
      const T = window.THREE, cena = this.palco.cena, quer = !!this.mapa || this.andando;
      // o céu de verdade (skybox do Unity: o do mapa ou o escolhido, js/ceu.js) fica no lugar do degradê
      if (C.ceus) C.ceus.mostrar(this.palco, quer ? C.ceus.paraOMundo(this) : null);
      if (quer && C.ceus && C.ceus.estado(this.palco).ativo) { if (cena.background && cena.background.userData && cena.background.userData.ceuDoMundo) cena.background = null; return; }
      if (!quer) { if (cena.background && cena.background.userData && cena.background.userData.ceuDoMundo) cena.background = null; return; }
      if (!Mundo.ceu) {
        const c = document.createElement("canvas");
        c.width = 4; c.height = 256;
        const g = c.getContext("2d"), d = g.createLinearGradient(0, 0, 0, 256);
        d.addColorStop(0, "#5f95d6"); d.addColorStop(0.45, "#a9c9ee"); d.addColorStop(0.62, "#dfe9f2"); d.addColorStop(1, "#c9ced3");
        g.fillStyle = d; g.fillRect(0, 0, 4, 256);
        Mundo.ceu = new T.CanvasTexture(c);
        Mundo.ceu.colorSpace = T.SRGBColorSpace;
        Mundo.ceu.userData.ceuDoMundo = true;
      }
      if (!cena.background || (cena.background.userData && cena.background.userData.ceuDoMundo)) cena.background = Mundo.ceu;
    }
    sair() {
      if (!this.andando) return;
      this.andando = false;
      if (this.ragdoll && this.ragdoll.ativo) this.ragdoll.levantar();
      this.esconderCabeca(false);
      const cam = this.palco.camera;
      if (cam.near !== 0.05) { cam.near = 0.05; cam.updateProjectionMatrix(); }
      this.alternarVoo(false);
      this.teclas.clear();
      this.direcional.x = this.direcional.y = 0;
      this.chao.visible = false;
      this.sombra.visible = false;
      this.atualizarCeu();
      this.pesoAndar = this.pesoCorrer = this.pesoPulo = 0;
      if (this.palco.anim.info && this.palco.anim.info.tipo === "andar") this.palco.anim.parar(0.2);
      this.clipTocando = null;
      this.mostrarControles(false);
      this.partida(); // de volta ao retrato, no ponto de partida
      this.palco.enquadrar();
      this.palco.emit("mundo", false);
    }
    /** Quando uma personagem abre: no lugar certo do cenário. */
    aoCarregar() { if (!this.andando) this.partida(); }

    /** Leva a personagem ao ponto de partida (o guardado, ou o alto do meio do mapa, de onde ela cai no chão). */
    partida() {
      const T = window.THREE, raiz = this.palco.raiz, a = this.info && this.info.ajuste;
      this.vel.set(0, 0, 0);
      if (this.mapa && a && a.partida) { raiz.position.set(a.partida[0], a.partida[1], a.partida[2]); this.rumo = a.partida[3] || 0; }
      else if (this.mapa && this.webc && this.webc.partida) {
        // o ponto de nascer do mundo (VRC Scene Descriptor)
        const pt = this.mapa.localToWorld(new T.Vector3(...this.webc.partida.pos));
        raiz.position.copy(pt);
        this.rumo = this.webc.partida.rumo + (+this.info.ajuste.giro || 0) * Math.PI / 180;
        this.assentar();
      } else if (this.mapa) { this.rumo = 0; this.acharPartida(); }
      else { raiz.position.set(0, 0, 0); this.rumo = 0; }
      raiz.rotation.y = this.rumo;
      raiz.updateMatrixWorld(true);
      const molas = this.palco.vrm && this.palco.vrm.springBoneManager;
      if (molas) { try { molas.reset(); } catch (e) { /* sem molas */ } }
    }
    /** Desce a personagem até o chão que estiver embaixo dela (sem esperar a gravidade). */
    assentar() {
      const T = window.THREE, raiz = this.palco.raiz;
      if (!this.colisor) { raiz.position.y = 0; return; }
      const raio = new T.Ray(new T.Vector3(raiz.position.x, raiz.position.y + 0.5, raiz.position.z), new T.Vector3(0, -1, 0));
      const toque = this.colisor.geometry.boundsTree.raycastFirst(raio, T.DoubleSide);
      if (toque) raiz.position.y = toque.point.y;
      else {
        // nada embaixo do meio do mapa: procura um chão em volta
        for (let i = 1; i <= 24 && !this.acharChao(i); i++); // eslint-disable-line curly
      }
    }
    acharChao(i) {
      const T = window.THREE, raiz = this.palco.raiz, tam = this.caixa.getSize(new T.Vector3()), c = this.caixa.getCenter(new T.Vector3());
      const ang = i * 2.399, r = Math.sqrt(i / 24) * 0.45;
      const x = c.x + Math.cos(ang) * r * tam.x, z = c.z + Math.sin(ang) * r * tam.z;
      const y = this.chaoDaColuna(x, z);
      if (y === null) return false;
      raiz.position.set(x, y, z);
      return true;
    }
    /** Sem ponto de partida guardado: o chão do meio do mapa (ou um em volta, se o meio for vazio). */
    acharPartida() {
      const T = window.THREE, raiz = this.palco.raiz, c = this.caixa.getCenter(new T.Vector3());
      raiz.position.set(c.x, this.caixa.max.y + 0.5, c.z);
      if (!this.colisor) return;
      const y = this.chaoDaColuna(c.x, c.z);
      if (y !== null) raiz.position.y = y;
      else for (let i = 1; i <= 24 && !this.acharChao(i); i++); // eslint-disable-line curly
    }
    /**
     * Onde pisar na coluna (x, z), olhando de cima para baixo. Num mapa fechado, o primeiro chão que aparece de cima é o
     * telhado; por isso vale o chão que tem um teto por perto (está do lado de dentro) e cabe a personagem em pé embaixo dele.
     * Sem nenhum chão coberto (um mapa aberto), o mais alto. Devolve a altura, ou null se não houver chão nessa coluna.
     */
    chaoDaColuna(x, z) {
      const T = window.THREE;
      const toques = this.colisor.geometry.boundsTree.raycast(new T.Ray(new T.Vector3(x, this.caixa.max.y + 1, z), new T.Vector3(0, -1, 0)), T.DoubleSide)
        .sort((a, b) => a.distance - b.distance);
      if (!toques.length) return null;
      const cabe = this.altura * 1.05, tetoPerto = this.altura * 12;
      const pisos = (virado) => {
        const r = [];
        let acima = Infinity; // a superfície logo acima (o teto deste chão)
        for (const t of toques) {
          const y = t.point.y, n = t.face && t.face.normal;
          if (virado(n) && acima - y >= cabe) r.push({ y, coberto: acima - y <= tetoPerto });
          acima = y;
        }
        return r;
      };
      // um chão vira a frente para cima; se o arquivo tiver as faces do avesso, vale qualquer superfície deitada
      let l = pisos((n) => !n || n.y > 0.35);
      if (!l.length) l = pisos((n) => !n || Math.abs(n.y) > 0.35);
      const dentro = l.find((p) => p.coberto);
      return dentro ? dentro.y : l.length ? l[0].y : toques[0].point.y;
    }
    /** Guarda o lugar de agora como ponto de partida do cenário. */
    marcarPartida() {
      if (!this.info) return null;
      const p = this.palco.raiz.position;
      this.info.ajuste.partida = [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3), +this.rumo.toFixed(3)];
      return this.info.ajuste.partida;
    }
    pular() { this.querPular = true; }
    /** Voar: sem gravidade e atravessando as paredes (para entrar num mapa fechado e marcar o começo). Devolve se está voando. */
    alternarVoo(sim = !this.voando) {
      if (sim && !this.podeVoar()) return false;
      if (sim && !this.andando && !this.entrar()) return false;
      if (sim === this.voando) return this.voando;
      this.voando = sim;
      this.vel.set(0, 0, 0);
      this.noChao = false;
      this.teclas.delete("pular");
      this.teclas.delete("descer");
      if (this.controles) this.controles.classList.toggle("voando", sim);
      this.palco.emit("voo", sim);
      return sim;
    }
    /** A permissão de voar mudou (entrou ou saiu de uma sala): desliga o voo de quem não pode e mostra ou esconde o botão. */
    conferirVoo() {
      if (this.voando && !this.podeVoar()) this.alternarVoo(false);
      const b = this.controles && this.controles.querySelector(".botao-voar");
      if (b) b.hidden = !this.podeVoar();
    }

    // ── teclado, ponteiro e controles de toque ──────────────────────
    ligarEntradas() {
      const alvoEditavel = (e) => { const t = e.target; return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); };
      const TECLAS = { KeyW: "frente", ArrowUp: "frente", KeyS: "tras", ArrowDown: "tras", KeyA: "esquerda", ArrowLeft: "esquerda", KeyD: "direita", ArrowRight: "direita",
        ShiftLeft: "correr", ShiftRight: "correr", Space: "pular", KeyC: "descer" };
      // (com o site do WEBC por cima do jogo, ou a janela Opções aberta, as teclas são deles: antes o W andava com a
      // personagem na sala por trás da loja e o Espaço não rolava a página nem apertava os botões)
      const coberto = () => !!document.querySelector(".lnux-fundo-modal, .jogo-opcoes-fundo") || document.documentElement.dataset.webc === "site";
      window.addEventListener("keydown", (e) => {
        if (!this.andando || alvoEditavel(e) || e.ctrlKey || e.metaKey || e.altKey || coberto()) return;
        if (e.code === "KeyV") { e.preventDefault(); if (!e.repeat && !this.alternarVoo() && !this.podeVoar()) this.palco.emit("voo-negado"); return; }
        if (e.code === "KeyF") { e.preventDefault(); if (!e.repeat) this.trocarCamera(); return; }
        if (e.code === "KeyQ") { e.preventDefault(); if (!e.repeat) { if (this.cfg.camera !== "ombro") this.trocarCamera("ombro"); else this.trocarOmbro(); } return; }
        if (e.code === "KeyR") { e.preventDefault(); if (!e.repeat) this.alternarRagdoll(); return; }
        // E: pegar um objeto do mapa (com um item da mochila na mão, o E é do item); segurar e soltar o E joga
        if (e.code === "KeyE" && this.fisica && !this.caido) {
          if (this.fisica.segurando) { e.preventDefault(); if (!e.repeat) this.apertouE = performance.now(); return; }
          if (!this.temItemNaMao() && this.fisica.maisPerto()) { e.preventDefault(); if (!e.repeat) this.fisica.pegarOuSoltar(); return; }
        }
        const acao = TECLAS[e.code];
        if (!acao) return;
        e.preventDefault();
        if (acao === "pular" && !e.repeat) this.querPular = true;
        this.teclas.add(acao); // segurar o Espaço (ou o C) sobe (ou desce) quando está voando
      });
      window.addEventListener("keyup", (e) => {
        const acao = TECLAS[e.code];
        if (acao) this.teclas.delete(acao);
        if (e.code === "KeyE" && this.apertouE && this.fisica && this.fisica.segurando) { this.fisica.soltar(this.forcaDoE()); this.apertouE = 0; }
      });
      window.addEventListener("blur", () => this.teclas.clear());
      // arrastar no palco gira a câmera
      const c = this.palco.conteiner;
      let arrasto = null;
      c.addEventListener("pointerdown", (e) => {
        if (!this.andando || e.button > 0) return;
        arrasto = { id: e.pointerId, x: e.clientX, y: e.clientY };
        try { c.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ }
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); // as teclas voltam a andar
      });
      c.addEventListener("pointermove", (e) => {
        if (!arrasto || arrasto.id !== e.pointerId || !this.andando) return;
        const k = this.cfg.sensibilidade || 1, y = this.cfg.inverterY ? -1 : 1;
        this.cam.giro -= (e.clientX - arrasto.x) * 0.006 * k;
        this.cam.altura = limitar(this.cam.altura + (e.clientY - arrasto.y) * 0.005 * k * y, this.cfg.camera === "primeira" ? -1.2 : -0.35, 1.3);
        arrasto.x = e.clientX;
        arrasto.y = e.clientY;
      });
      const soltar = (e) => { if (arrasto && arrasto.id === e.pointerId) arrasto = null; };
      c.addEventListener("pointerup", soltar);
      c.addEventListener("pointercancel", soltar);
    }
    /** Quanto tempo o E (ou o botão de pegar) ficou apertado → força do arremesso: um toque põe, segurar joga. */
    forcaDoE() { const t = performance.now() - this.apertouE; return t < 250 ? 0 : Math.min(1, (t - 250) / 900); }
    /** A rodinha (ou o gesto de pinça) aproxima e afasta a câmera. */
    zoom(fator) { if (this.cfg.camera === "primeira") return; this.cam.dist = limitar(this.cam.dist * fator, 0.7 * (this.altura / 1.5), 14 * (this.altura / 1.5)); }
    /** Direcional e botão de pulo na tela (para o celular; no computador ficam discretos). */
    mostrarControles(sim) {
      if (!sim) { if (this.controles) { this.controles.remove(); this.controles = null; } return; }
      if (this.controles) return;
      const pino = el("div", { class: "pino" });
      const base = el("div", { class: "direcional", title: "Andar (ou W A S D)" }, pino);
      const pulo = el("button", { class: "botao-pulo", type: "button", title: "Pular (ou Espaço)", "aria-label": "Pular" }, "⤒");
      const correr = el("button", { class: "botao-correr", type: "button", title: "Correr (ou Shift)", "aria-label": "Correr", "aria-pressed": "false" }, "»");
      const voar = el("button", { class: "botao-voar", type: "button", title: "Voar, atravessando as paredes (ou V)", "aria-label": "Voar", hidden: !this.podeVoar() }, "🕊");
      const segurar = (botao, acao) => {
        botao.addEventListener("pointerdown", (e) => { this.teclas.add(acao); try { botao.setPointerCapture(e.pointerId); } catch (err) { /* sem captura */ } e.stopPropagation(); e.preventDefault(); });
        for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) botao.addEventListener(ev, () => this.teclas.delete(acao));
        return botao;
      };
      const subir = segurar(el("button", { class: "botao-subir", type: "button", title: "Subir (ou segure Espaço)", "aria-label": "Subir" }, "▲"), "pular");
      const descer = segurar(el("button", { class: "botao-descer", type: "button", title: "Descer (ou segure C)", "aria-label": "Descer" }, "▼"), "descer");
      // pegar e soltar (aparece perto de um objeto pegável): tocar pega ou põe, segurar e soltar joga
      const mao = el("button", { class: "botao-pegar", type: "button", title: C.t("Pegar (ou E)"), "aria-label": C.t("Pegar"), hidden: true });
      mao.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M11 10V4.5a1.5 1.5 0 0 1 3 0V11"/><path d="M14 10.5V6a1.5 1.5 0 0 1 3 0v7.5c0 4-2.5 7-6 7-2.6 0-4-1.3-5.4-3.3L3.8 14a1.6 1.6 0 0 1 2.6-1.8L8 14"/></svg>';
      mao.addEventListener("pointerdown", (e) => { this.apertouE = performance.now(); e.stopPropagation(); e.preventDefault(); });
      mao.addEventListener("pointerup", (e) => {
        e.stopPropagation();
        if (!this.fisica) return;
        if (this.fisica.segurando) this.fisica.soltar(this.forcaDoE()); else if (!this.temItemNaMao()) this.fisica.pegarOuSoltar();
        this.apertouE = 0;
      });
      this.botaoPegar = mao;
      this.controles = el("div", { class: "controles-mundo" + (this.voando ? " voando" : "") }, base, el("div", { class: "botoes" }, mao, voar, correr, pulo, descer, subir));
      voar.addEventListener("click", (e) => { e.stopPropagation(); this.alternarVoo(); });
      this.palco.conteiner.parentElement.append(this.controles);
      let toque = null;
      const mover = (e) => {
        const r = base.getBoundingClientRect(), raio = r.width / 2;
        let dx = (e.clientX - (r.left + raio)) / raio, dy = (e.clientY - (r.top + raio)) / raio;
        const d = Math.hypot(dx, dy);
        if (d > 1) { dx /= d; dy /= d; }
        this.direcional.x = dx;
        this.direcional.y = -dy;
        pino.style.transform = `translate(${dx * raio * 0.6}px, ${dy * raio * 0.6}px)`;
      };
      base.addEventListener("pointerdown", (e) => { toque = e.pointerId; base.setPointerCapture(e.pointerId); mover(e); e.stopPropagation(); e.preventDefault(); });
      base.addEventListener("pointermove", (e) => { if (toque === e.pointerId) mover(e); });
      const largar = (e) => { if (toque !== e.pointerId) return; toque = null; this.direcional.x = this.direcional.y = 0; pino.style.transform = ""; };
      base.addEventListener("pointerup", largar);
      base.addEventListener("pointercancel", largar);
      pulo.addEventListener("pointerdown", (e) => { this.querPular = true; e.stopPropagation(); e.preventDefault(); });
      correr.addEventListener("click", (e) => { this.correrFixo = !this.correrFixo; correr.setAttribute("aria-pressed", String(this.correrFixo)); e.stopPropagation(); });
    }

    // ── a cada quadro: entradas → velocidade → colisão ──────────────
    /** As partículas que vieram no mapa (userData.webc.particulas, de js/unity-cena.js): cada grupo vira um efeito vivo. */
    async prepararParticulas(objeto, vez) {
      if (!C.particulas) return;
      const grupos = [];
      objeto.traverse((o) => { if (o.userData.webc && o.userData.webc.particulas) grupos.push(o); });
      for (const o of grupos) {
        const dados = o.userData.webc.particulas;
        try {
          const texturas = C.efeitosParticulas ? await C.efeitosParticulas.texturasProntas(dados.texturas) : new Map();
          if (this.mapa !== objeto) return; // (outro mapa entrou enquanto as texturas abriam)
          const ef = new C.particulas.Efeito({ nome: o.name, sistemas: dados.sistemas || [] }, { cena: this.palco.cena, texturas, materiais: dados.materiais || {}, limite: 4000, semente: 777 });
          o.add(ef.raiz);
          (this.particulas = this.particulas || []).push(ef);
        } catch (e) { console.warn("mundo: partículas do mapa não abriram", e); }
      }
    }
    /** O chão embaixo de um ponto, para as partículas que batem (o colisor do mapa), ou null. */
    chaoDasParticulas(x, y, z) {
      const T = window.THREE;
      if (!this.colisor) return this.mapa ? null : 0;
      this._raioP = this._raioP || new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0));
      this._raioP.origin.set(x, y + 0.4, z);
      const toque = this.colisor.geometry.boundsTree.raycastFirst(this._raioP, T.DoubleSide);
      return toque ? toque.point.y : null;
    }
    atualizar(dt) {
      this.atualizarAnimacoes(); // as animações do mapa tocam andando ou não
      if (this.particulas && this.particulas.length) { const ctx = this._ctxP || (this._ctxP = { chao: (x, y, z) => this.chaoDasParticulas(x, y, z) }); for (const ef of this.particulas) ef.atualizar(dt, ctx); }
      this.atualizarFisica(dt);
      if (this.companheiro) { try { this.companheiro.atualizar(dt); } catch (e) { console.error(e); } }
      if (!this.andando || !this.palco.vrm) return;
      const raiz = this.palco.raiz, t = this.teclas, esc = this.altura / 1.5;
      if (this.ragdoll) this.ragdoll.passo(dt);
      if (this.caido) {
        // caído: andar (depois de um instante) levanta
        const quer = ["frente", "tras", "esquerda", "direita", "pular"].some((x) => t.has(x)) || Math.hypot(this.direcional.x, this.direcional.y) > 0.3;
        if (quer && performance.now() - this.ragdoll.desde > 1200) this.ragdoll.levantar();
        else {
          this.pesoAndar = this.pesoCorrer = this.pesoPulo = 0;
          if (this.estado !== "caido") { this.estado = "caido"; this.palco.emit("mundo-estado", "caido"); }
          const c = this.ragdoll.centro(this._v);
          this.sombra.position.set(c.x, this.alturaDoChao(c) + 0.012, c.z);
          return;
        }
      }
      let lado = (t.has("direita") ? 1 : 0) - (t.has("esquerda") ? 1 : 0) + this.direcional.x;
      let frente = (t.has("frente") ? 1 : 0) - (t.has("tras") ? 1 : 0) + this.direcional.y;
      const forca = Math.hypot(lado, frente);
      if (forca > 1) { lado /= forca; frente /= forca; }
      const correndo = (t.has("correr") || this.correrFixo || Math.hypot(this.direcional.x, this.direcional.y) > 0.92) && forca > 0.1;
      // em relação à câmera: "frente" é para longe dela
      const s = Math.sin(this.cam.giro), c = Math.cos(this.cam.giro);
      const mx = -s * frente + c * lado, mz = -c * frente - s * lado;
      const rapidez = (correndo ? 4.4 : 1.7) * esc * this.cfg.velocidade;
      if (!this.voando) {
        const acel = 1 - Math.exp(-dt * (this.noChao ? 12 : 2.5));
        this.vel.x += (mx * rapidez - this.vel.x) * acel;
        this.vel.z += (mz * rapidez - this.vel.z) * acel;
      }
      this.olharCabeca = this.primeira ? limitar(this.cam.altura, -0.9, 1.1) : 0;
      if (this.primeira) {
        // em primeira pessoa, o corpo olha para onde a câmera olha (e anda de lado e de costas)
        let d = this.cam.giro + Math.PI - this.rumo;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        this.rumo += d * (1 - Math.exp(-dt * 20));
        const info = this.palco.anim.info;
        if (forca > 0.1 && info && info.tipo === "movimento" && this.palco.anim.tocando) this.palco.pararMovimento(0.25);
      } else if (forca > 0.1) {
        // vira para onde anda
        const alvo = Math.atan2(mx, mz);
        let d = alvo - this.rumo;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        this.rumo += d * (1 - Math.exp(-dt * 12));
        // andar interrompe um movimento do pacote que estivesse tocando (uma dança, por exemplo)
        const info = this.palco.anim.info;
        if (info && info.tipo === "movimento" && this.palco.anim.tocando) this.palco.pararMovimento(0.25);
      }
      if (this.voando) { this.voar(dt, mx, mz, esc); return; }
      if (this.querPular && (this.noChao || (this.tempoNoAr || 0) < 0.14)) { this.vel.y = Math.sqrt(2 * 22 * esc * 0.95 * esc); this.noChao = false; this.tempoNoAr = 0.2; }
      this.querPular = false;
      // gravidade e colisão, em passos pequenos (para não atravessar paredes finas)
      const passos = 5, h = dt / passos, estavaNoAr = !this.noChao;
      let maisRapido = 0;
      for (let i = 0; i < passos; i++) {
        maisRapido = Math.min(maisRapido, this.vel.y);
        // no chão, um empurrãozinho para baixo mantém a cápsula encostada (e descendo rampas sem quicar)
        this.vel.y = this.noChao && this.vel.y <= 0 ? -22 * esc * h : this.vel.y - 22 * esc * h;
        raiz.position.addScaledVector(this.vel, h);
        this.colidir(h);
      }
      // despencou de muito alto (uns 6 m): cai como boneco de pano
      if (estavaNoAr && this.noChao && this.cfg.ragdollQueda !== false && maisRapido < -Math.sqrt(2 * 22 * esc * 6 * esc) && this.ragdoll) {
        raiz.rotation.y = this.rumo;
        this.ragdoll.cair(new window.THREE.Vector3(this.vel.x, maisRapido * 0.25, this.vel.z));
      }
      this.tempoNoAr = this.noChao ? 0 : (this.tempoNoAr || 0) + dt;
      raiz.rotation.y = this.rumo;
      // caiu para fora do mapa: volta ao começo
      if (raiz.position.y < this.caixa.min.y - 25 * esc) this.partida();
      // estado (para o movimento)
      const vh = Math.hypot(this.vel.x, this.vel.z);
      // "no ar" só depois de um instante (um degrau ou uma lombada não contam como pulo)
      const novo = this.tempoNoAr > 0.14 ? "pulando" : vh < 0.25 * esc ? "parado" : correndo ? "correndo" : "andando";
      const k = 1 - Math.exp(-dt * 10);
      this.pesoAndar += ((novo === "andando" || novo === "correndo" ? 1 : 0) - this.pesoAndar) * k;
      this.pesoCorrer += ((novo === "correndo" ? 1 : 0) - this.pesoCorrer) * k;
      this.pesoPulo += ((novo === "pulando" ? 1 : 0) - this.pesoPulo) * k;
      this.fase += dt * (5.6 + 3.6 * this.pesoCorrer) * Math.max(0.4, Math.min(1.6, vh / Math.max(0.1, rapidez)));
      if (novo !== this.estado) { this.estado = novo; this.palco.emit("mundo-estado", novo); }
      this.trocarClip(vh, rapidez);
      // sombra no chão
      this.sombra.position.set(raiz.position.x, this.alturaDoChao(raiz.position) + 0.012, raiz.position.z);
      this.sombra.scale.setScalar(this.altura * 0.55 * Math.max(0.4, 1 - (raiz.position.y - this.sombra.position.y) * 0.5));
    }
    /** As plantas (quem está perto delas e o vento) e os objetos com física. */
    atualizarFisica(dt) {
      if (!this.mapa) return;
      if (this.plantas && this.plantas.plantas.length) {
        const pessoas = [];
        if (this.palco.vrm) pessoas.push({ p: this.palco.raiz.position, raio: this.raio });
        if (this.outros) {
          const eu = this.palco.raiz.position;
          const outros = this.outros().slice().sort((a, b) => a.p.distanceToSquared(eu) - b.p.distanceToSquared(eu));
          for (const o of outros) pessoas.push({ p: o.p, raio: o.raio });
        }
        C.colisao.atualizar(this.plantas, pessoas, performance.now() / 1000);
      }
      if (this.fisica && this.fisica.corpos.length) {
        this.fisica.passo(dt);
        if (this.botaoPegar) {
          const pode = this.andando && (this.fisica.segurando || (!this.temItemNaMao() && this.fisica.maisPerto()));
          if (this.botaoPegar.hidden === !!pode) this.botaoPegar.hidden = !pode;
          this.botaoPegar.classList.toggle("segurando", !!this.fisica.segurando);
        }
      }
    }
    /** Um quadro voando: anda para onde a câmera olha, Espaço sobe, C desce, Shift vai mais rápido; nada de gravidade nem paredes. */
    voar(dt, mx, mz, esc) {
      const raiz = this.palco.raiz, t = this.teclas;
      const sobe = (t.has("pular") ? 1 : 0) - (t.has("descer") ? 1 : 0);
      const rapidez = (t.has("correr") || this.correrFixo ? 10 : 4) * esc * this.cfg.velocidade, k = 1 - Math.exp(-dt * 8);
      this.vel.x += (mx * rapidez - this.vel.x) * k;
      this.vel.z += (mz * rapidez - this.vel.z) * k;
      this.vel.y += (sobe * rapidez * 0.8 - this.vel.y) * k;
      raiz.position.addScaledVector(this.vel, dt);
      raiz.rotation.y = this.rumo;
      this.noChao = false;
      this.tempoNoAr = 0;
      this.querPular = false;
      // parada no ar (o movimento de "parado" do pacote, se houver)
      const kk = Math.exp(-dt * 10);
      this.pesoAndar *= kk;
      this.pesoCorrer *= kk;
      this.pesoPulo *= kk;
      if (this.estado !== "parado") { this.estado = "parado"; this.palco.emit("mundo-estado", "parado"); }
      this.trocarClip(0, 1);
      this.sombra.position.set(raiz.position.x, this.alturaDoChao(raiz.position) + 0.012, raiz.position.z);
      this.sombra.scale.setScalar(this.altura * 0.55 * Math.max(0.4, 1 - (raiz.position.y - this.sombra.position.y) * 0.5));
    }
    alturaDoChao(p) {
      const T = window.THREE;
      if (!this.colisor) return 0;
      this._raio.origin.set(p.x, p.y + this.altura * 0.5, p.z);
      this._raio.direction.set(0, -1, 0);
      const toque = this.colisor.geometry.boundsTree.raycastFirst(this._raio, T.DoubleSide);
      return toque ? toque.point.y : p.y;
    }
    /** A personagem é uma cápsula em pé; empurra para fora de tudo que ela encostar. */
    colidir(h) {
      const T = window.THREE, raiz = this.palco.raiz, r = this.raio, alto = Math.max(this.altura, r * 2.2);
      if (!this.colisor) {
        // chão simples
        if (raiz.position.y <= 0 && this.vel.y <= 0) { raiz.position.y = 0; this.vel.y = 0; this.noChao = true; } else this.noChao = false;
        this.colidirPessoas();
        return;
      }
      const seg = this._seg, caixa = this._caixa;
      seg.start.set(raiz.position.x, raiz.position.y + r, raiz.position.z);
      seg.end.set(raiz.position.x, raiz.position.y + alto - r, raiz.position.z);
      caixa.makeEmpty();
      caixa.expandByPoint(seg.start);
      caixa.expandByPoint(seg.end);
      caixa.min.addScalar(-r);
      caixa.max.addScalar(r);
      const pTri = this._v, pCap = this._v2;
      this.colisor.geometry.boundsTree.shapecast({
        intersectsBounds: (b) => b.intersectsBox(caixa),
        intersectsTriangle: (tri) => {
          const d = tri.closestPointToSegment(seg, pTri, pCap);
          if (d < r) {
            const fundo = r - d, dir = pCap.sub(pTri).normalize();
            seg.start.addScaledVector(dir, fundo);
            seg.end.addScaledVector(dir, fundo);
          }
        },
      });
      // quanto a cápsula foi empurrada
      const novo = pTri.copy(seg.start);
      novo.y -= r;
      const desl = pCap.subVectors(novo, raiz.position);
      // empurrada para cima = está pisando em algo
      this.noChao = desl.y > Math.abs(h * this.vel.y * 0.25);
      const tam = Math.max(0, desl.length() - 1e-5);
      desl.normalize().multiplyScalar(tam);
      raiz.position.add(desl);
      if (!this.noChao) { desl.normalize(); this.vel.addScaledVector(desl, -desl.dot(this.vel)); }
      else this.vel.y = 0;
      this.colidirPessoas();
      void T;
    }
    /** As pessoas da sala são cilindros em pé: quem encosta é empurrado para fora (ninguém atravessa ninguém). */
    colidirPessoas() {
      if (!this.outros || this.voando) return;
      const raiz = this.palco.raiz, p = raiz.position;
      for (const o of this.outros()) {
        if (o.caido) continue; // quem está caído (boneco de pano) não segura ninguém: dá para passar por cima e arrastar
        if (Math.abs(p.y - o.p.y) > Math.max(this.altura, o.altura) * 0.9) continue; // um em cima do outro (num andar de cima)
        const dx = p.x - o.p.x, dz = p.z - o.p.z, dist = Math.hypot(dx, dz), raio = this.raio + o.raio;
        if (dist >= raio) continue;
        // bem no mesmo lugar (entrou junto): sai para trás de onde olha
        const nx = dist > 1e-4 ? dx / dist : -Math.sin(this.rumo), nz = dist > 1e-4 ? dz / dist : -Math.cos(this.rumo);
        p.x += nx * (raio - dist);
        p.z += nz * (raio - dist);
        const contra = this.vel.x * nx + this.vel.z * nz;
        if (contra < 0) { this.vel.x -= contra * nx; this.vel.z -= contra * nz; }
      }
    }

    // ── o movimento do andar ────────────────────────────────────────
    /** Movimentos do pacote no lugar do andar próprio: {parado, andando, correndo, pulando} → AnimationClip (ou null). */
    definirClips(clips) { this.clips = clips || {}; this.clipTocando = null; if (this.palco.anim.info && this.palco.anim.info.tipo === "andar") this.palco.anim.parar(0.2); }
    trocarClip(vh, rapidez) {
      const an = this.palco.anim;
      if (an.info && an.info.tipo === "movimento" && an.tocando) { this.clipTocando = null; return; } // uma dança tocando: fica
      const clip = this.clips[this.estado] || null;
      if (clip !== this.clipTocando) {
        this.clipTocando = clip;
        if (clip) an.tocar(clip, { repetir: this.estado !== "pulando", transicao: 0.22, noLugar: true, info: { tipo: "andar", estado: this.estado } });
        else if (an.info && an.info.tipo === "andar") an.parar(0.22);
      }
      if (clip && (this.estado === "andando" || this.estado === "correndo")) an.definirVelocidade(limitar(vh / Math.max(0.1, rapidez), 0.5, 1.5));
    }
    /** O andar/correr/pular próprio, por cima da pose de descanso. Devolve quanto ele vale (0 a 1). */
    posar(pose, quadril, dt, pesoMov) {
      return C.poseDeAndar(pose, quadril, { fase: this.fase, andar: this.pesoAndar, correr: this.pesoCorrer, pulo: this.pesoPulo, subindo: this.vel.y > 0, altura: this.altura },
        1 - Math.min(1, pesoMov)); // um movimento do pacote tocando manda
    }

    // ── câmeras: terceira pessoa, no ombro e primeira pessoa ────────
    camera(dt) {
      const T = window.THREE, cam = this.palco.camera, raiz = this.palco.raiz, k = this.cam, esc = this.altura / 1.5;
      if (this.emVR) { this.esconderCabeca(true); return; } // no VR, a câmera é a cabeça de quem joga (js/vr.js)
      const primeira = this.cfg.camera === "primeira";
      this.esconderCabeca(primeira);
      if (primeira) { this.cameraPrimeira(dt); return; }
      const ombro = this.cfg.camera === "ombro";
      if (cam.fov !== 50 || cam.near !== 0.05) { cam.fov = 50; cam.near = 0.05; cam.updateProjectionMatrix(); }
      const alvo = this.caido ? this.ragdoll.centro(this._v) : this._v.copy(raiz.position).setY(raiz.position.y + this.altura * 0.82);
      alvo.y += (ombro ? 0.08 : +this.cfg.camAltura || 0) * esc;
      k.alvo.lerp(alvo, 1 - Math.exp(-dt * 14));
      const ca = Math.cos(k.altura);
      const dir = this._v2.set(Math.sin(k.giro) * ca, Math.sin(k.altura), Math.cos(k.giro) * ca);
      // para o lado (no ombro, ou o ajuste da terceira pessoa): a direita de quem olha
      const lado = (ombro ? (this.cfg.ombroLado < 0 ? -1 : 1) * (+this.cfg.ombroAfastar || 0.5) : +this.cfg.camLado || 0) * esc;
      const centro = (this._centro = this._centro || new T.Vector3()).copy(k.alvo);
      if (Math.abs(lado) > 1e-3) {
        const direita = (this._dir = this._dir || new T.Vector3()).set(Math.cos(k.giro), 0, -Math.sin(k.giro));
        let afastar = lado;
        if (this.colisor) { // o ponto ao lado não entra numa parede
          this._raio.origin.copy(k.alvo);
          this._raio.direction.copy(direita).multiplyScalar(Math.sign(lado));
          const toque = this.colisor.geometry.boundsTree.raycastFirst(this._raio, T.DoubleSide);
          if (toque && toque.distance < Math.abs(lado) + 0.15) afastar = Math.sign(lado) * Math.max(0, toque.distance - 0.15);
        }
        centro.addScaledVector(direita, afastar);
      }
      let dist = ombro ? Math.max(0.8, (+this.cfg.ombroDistancia || 1.8)) * esc : k.dist;
      if (this.colisor) {
        // a câmera não atravessa as paredes: chega mais perto
        this._raio.origin.copy(centro);
        this._raio.direction.copy(dir);
        const toque = this.colisor.geometry.boundsTree.raycastFirst(this._raio, T.DoubleSide);
        if (toque && toque.distance < dist + 0.2) dist = Math.max(0.25, toque.distance - 0.2);
      }
      cam.position.copy(centro).addScaledVector(dir, dist);
      cam.lookAt(centro);
      // a luz acompanha a câmera, de cima (com a luz realista, quem manda é o sol: palco.atualizarLuz)
      const luz = this.palco.luz;
      if (!this.palco.luzSol) {
        luz.position.copy(k.alvo).addScaledVector(dir, 2).add(this._v.set(0.6, 2.2, 0));
        luz.target.position.copy(k.alvo);
        luz.target.updateMatrixWorld();
      }
    }
    /**
     * Primeira pessoa: a câmera nos olhos. Olhando para baixo aparece o corpo (a cabeça some só para quem joga). Andando,
     * ela olha para onde a pessoa arrasta; quando a cabeça gira bem mais que isso (um mortal, uma dança, o boneco de
     * pano), a câmera segue a cabeça.
     */
    cameraPrimeira(dt) {
      const T = window.THREE, p = this.palco, cam = p.camera, k = this.cam, esc = this.altura / 1.5;
      const fov = limitar(+this.cfg.fovPrimeira || 75, 50, 110);
      if (cam.fov !== fov || cam.near !== 0.02) { cam.fov = fov; cam.near = 0.02; cam.updateProjectionMatrix(); }
      const cabeca = p.nos && p.nos.head;
      if (!cabeca) return;
      cabeca.updateWorldMatrix(true, false);
      // a rotação da cabeça no espaço canônico (no VRM 0.x, o modelo está virado: desfaz)
      const qc = (this._qc = this._qc || new T.Quaternion()), vira = (this._vira = this._vira || new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI));
      cabeca.getWorldQuaternion(qc);
      if (p.v0) qc.multiply(vira);
      // os olhos: um pouco acima e à frente do osso da cabeça
      const olhos = (this._olhos = this._olhos || new T.Vector3());
      cabeca.getWorldPosition(olhos).add(this._v.set(0, 0.075 * esc, 0.1 * esc).applyQuaternion(qc));
      // para onde olhar: o giro e a altura do arrasto; e para onde a cabeça aponta de verdade
      const firme = (this._firme = this._firme || new T.Quaternion()).setFromEuler(this._e.set(-k.altura, k.giro, 0, "YXZ"));
      const daCabeca = (this._daCabeca = this._daCabeca || new T.Quaternion()).copy(qc).multiply(vira);
      const longe = 2 * Math.acos(Math.min(1, Math.abs(firme.dot(daCabeca)))); // o quanto a cabeça saiu do olhar (radianos)
      const seguir = this.caido ? 1 : limitar((longe - 0.35) / 0.55, 0, 1);
      this.seguirCabeca = (this.seguirCabeca || 0) + (seguir - (this.seguirCabeca || 0)) * (1 - Math.exp(-dt * 10));
      cam.quaternion.copy(firme).slerp(daCabeca, this.seguirCabeca);
      cam.position.copy(olhos);
      k.alvo.copy(olhos);
      const luz = p.luz;
      if (!p.luzSol) {
        luz.position.copy(olhos).add(this._v.set(0.6, 2.2, 0.6));
        luz.target.position.copy(olhos);
        luz.target.updateMatrixWorld();
      }
    }
    /** Em primeira pessoa, a cabeça (e o cabelo preso nela) some só para quem joga: senão a câmera fica dentro dela. */
    esconderCabeca(sim) {
      const osso = this.palco.ossoBruto && this.palco.ossoBruto("head");
      if (!osso) return;
      if (sim) {
        if (osso.scale.x > 1e-3) this._escalaCabeca = osso.scale.clone();
        osso.scale.setScalar(1e-4);
      } else if (this._escalaCabeca) {
        osso.scale.copy(this._escalaCabeca);
        this._escalaCabeca = null;
      }
    }

    // ── cenário: abrir, ajustar, tirar ──────────────────────────────
    /**
     * Abre um cenário. arquivos: Map caminho → Blob (um .glb sozinho, ou o modelo com as texturas ao lado).
     * info: {id, nome, principal, ajuste}. Devolve {triangulos, tamanho: [x, y, z]}.
     */
    async abrirMapa(arquivos, info) {
      const T = window.THREE, V = window.CompanhiaVRM;
      // cada abertura tem a sua vez: escolher outro cenário (ou tirar o cenário) enquanto este abre faz este desistir
      // (antes, o que terminasse por último ficava, mesmo que fosse o escolhido antes)
      const vez = (this.vezMapa = (this.vezMapa || 0) + 1);
      const nomes = [...arquivos.keys()];
      const principal = info.principal && arquivos.has(info.principal) ? info.principal
        : nomes.filter((n) => MODELO.test(n)).sort((a, b) => (/\.gl(b|tf)$/i.test(b) - /\.gl(b|tf)$/i.test(a)) || arquivos.get(b).size - arquivos.get(a).size)[0];
      if (!principal) throw new Error("Não achei um modelo 3D de cenário (.glb, .gltf, .fbx ou .obj) nesses arquivos.");
      // os arquivos ao lado do modelo (texturas, .bin) saem do próprio pacote, pelo nome
      const urls = [];
      const porNome = new Map(nomes.map((n) => [n.split("/").pop().toLowerCase(), n]));
      const base = principal.includes("/") ? principal.replace(/[^/]+$/, "") : "";
      const gerente = new T.LoadingManager();
      gerente.setURLModifier((url) => {
        if (/^data:/i.test(url) || urls.includes(url) || /^blob:[^/]*\/\/[^/]+\/[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(url)) return url; // dados embutidos e objetos de verdade (as texturas de dentro de um .glb)
        let limpo = url;
        try { limpo = decodeURIComponent(url); } catch (e) { /* fica como veio */ }
        limpo = limpo.replace(/^blob:/i, "").replace(/^.*?:\/\/[^/]+\//, "").replace(/\\/g, "/").replace(/^(\.\/)+/, "").replace(/[?#].*$/, "");
        const achado = arquivos.has(base + limpo) ? base + limpo : arquivos.has(limpo) ? limpo : porNome.get(limpo.split("/").pop().toLowerCase());
        if (!achado) return PIXEL; // textura que não veio: um ponto branco, sem erro
        const u = URL.createObjectURL(arquivos.get(achado));
        urls.push(u);
        return u;
      });
      let objeto;
      const tipo = principal.split(".").pop().toLowerCase();
      try {
        if (tipo === "glb" || tipo === "gltf") {
          const carregador = C.carregadorGLTF(gerente); // com o specular/glossiness das exportações antigas do Sketchfab
          const u = URL.createObjectURL(arquivos.get(principal));
          urls.push(u);
          try { const gltf = await carregador.loadAsync(u); objeto = gltf.scene; objeto.animations = gltf.animations || []; }
          catch (e) { throw new Error("Não consegui abrir o cenário: " + e.message); }
          finally { carregador.soltar(); }
        } else if (tipo === "fbx") {
          objeto = new V.FBXLoader(gerente).parse(await arquivos.get(principal).arrayBuffer(), "");
        } else {
          objeto = new V.OBJLoader(gerente).parse(await arquivos.get(principal).text());
          objeto.traverse((o) => { if (o.isMesh) o.material = new T.MeshStandardMaterial({ color: 0xb8bcc8, roughness: 0.9 }); });
        }
      } finally { setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 30000); }
      let triangulos = 0;
      objeto.traverse((o) => {
        if (!o.isMesh) return;
        o.frustumCulled = true;
        o.castShadow = o.receiveShadow = true; // só valem com "Luz e sombras realistas" ligada
        // malha sem normais (o glTF permite: fica facetada): sem elas a conta da sombra dá "não é número" e a sombra some
        if (o.geometry && o.geometry.attributes.position && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
        const g = o.geometry;
        triangulos += g.index ? g.index.count / 3 : (g.attributes.position ? g.attributes.position.count / 3 : 0);
      });
      if (!triangulos) throw new Error("Esse arquivo não tem nenhuma malha para servir de cenário.");
      if (vez !== this.vezMapa) { soltarModelo(objeto); return null; }
      this.tirarMapa();
      this.mapa = objeto;
      this.prepararAnimacoes(objeto);
      // o que a conversão escreveu (uma cena do Unity em metros, o ponto de nascer) e as plantas que dobram
      let webc = null;
      objeto.traverse((o) => { if (!webc && o.userData.webc && o.userData.webc.versao) webc = o.userData.webc; });
      this.webc = webc;
      this.plantas = C.colisao ? C.colisao.preparar(objeto) : null;
      this.info = { id: info.id || null, nome: info.nome || principal.split("/").pop(), principal, ajuste: Object.assign({ escala: 0, giro: 0, deitado: false, posicao: [0, 0, 0], partida: null }, info.ajuste || {}) };
      // tamanho: os FBX costumam vir em centímetros; um mapa "gigante" ou "minúsculo" é ajustado para caber uma pessoa
      const bruto = new T.Box3().setFromObject(objeto).getSize(new T.Vector3());
      const maior = Math.max(bruto.x, bruto.y, bruto.z) || 1;
      if (!this.info.ajuste.escala) this.info.ajuste.escala = webc ? 1 : maior > 2000 ? 0.01 : maior < 1 ? +(8 / maior).toPrecision(2) : 1; // a cena do Unity já vem em metros
      this.palco.cena.add(objeto);
      this.prepararParticulas(objeto, vez); // as partículas da cena do Unity (js/particulas.js), nos extras do .glb
      if (this.luzes) this.luzes.preparar(objeto); // as luzes do arquivo saem da cena (quem acende é js/luzes.js) e as outras são achadas
      this.luzDoAmbiente();
      this.aplicarAjuste();
      if (this.fisica) this.fisica.carregar(objeto); // os corpos saem do mapa e passam a cair, rolar e ser pegos
      this.atualizarCeu();
      if (this.andando) { this.chao.visible = false; this.partida(); } else this.partida();
      this.palco.enquadrar();
      this.palco.emit("mapa", this.info);
      if (this.luzes) this.luzes.aoAbrir();
      return { triangulos: Math.round(triangulos), tamanho: this.caixa.getSize(new T.Vector3()).toArray().map((v) => +v.toFixed(1)) };
    }
    /** Aplica o tamanho, o giro e a posição do cenário e refaz a colisão. */
    aplicarAjuste() {
      const T = window.THREE, V = window.CompanhiaVRM;
      if (!this.mapa) return;
      if (this.luzes) this.luzes.antesDoAjuste(); // a luz calculada sai (o mapa vai mudar de lugar ou de tamanho)
      const a = this.info.ajuste, pos = Array.isArray(a.posicao) ? a.posicao : [];
      this.mapa.scale.setScalar(limitar(+a.escala || 1, 1e-4, 1e4));
      this.mapa.position.set(limitar(+pos[0] || 0, -1e4, 1e4), limitar(+pos[1] || 0, -1e4, 1e4), limitar(+pos[2] || 0, -1e4, 1e4));
      this.mapa.rotation.set(a.deitado ? -Math.PI / 2 : 0, (+a.giro || 0) * Math.PI / 180, 0, "YXZ"); // deitado: o arquivo veio com o Z para cima
      this.mapa.updateMatrixWorld(true);
      this.caixa.setFromObject(this.mapa);
      if (this.colisor) { this.colisor.geometry.dispose(); this.colisor = null; }
      // todas as malhas viram uma só (só as posições), com a árvore que acelera a colisão
      // as peças que se mexem (as animadas) não entram: a colisão é a do mapa parado (a não ser que quase tudo se mexa)
      const todas = [];
      // só o que segura a pessoa (as plantas e as peças sem colisor do Unity atravessam; os corpos com física se mexem)
      const dentroDeCorpo = (o) => { for (let x = o; x; x = x.parent) if (x.userData.webc && x.userData.webc.corpo) return true; return false; };
      this.mapa.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.attributes.position && o.visible && (!C.colisao || C.colisao.colide(o)) && !dentroDeCorpo(o)) todas.push(o); });
      const paradas = todas.filter((o) => !o.isSkinnedMesh && !o.userData.animado);
      const malhas = paradas.length >= todas.length * 0.4 ? paradas : todas;
      if (!malhas.length) { this.colisor = null; if (this.luzes) this.luzes.depoisDoAjuste(); return; } // nada sólido: só o chão
      const gerador = new V.StaticGeometryGenerator(malhas);
      gerador.attributes = ["position"];
      const geo = gerador.generate();
      geo.boundsTree = new V.MeshBVH(geo);
      this.colisor = new T.Mesh(geo);
      if (this.fisica && this.fisica.corpos.length) this.fisica.reiniciar(); // os objetos voltam para o lugar (o mapa mudou)
      if (this.luzes) this.luzes.depoisDoAjuste();
    }
    /**
     * Um ajuste novo do cenário que chegou de fora (o dono da sala mexeu): aplica sem abrir o arquivo de novo. Se o mapa
     * mudou de tamanho, de giro ou de lugar, a personagem volta ao ponto de partida (para não ficar dentro de uma parede).
     */
    trocarAjuste(novo) {
      if (!this.mapa || !novo) return;
      const forma = (a) => JSON.stringify([+a.escala || 0, +a.giro || 0, !!a.deitado, (Array.isArray(a.posicao) ? a.posicao : [0, 0, 0]).map((v) => +v || 0)]);
      const a = this.info.ajuste, antes = forma(a);
      this.info.ajuste = Object.assign({ escala: 0, giro: 0, deitado: false, posicao: [0, 0, 0], partida: null }, novo);
      if (!this.info.ajuste.escala) this.info.ajuste.escala = a.escala; // "automático": o que já tinha sido calculado
      if (this.luzes) this.luzes.lerAjuste(); // as luzes postas ou apagadas pelo dono da sala
      if (forma(this.info.ajuste) === antes) return;
      this.aplicarAjuste();
      this.partida();
      if (!this.andando) this.palco.enquadrar();
    }
    /** Reflexos e luz ambiente para os materiais do cenário (uma sala clara neutra). */
    luzDoAmbiente() {
      const T = window.THREE, V = window.CompanhiaVRM;
      if (this.palco.cena.environment) return;
      try {
        const pmrem = new T.PMREMGenerator(this.palco.renderer);
        this.palco.cena.environment = pmrem.fromScene(new V.RoomEnvironment(), 0.04).texture;
        this.palco.cena.environmentIntensity = 0.7;
        pmrem.dispose();
      } catch (e) { console.warn("ambiente", e); }
    }
    /**
     * As animações do mapa (moinho, água, portas, bichos...): tocam sem parar e, numa sala, no mesmo ponto para todos (pelo
     * relógio do servidor). As peças animadas ficam marcadas (userData.animado): fora da colisão e da luz calculada.
     */
    prepararAnimacoes(objeto) {
      const T = window.THREE;
      this.mixer = null;
      this.animacoes = (objeto.animations || []).filter((c) => c && c.tracks && c.tracks.length && c.duration > 0);
      if (!this.animacoes.length) return;
      const alvos = new Set();
      for (const c of this.animacoes) for (const t of c.tracks) { try { alvos.add(T.PropertyBinding.parseTrackName(t.name).nodeName); } catch (e) { /* trilha estranha */ } }
      objeto.traverse((o) => {
        for (let p = o; p && p !== objeto.parent; p = p.parent) if (alvos.has(p.name) || alvos.has(p.uuid)) { o.userData.animado = true; break; }
        if (o.isSkinnedMesh) o.userData.animado = true;
      });
      this.mixer = new T.AnimationMixer(objeto);
      for (const c of this.animacoes) this.mixer.clipAction(c).play();
      this.atualizarAnimacoes();
    }
    /** O ponto das animações do mapa: o relógio (o da sala, se estiver numa) — assim todos veem o moinho na mesma posição. */
    atualizarAnimacoes() {
      if (!this.mixer) return;
      const agora = (C.relogioDaSala ? C.relogioDaSala() : Date.now() / 1000) % 86400;
      this.mixer.setTime(agora);
    }
    tirarMapa() {
      this.vezMapa = (this.vezMapa || 0) + 1; // (o cenário que ainda estava abrindo não entra mais)
      if (!this.mapa) return;
      if (this.mixer) { this.mixer.stopAllAction(); this.mixer.uncacheRoot(this.mapa); this.mixer = null; }
      this.animacoes = [];
      if (this.luzes) this.luzes.limpar();
      if (this.particulas) { for (const ef of this.particulas) ef.descartar(); this.particulas = []; }
      this.palco.cena.remove(this.mapa);
      soltarModelo(this.mapa);
      if (this.colisor) { this.colisor.geometry.dispose(); this.colisor = null; }
      if (this.fisica) this.fisica.limpar();
      this.plantas = null;
      this.webc = null;
      this.mapa = null;
      this.atualizarCeu();
      this.info = null;
      this.caixa.min.set(-30, 0, -30);
      this.caixa.max.set(30, 3, 30);
      this.chao.visible = this.andando;
      this.partida();
      this.palco.enquadrar();
      this.palco.emit("mapa", null);
    }
  }
  C.Mundo = Mundo;

  // ── Cenários guardados no aparelho ──────────────────────────────────
  C.mapas = {
    MODELO,
    async lista() { return (await LNUX.guardado.ler(LISTA)) || []; },
    /** Guarda um cenário: arquivos = Map caminho → Blob. Devolve o registro {id, nome, principal, tamanho, ajuste}. */
    async guardar(nome, arquivos, principal) {
      const id = LNUX.id("m");
      const itens = [...arquivos];
      const reg = { id, nome, principal: principal || null, tamanho: itens.reduce((s, [, b]) => s + b.size, 0), criado: Date.now(), ajuste: { escala: 0, giro: 0, partida: null } };
      await LNUX.guardado.gravar(chaveMapa(id), { arquivos: itens });
      const l = await C.mapas.lista();
      l.push(reg);
      await LNUX.guardado.gravar(LISTA, l);
      return reg;
    },
    async ler(id) { const r = await LNUX.guardado.ler(chaveMapa(id)); return r ? new Map(r.arquivos) : null; },
    async atualizar(reg) { const l = await C.mapas.lista(); const i = l.findIndex((x) => x.id === reg.id); if (i >= 0) { l[i] = { ...l[i], ...reg }; await LNUX.guardado.gravar(LISTA, l); } },
    async apagar(id) { await LNUX.guardado.apagar(chaveMapa(id)); await LNUX.guardado.gravar(LISTA, (await C.mapas.lista()).filter((x) => x.id !== id)); },
    /**
     * Arquivos escolhidos pela pessoa → Map caminho → Blob pronto para abrir. Abre ZIP e .unitypackage; explica
     * os formatos que não dá para abrir (mundos publicados do VRChat, cenas do Unity).
     */
    async preparar(arquivos) {
      const saida = new Map();
      for (const [nome, blob] of arquivos) {
        if (/\.(vrcw|vrca|unity3d|assetbundle|bundle)$/i.test(nome)) {
          const e = new Error("Esse é um mundo (ou avatar) já publicado do VRChat/Unity: um pacote fechado do motor Unity, que não abre fora dele. " +
            "Para usar um cenário aqui, abra o arquivo do projeto: o .blend do Blender, .fbx, .obj, .dae, glTF/GLB (no Unity, com o UnityGLTF ou \"Export GLB\") " +
            "ou o .unitypackage do mundo, e o WEBC lista os modelos de dentro e converte tudo para .glb.");
          e.explicacao = true;
          throw e;
        }
        if (/\.unity$/i.test(nome) && arquivos.size === 1) { const e = new Error("Uma cena do Unity (.unity) só diz onde cada peça fica; os modelos estão em outros arquivos. Exporte a cena em glTF/GLB (UnityGLTF) e abra o .glb aqui."); e.explicacao = true; throw e; }
        if (/\.(zip|7z|rar)$/i.test(nome)) for (const [c, b] of await C.pacoteDoZip(blob)) saida.set(c, b);
        else if (/\.unitypackage$/i.test(nome)) {
          // a ficha (.meta) e os guids de cada arquivo vão junto: a cena (.unity), os prefabs e os materiais (.mat) usam
          const pacote = await C.lerUnityPackage(blob);
          for (const [c, b] of pacote) saida.set(c, b);
          saida.metas = new Map([...(saida.metas || []), ...pacote.metas]);
          saida.guids = new Map([...(saida.guids || []), ...pacote.guids]);
          saida.previas = new Map([...(saida.previas || []), ...(pacote.previas || [])]);
        } else saida.set(nome, blob);
      }
      // o céu (skybox) das cenas e os materiais de céu: lidos antes de os shaders saírem (js/ceu.js)
      if (C.ceus) { try { saida.ceus = await C.ceus.lerPacote(saida); } catch (e) { console.warn("céu do pacote", e); } }
      // ficam as cenas, os prefabs, os materiais (.mat), os materiais de física e, com uma cena, as malhas guardadas pelo
      // e texturas guardadas pelo Unity (.asset em ".../Mesh/" e ".../Texture2D/", ou todas se não houver essas pastas)
      const temCena = [...saida.keys()].some((n) => /\.unity$/i.test(n)), pastaMesh = [...saida.keys()].some((n) => /\/Mesh\/[^/]+\.asset$/i.test(n));
      for (const n of [...saida.keys()]) {
        if (/\.asset$/i.test(n) && temCena && (!pastaMesh || /\/(Mesh|Texture2D)\//i.test(n))) continue;
        if (/(^|\/)(__MACOSX|\.DS_Store)/.test(n) || /\.(meta|cs|shader|asset|anim|controller|dll|overrideController|mask|lighting|cginc|hlsl)$/i.test(n)) saida.delete(n);
      }
      return saida;
    },
    modelos(arquivos) { return C.conversor.modelos(arquivos); },
  };
})();
