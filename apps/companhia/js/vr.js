/*
 * WEBC — o jogo no óculos de realidade virtual (Meta Quest e outros), pelo WebXR do navegador.
 *
 * No navegador do Quest aparece o botão "VR" no canto do jogo. Entrando:
 *   - a visão é 360°: a cabeça da personagem segue a do óculos (ela some só para quem joga, como na primeira pessoa);
 *     andar de verdade pela sala anda com a personagem, e se abaixar abaixa ela (os pés ficam no chão);
 *   - o tamanho: a altura dos olhos de quem joga vira a dos olhos da personagem (dá para recalibrar no painel);
 *   - as mãos: os controles (ou as mãos de verdade, com o rastreamento de mãos do Quest) levam as mãos da personagem,
 *     com os braços pela IK de dois ossos; os dedos fecham com o gatilho e o aperto (ou seguem os dedos de verdade);
 *   - os controles: analógico esquerdo anda (apertado: correr sempre), direito vira (30°, 45° ou suave; voando, sobe e
 *     desce), A pula, X voa, B abre as ações, Y abre o painel; o aperto (grip) pega e solta os objetos com física do
 *     mapa (soltar com a mão em movimento joga); o gatilho (ou a pinça das mãos) aperta os botões do painel;
 *   - o painel na frente da pessoa: Expressões, Ações (os movimentos do pacote), Movimento (voar, correr, cair,
 *     pular, virar, altura), Bate-papo (as mensagens e um teclado), Opções (as mesmas da janela Opções; o que abre uma
 *     janela da página sai do VR para ela aparecer) e Sair do VR.
 * Na sala, os outros veem a cabeça, os braços, as mãos e os dedos (vão na pose, como na captura pela câmera).
 *
 * C.vr: suportado() → Promise<bool>; ligar(ctx); entrar(palco); sair(); alternar(); ativo.
 *   ctx: palco() (o palco 3D), jogo() (a tela do jogo: as expressões), secoes() (as da janela Opções), usarItem().
 * O palco chama, a cada quadro: antes(dt) → aplicar(pose, dt) (pose canônica, antes de gravar) → ik(dt) (depois de
 * gravar e da IK dos pés) → depois(dt) (antes de desenhar).
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const t = (s, v) => (C.t ? C.t(s, v) : s);
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const embrulhar = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const avisar = (texto, tipo) => { try { if (window.LNUX && LNUX.aviso) LNUX.aviso(texto, tipo); } catch (e) { /* sem avisos */ } };

  const OLHOS_ATRAS = 0.09;  // do meio dos olhos até o pescoço (metros de verdade): o ponto que fica em cima dos pés
  const ZONA_MORTA = 0.15;   // do analógico
  const LADOS = ["left", "right"];
  const DEDOS = ["Index", "Middle", "Ring", "Little"];
  const FALANGES = ["Proximal", "Intermediate", "Distal"];
  const CURVA = [1.2, 1.55, 1.05];                    // o quanto cada falange fecha com a mão toda fechada (radianos)
  const CURVA_POLEGAR = [0.35, 0.55, 0.75];          // metacarpo, proximal, distal
  // as juntas das mãos de verdade (WebXR Hand Input), por dedo da personagem
  const JUNTAS = { Index: "index-finger", Middle: "middle-finger", Ring: "ring-finger", Little: "pinky-finger" };
  const OSSOS_ENVIAR = ["neck", "head", "leftShoulder", "rightShoulder", "leftUpperArm", "leftLowerArm", "leftHand", "rightUpperArm", "rightLowerArm", "rightHand"];
  for (const l of LADOS) {
    for (const d of DEDOS) for (const f of FALANGES) OSSOS_ENVIAR.push(l + d + f);
    for (const f of ["Metacarpal", "Proximal", "Distal"]) OSSOS_ENVIAR.push(l + "Thumb" + f);
  }
  const PERNAS = ["leftUpperLeg", "leftLowerLeg", "leftFoot", "rightUpperLeg", "rightLowerLeg", "rightFoot"];

  // ── vetores de trabalho (criados quando o three.js já carregou) ──
  let k = null;
  function trabalho() {
    if (k) return k;
    const T = window.THREE, v = () => new T.Vector3(), q = () => new T.Quaternion();
    k = { T, a: v(), b: v(), c: v(), d: v(), e: v(), u: v(), p: v(), w: v(), alvo: v(), f: v(), n: v(), x: v(), y: v(),
      q: q(), q2: q(), q3: q(), pq: q(), pi: q(), r: q(), m: new T.Matrix4(), m2: new T.Matrix4(), cima: new T.Vector3(0, 1, 0),
      vira: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI),
      // os da IK de cada quadro (a 72-90 quadros por segundo no óculos, criar objetos a cada quadro faz o coletor de lixo travar)
      pe0: v(), pe1: v(), quer: q(), rq: q(), rqi: q(), canMao: q(), qMao: q(), alvoMao: v(), frente: v(), fora: v(), polo: v(),
      loc: q(), eixo: v(), proj: v(), torcao: q(), meio: q(), h1: v(), h2: v(), h3: v() };
    return k;
  }
  /** Gira um osso por uma rotação dada no mundo (local ← pai⁻¹ · r · pai · local) e atualiza os filhos. */
  function girarNoMundo(osso, r) {
    osso.parent.getWorldQuaternion(k.pq);
    k.pi.copy(k.pq).invert();
    osso.quaternion.premultiply(k.q3.copy(k.pi).multiply(r).multiply(k.pq));
    osso.updateMatrixWorld(true);
  }
  /** Põe um osso numa rotação do mundo (local ← pai⁻¹ · mundo). */
  function porNoMundo(osso, mundo) {
    osso.parent.getWorldQuaternion(k.pq);
    osso.quaternion.copy(k.pq.invert().multiply(mundo));
    osso.updateMatrixWorld(true);
  }
  /**
   * IK analítica de dois ossos (lei dos cossenos): a ponta (c) vai para o alvo; o meio (b) dobra para o lado do polo.
   * Tudo no mundo, nos ossos normalizados (vale igual para os VRM 0.x e 1.0).
   */
  function doisOssos(a, b, c, alvo, polo) {
    a.updateWorldMatrix(true, true);
    const A = a.getWorldPosition(k.a), B = b.getWorldPosition(k.b), P = c.getWorldPosition(k.c);
    const l1 = A.distanceTo(B), l2 = B.distanceTo(P);
    if (l1 < 1e-5 || l2 < 1e-5) return;
    const u = k.u.subVectors(alvo, A);
    let d = u.length();
    if (d < 1e-6) return;
    u.multiplyScalar(1 / d);
    d = limitar(d, Math.abs(l1 - l2) + 1e-4, (l1 + l2) * 0.999);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const p = k.p.copy(polo).addScaledVector(u, -u.dot(polo));
    if (p.lengthSq() < 1e-10) p.set(0, -1, 0).addScaledVector(u, -u.y);
    if (p.lengthSq() < 1e-10) p.set(0, 0, 1);
    p.normalize();
    const E = k.e.copy(A).addScaledVector(u, x).addScaledVector(p, h);
    girarNoMundo(a, k.r.setFromUnitVectors(k.w.subVectors(B, A).normalize(), k.d.subVectors(E, A).normalize()));
    const B2 = b.getWorldPosition(k.b), P2 = c.getWorldPosition(k.c);
    const T2 = k.alvo.copy(A).addScaledVector(u, d);
    girarNoMundo(b, k.r.setFromUnitVectors(k.w.subVectors(P2, B2).normalize(), k.d.subVectors(T2, B2).normalize()));
  }
  /** Rotação que leva a base (frente f0, palma n0) na base (f1, n1): os dois pares já ortonormais. */
  function deBases(f0, n0, f1, n1, alvo) {
    const T = k.T;
    const m0 = k.m.makeBasis(f0, n0, k.x.crossVectors(f0, n0));
    const m1 = k.m2.makeBasis(f1, n1, k.y.crossVectors(f1, n1));
    return alvo.setFromRotationMatrix(m1.multiply(m0.transpose())) || new T.Quaternion();
  }

  // ── o painel dentro do VR (um quadro com um canvas, na frente da pessoa) ──
  const PAINEL_L = 1024, PAINEL_A = 720, PAINEL_M = 0.68; // pixels e largura em metros (de verdade)
  const ABAS = [["expressoes", "Expressões"], ["acoes", "Ações"], ["movimento", "Movimento"], ["papo", "Bate-papo"], ["opcoes", "Opções"]];
  const TECLAS = ["1234567890", "qwertyuiop", "asdfghjklç", "zxcvbnm,.?", "áàâãéêíóôõú"];

  class VR {
    constructor() {
      this.ctx = {};
      this.sessao = null;
      this.palco = null;
      this.ativo = false;
      this.cfg = { virar: "30", andarPor: "cabeca" };
      try { Object.assign(this.cfg, JSON.parse((window.LNUX && LNUX.preferencia && LNUX.preferencia.ler("companhia.vr", "{}")) || "{}")); } catch (e) { /* padrão */ }
    }
    salvarCfg() { try { LNUX.preferencia.gravar("companhia.vr", JSON.stringify(this.cfg)); } catch (e) { /* sem armazenamento */ } }
    ligar(ctx) { this.ctx = ctx || {}; return this; }
    async suportado() {
      try { return !!(navigator.xr && navigator.xr.isSessionSupported && (await navigator.xr.isSessionSupported("immersive-vr"))); } catch (e) { return false; }
    }
    alternar() { return this.ativo ? this.sair() : this.entrar(); }

    // ── entrar e sair ─────────────────────────────────────────────
    async entrar(palco) {
      palco = palco || (this.ctx.palco && this.ctx.palco());
      if (this.ativo || this.entrando) return false;
      if (!palco || !palco.renderer) { avisar(t("Abra o jogo com uma personagem 3D para entrar no VR."), "alerta"); return false; }
      if (!navigator.xr) { avisar(t("Este navegador não tem realidade virtual (WebXR). No Meta Quest, abra o site no navegador do óculos."), "alerta"); return false; }
      this.entrando = true;
      let sessao;
      try {
        sessao = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "bounded-floor", "hand-tracking"] });
      } catch (e) {
        this.entrando = false;
        avisar(t("Não deu para entrar no VR: {erro}", { erro: e && e.message ? e.message : String(e) }), "erro");
        return false;
      }
      try {
        await this.comecar(palco, sessao);
      } catch (e) {
        console.error(e);
        this.entrando = false;
        try { await sessao.end(); } catch (err) { /* já terminou */ }
        this.limpar();
        avisar(t("Não deu para entrar no VR: {erro}", { erro: e && e.message ? e.message : String(e) }), "erro");
        return false;
      }
      this.entrando = false;
      return true;
    }
    async comecar(palco, sessao) {
      trabalho();
      const T = k.T, r = palco.renderer, cam = palco.camera;
      this.palco = palco;
      this.sessao = sessao;
      const recursos = sessao.enabledFeatures;
      this.comChao = !recursos || recursos.includes("local-floor") || recursos.includes("bounded-floor");
      this.chaoRef = this.comChao ? 0 : 1.6; // sem o chão do aparelho: os olhos começam na altura 0 (supõe 1,60 m)
      this.camAntes = { fov: cam.fov, near: cam.near, far: cam.far, zoom: cam.zoom };
      r.xr.enabled = true;
      r.xr.setReferenceSpaceType(this.comChao ? "local-floor" : "local");
      try { r.xr.setFramebufferScaleFactor(1); } catch (e) { /* já numa sessão */ }
      // o "corpo" de quem joga: a câmera e os controles ficam dentro dele (o three.js põe a câmera onde a cabeça está)
      this.rig = new T.Group();
      this.rig.name = "vr-rig";
      palco.cena.add(this.rig);
      this.rig.add(cam);
      cam.near = 0.02;
      cam.updateProjectionMatrix();
      // as mãos (controles, ou as mãos de verdade)
      this.maos = [0, 1].map((i) => this.criarMao(i));
      this.painel = this.criarPainel();
      this.rig.add(this.painel.malha);
      this.giroRig = 0;
      this.esc = 1;
      this.alturaPessoa = 0;      // a altura dos olhos de quem joga (metros de verdade), medida no começo
      this.cab = { pos: new T.Vector3(0, 1.6, 0), q: new T.Quaternion(), ok: false, desde: performance.now() };
      this.pescocoAntes = null;
      this.livre = new T.Vector3().copy(palco.raiz.position);
      this.giroCorpo = null;
      this.virando = false;
      this.queda = 0;
      this.dedos = { left: null, right: null };
      this.botoesAntes = { left: [], right: [], eixo: { left: 0, right: 0 } };
      const mundo = palco.mundo;
      if (mundo) {
        if (!mundo.andando && palco.vrm) mundo.entrar();
        mundo.emVR = true;
      }
      this.aoTerminar = () => this.limpar();
      sessao.addEventListener("end", this.aoTerminar);
      await r.xr.setSession(sessao);
      this.ativo = true;
      palco.vr = this;
      document.documentElement.dataset.vr = "";
      marcarBotao(true);
      palco.emit("vr", true);
    }
    sair() {
      const s = this.sessao;
      if (!s) return false;
      try { s.end().catch(() => this.limpar()); } catch (e) { this.limpar(); }
      return true;
    }
    limpar() {
      const palco = this.palco;
      if (this.sessao && this.aoTerminar) this.sessao.removeEventListener("end", this.aoTerminar);
      this.sessao = null;
      const estava = this.ativo;
      this.ativo = false;
      if (!palco) return;
      const cam = palco.camera, r = palco.renderer;
      for (const m of this.maos || []) this.soltarMao(m);
      this.maos = [];
      if (this.rig) {
        this.rig.remove(cam);
        palco.cena.remove(this.rig);
        this.rig.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
        this.rig = null;
      }
      if (this.camAntes) { Object.assign(cam, this.camAntes); cam.position.set(0, 1.3, 3); cam.quaternion.identity(); cam.updateProjectionMatrix(); }
      if (this.segurando && palco.mundo && palco.mundo.fisica) { palco.mundo.fisica.maoVR = null; }
      this.segurando = null;
      const mundo = palco.mundo;
      if (mundo) {
        mundo.emVR = false;
        mundo.direcional.x = mundo.direcional.y = 0;
        mundo.teclas.delete("pular"); mundo.teclas.delete("descer");
        mundo.esconderCabeca(false);
        if (mundo.fisica) mundo.fisica.maoVR = null;
      }
      r.xr.enabled = false;
      palco.vr = null;
      this.palco = null;
      delete document.documentElement.dataset.vr;
      marcarBotao(false);
      try { palco.redimensionar(); } catch (e) { /* sem tamanho */ }
      if (estava) palco.emit("vr", false);
    }

    // ── as mãos ───────────────────────────────────────────────────
    criarMao(i) {
      const T = k.T, xr = this.palco.renderer.xr;
      const raio = xr.getController(i), grip = xr.getControllerGrip(i), mao = xr.getHand(i);
      this.rig.add(raio, grip, mao);
      const m = { i, raio, grip, mao, fonte: null, lado: i ? "right" : "left", gatilho: 0, aperto: 0, polegar: 0, pinca: false,
        pos: new T.Vector3(), q: new T.Quaternion(), vel: new T.Vector3(), antes: null, ok: false, mira: null };
      // o raio (para o painel): uma linha fina e o ponto onde encosta
      const linha = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), new T.Vector3(0, 0, -1)]), new T.LineBasicMaterial({ color: 0x9fd0ff, transparent: true, opacity: 0.85 }));
      linha.name = "vr-raio";
      linha.visible = false;
      raio.add(linha);
      m.linha = linha;
      // sem personagem (ou longe do corpo): uma bolinha mostra onde a mão está
      const marca = new T.Mesh(new T.SphereGeometry(0.025, 12, 8), new T.MeshBasicMaterial({ color: 0xdfe8ff }));
      marca.name = "vr-marca-mao";
      grip.add(marca);
      m.marca = marca;
      // (o three.js devolve os mesmos controles a cada sessão: os ouvintes e as peças saem no limpar, senão a cada vez
      // no VR somavam mais um raio, mais uma bolinha e mais um gatilho apontando para a mão da sessão anterior)
      m.ouvintes = [
        ["connected", (e) => { m.fonte = e.data || null; if (m.fonte && m.fonte.handedness && m.fonte.handedness !== "none") m.lado = m.fonte.handedness; }],
        ["disconnected", () => { m.fonte = null; m.ok = false; if (this.segurando === m) this.soltar(m); }],
        ["selectstart", () => this.selecionar(m, true)],
        ["selectend", () => this.selecionar(m, false)],
        ["squeezestart", () => this.pegar(m)],
        ["squeezeend", () => { if (this.segurando === m) this.soltar(m); }],
      ];
      for (const [nome, f] of m.ouvintes) raio.addEventListener(nome, f);
      return m;
    }
    /** Solta uma mão: os ouvintes do controle e as peças que pusemos nele (o raio e a bolinha). */
    soltarMao(m) {
      for (const [nome, f] of m.ouvintes || []) m.raio.removeEventListener(nome, f);
      for (const o of [m.linha, m.marca]) { if (!o) continue; if (o.parent) o.parent.remove(o); o.geometry.dispose(); o.material.dispose(); }
    }
    /** O gatilho (ou a pinça): no painel, aperta o botão; fora dele, com as mãos de verdade, pega; com um item na mão, usa. */
    selecionar(m, apertou) {
      if (apertou) {
        if (m.mira && this.painel.malha.visible) { this.clicarPainel(m.mira.x, m.mira.y); return; }
        if (m.fonte && m.fonte.hand) { this.pegar(m); m.pincou = true; return; }
        const mundo = this.palco && this.palco.mundo;
        if (mundo && mundo.temItemNaMao() && this.ctx.usarItem) this.ctx.usarItem();
      } else if (m.pincou) {
        m.pincou = false;
        if (this.segurando === m) this.soltar(m);
      }
    }
    pegar(m) {
      const f = this.palco && this.palco.mundo && this.palco.mundo.fisica;
      if (!f || !this.palco.mundo.andando || this.segurando) return;
      f.maoVR = m;
      if (f.pegarOuSoltar() === "pegou") this.segurando = m;
      else f.maoVR = null;
    }
    soltar(m) {
      const f = this.palco && this.palco.mundo && this.palco.mundo.fisica;
      this.segurando = null;
      if (!f) return;
      if (f.segurando) f.soltar(0, m.vel);
      f.maoVR = null;
    }

    // ── cada quadro, antes do mundo andar ────────────────────────
    antes(dt) {
      const palco = this.palco, r = palco.renderer, quadro = r.xr.getFrame && r.xr.getFrame(), ref = r.xr.getReferenceSpace && r.xr.getReferenceSpace();
      const T = k.T, mundo = palco.mundo, andando = !!(mundo && mundo.andando);
      // a cabeça (no espaço do aparelho: metros de verdade, o chão em y = 0)
      const pose = quadro && ref ? quadro.getViewerPose(ref) : null;
      if (pose) {
        const p = pose.transform.position, o = pose.transform.orientation;
        this.cab.pos.set(p.x, p.y + this.chaoRef, p.z);
        this.cab.q.set(o.x, o.y, o.z, o.w);
        this.cab.ok = true;
      }
      // a altura de quem joga: medida uma vez (depois de um instante, com o óculos já na cabeça)
      if (!this.alturaPessoa && this.cab.ok && performance.now() - this.cab.desde > 400) this.alturaPessoa = this.cab.pos.y > 0.9 ? this.cab.pos.y : 1.6;
      this.atualizarEscala(dt);
      // para onde a cabeça olha (no mundo)
      const frenteLocal = k.f.set(0, 0, -1).applyQuaternion(this.cab.q);
      const giroCab = Math.atan2(-frenteLocal.x, -frenteLocal.z) + this.giroRig;
      // as entradas dos controles
      let ax = 0, ay = 0, viraX = 0, viraY = 0, segurandoA = false;
      for (const m of this.maos) {
        const gp = m.fonte && m.fonte.gamepad;
        m.gatilho = m.aperto = m.polegar = 0;
        if (!gp) continue;
        const b = Array.from(gp.buttons || []), ea = Array.from(gp.axes || []);
        const x = (ea.length >= 4 ? ea[2] : ea[0]) || 0, y = (ea.length >= 4 ? ea[3] : ea[1]) || 0;
        const valor = (n) => (b[n] ? b[n].value || (b[n].pressed ? 1 : 0) : 0);
        m.gatilho = valor(0);
        m.aperto = valor(1);
        m.polegar = [3, 4, 5].some((n) => b[n] && (b[n].touched || b[n].pressed)) || Math.hypot(x, y) > 0.1 ? 1 : 0;
        const antes = this.botoesAntes[m.lado] || [];
        const apertou = (n) => !!(b[n] && b[n].pressed && !antes[n]);
        if (m.lado === "left") {
          ax = x; ay = y;
          if (apertou(3) && mundo) mundo.correrFixo = !mundo.correrFixo;                                  // analógico
          if (apertou(4) && mundo && !mundo.alternarVoo() && !mundo.podeVoar()) palco.emit("voo-negado"); // X
          if (apertou(5)) this.alternarPainel(this.painel.aba || "expressoes");                            // Y
        } else {
          viraX = x; viraY = y;
          segurandoA = !!(b[4] && b[4].pressed);
          if (apertou(4) && mundo && !mundo.voando) mundo.querPular = true;                                // A
          if (apertou(5)) this.alternarPainel("acoes");                                                    // B
        }
        this.botoesAntes[m.lado] = b.map((x) => !!(x && x.pressed));
      }
      // virar com o analógico direito (em volta da cabeça)
      const ant = this.botoesAntes.eixo;
      if (this.cfg.virar === "suave") { if (Math.abs(viraX) > ZONA_MORTA) this.giroRig -= viraX * dt * 2.4; }
      else if (Math.abs(viraX) > 0.7 && Math.abs(ant.right) < 0.4) this.giroRig -= Math.sign(viraX) * (+this.cfg.virar || 30) * Math.PI / 180;
      ant.right = viraX;
      // voando: A ou o analógico direito para cima sobe; para baixo, desce
      if (mundo && mundo.voando) {
        if (segurandoA || viraY < -0.6) mundo.teclas.add("pular"); else mundo.teclas.delete("pular");
        if (viraY > 0.6) mundo.teclas.add("descer"); else mundo.teclas.delete("descer");
      }
      // andar: para onde a cabeça (ou a mão esquerda) aponta
      const forca = Math.hypot(ax, ay) > ZONA_MORTA ? 1 : 0;
      let giroAndar = giroCab;
      if (this.cfg.andarPor === "mao") {
        const me = this.maos.find((m) => m.lado === "left" && m.ok);
        if (me) { const f = k.n.set(0, 0, -1).applyQuaternion(me.raio.quaternion); giroAndar = Math.atan2(-f.x, -f.z) + this.giroRig; }
      }
      // andar de verdade: o pescoço (atrás dos olhos) é o ponto que fica em cima dos pés
      const pescoco = this.pescoco(k.a);
      const delta = this.pescocoAntes ? k.b.subVectors(pescoco, this.pescocoAntes) : k.b.set(0, 0, 0);
      delta.y = 0;
      if (delta.length() > 0.5) delta.set(0, 0, 0); // perdeu o rastreamento: não salta
      delta.applyAxisAngle(k.cima, this.giroRig).multiplyScalar(this.esc);
      this.pescocoAntes = (this.pescocoAntes || new T.Vector3()).copy(pescoco);
      const andouDeVerdade = delta.length() / Math.max(1e-3, dt) > 0.35 * this.esc;
      if (andando) {
        if (!mundo.caido) palco.raiz.position.add(delta);
        // o analógico é a frente da cabeça (a câmera do mundo olha para lá)
        mundo.direcional.x = forca ? ax : 0;
        mundo.direcional.y = forca ? -ay : 0;
        // o corpo vira com a cabeça quando anda, ou quando ela vira demais (como no VRChat)
        if (this.giroCorpo === null) this.giroCorpo = giroCab;
        let dif = embrulhar(giroCab - this.giroCorpo);
        if (Math.abs(dif) > 0.85) this.virando = true;
        if (forca || andouDeVerdade || this.virando) {
          this.giroCorpo += dif * (1 - Math.exp(-dt * (forca ? 12 : 6)));
          dif = embrulhar(giroCab - this.giroCorpo);
          if (Math.abs(dif) < 0.08) this.virando = false;
        }
        mundo.cam.giro = forca ? giroAndar : this.giroCorpo;
        if (forca && this.cfg.andarPor === "mao") mundo.cam.giro = giroAndar; // o corpo segue a mão
        mundo.cam.altura = Math.asin(limitar(-frenteLocal.y, -1, 1)); // olhando para baixo: positivo (jogar as coisas)
      } else if (forca) {
        // sem personagem (ou fora do mundo): anda solto
        const s = Math.sin(giroAndar), c = Math.cos(giroAndar), v = 1.6 * dt;
        this.livre.x += (-s * -ay + c * ax) * v;
        this.livre.z += (-c * -ay - s * ax) * v;
        this.livre.add(delta);
      } else this.livre.add(delta);
    }
    /** O ponto do pescoço no espaço do aparelho: os olhos menos um pouco para trás, na direção em que a cabeça olha. */
    pescoco(alvo) {
      const f = k.n.set(0, 0, -1).applyQuaternion(this.cab.q);
      f.y = 0;
      if (f.lengthSq() < 1e-6) f.set(0, 0, -1);
      f.normalize();
      return alvo.copy(this.cab.pos).addScaledVector(f, -OLHOS_ATRAS);
    }
    /** O tamanho: os olhos de quem joga na altura dos olhos da personagem (devagar, se ela trocar de roupa ou tamanho). */
    atualizarEscala(dt) {
      const p = this.palco;
      let quer = 1;
      if (p.vrm && p.medidas && this.alturaPessoa) {
        const olhos = p.medidas.cabecaY - Math.min(0, p.medidas.peY) + p.altura * 0.055;
        quer = limitar(olhos / this.alturaPessoa, 0.05, 20);
      }
      this.esc = Math.abs(quer - this.esc) > 0.25 * this.esc ? quer : this.esc + (quer - this.esc) * (1 - Math.exp(-dt * 3));
    }
    /** Recalibrar: a altura de agora dos olhos é a de quem joga em pé (ou sentado, se quiser jogar sentado). */
    recalibrar() { if (this.cab.ok) { this.alturaPessoa = Math.max(0.5, this.cab.pos.y); avisar(t("Altura ajustada."), "ok"); } }

    /** Do espaço do aparelho para o mundo (o rig: posição, giro e tamanho). */
    paraMundo(local, alvo) { return alvo.copy(local).multiplyScalar(this.esc).applyAxisAngle(k.cima, this.giroRig).add(this.rig.position); }
    girarParaMundo(q, alvo) { return alvo.setFromAxisAngle(k.cima, this.giroRig).multiply(q); }

    // ── a pose (canônica), antes de gravar nos ossos: os dedos ──
    aplicar(pose) {
      const p = this.palco;
      const flags = { cabeca: true, maos: false, bracos: false, tronco: false };
      if (!p.vrm) return flags;
      for (const m of this.maos) {
        m.ok = !!(m.fonte && (m.fonte.hand ? m.mao.visible !== false && m.mao.joints && m.mao.joints.wrist && m.mao.joints.wrist.visible : m.grip.visible));
        if (!m.ok) continue;
        flags.maos = flags.bracos = true;
        const l = m.lado, s = l === "left" ? 1 : -1;
        const eixoDedo = k.d.set(0, 0, -s);                                   // fechar os dedos (para a palma)
        const eixoPolegar = k.e.set(1, 0, -s).normalize();
        const curvas = m.fonte.hand ? this.curvasDasJuntas(m) : null;
        DEDOS.forEach((d, di) => {
          const quanto = curvas ? null : d === "Index" ? m.gatilho : m.aperto;
          FALANGES.forEach((f, fi) => {
            const n = l + d + f;
            if (!pose[n] || !p.nos[n]) return;
            const ang = curvas ? curvas[d][fi] : CURVA[fi] * quanto;
            pose[n].setFromAxisAngle(eixoDedo, ang);
          });
        });
        ["Metacarpal", "Proximal", "Distal"].forEach((f, fi) => {
          const n = l + "Thumb" + f;
          if (!pose[n] || !p.nos[n]) return;
          const ang = curvas ? curvas.Thumb[fi] : CURVA_POLEGAR[fi] * Math.max(m.polegar * 0.7, m.aperto * 0.9);
          pose[n].setFromAxisAngle(eixoPolegar, ang);
        });
      }
      return flags;
    }
    /** As mãos de verdade: o quanto cada falange dobra (o ângulo entre um osso do dedo e o seguinte). */
    curvasDasJuntas(m) {
      const j = m.mao.joints, P = (nome, v) => (j[nome] ? v.copy(j[nome].position) : null);
      const angulo = (a, b, c, d) => {
        if (!P(a, k.a) || !P(b, k.b) || !P(c, k.c) || !P(d, k.p)) return 0;
        const u = k.u.subVectors(k.b, k.a), w = k.w.subVectors(k.p, k.c);
        if (u.lengthSq() < 1e-10 || w.lengthSq() < 1e-10) return 0;
        return limitar(u.angleTo(w), 0, 1.9);
      };
      const r = {};
      for (const d of DEDOS) {
        const b = JUNTAS[d];
        r[d] = [angulo(b + "-metacarpal", b + "-phalanx-proximal", b + "-phalanx-proximal", b + "-phalanx-intermediate"),
          angulo(b + "-phalanx-proximal", b + "-phalanx-intermediate", b + "-phalanx-intermediate", b + "-phalanx-distal"),
          angulo(b + "-phalanx-intermediate", b + "-phalanx-distal", b + "-phalanx-distal", b + "-tip")];
      }
      r.Thumb = [0.3 * angulo("wrist", "thumb-metacarpal", "thumb-metacarpal", "thumb-phalanx-proximal"),
        angulo("thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-proximal", "thumb-phalanx-distal"),
        angulo("thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-phalanx-distal", "thumb-tip")];
      return r;
    }

    // ── depois de gravar a pose (e da IK dos pés): abaixar, cabeça e braços, no mundo ──
    ik(dt) {
      const p = this.palco, vrm = p.vrm, h = vrm && vrm.humanoid;
      if (!h || !this.cab.ok) return;
      const nos = p.nos, mundo = p.mundo;
      const cena = vrm.scene;
      cena.updateWorldMatrix(true, true);
      const qCena = cena.getWorldQuaternion(k.q2);
      const espelho = (q) => (p.v0 ? q.set(-q.x, q.y, -q.z, q.w) : q);
      // o rig já no lugar deste quadro (para as mãos e a cabeça no mundo)
      this.posicionarRig();
      // 1. se abaixar: o quadril desce o quanto os olhos desceram; as pernas dobram com os pés onde estavam
      const caido = mundo && mundo.caido;
      const queda = !caido && this.alturaPessoa && (!mundo || mundo.noChao) ? limitar((this.alturaPessoa - this.cab.pos.y) * this.esc, 0, p.alturaQuadril * cena.scale.y * 0.65) : 0;
      this.queda += (queda - this.queda) * (1 - Math.exp(-dt * 12));
      this.abaixou = this.queda > 0.04 * p.altura;
      if (this.queda > 0.01 && nos.hips && PERNAS.every((n) => nos[n])) {
        const pes = [nos.leftFoot.getWorldPosition(k.pe0), nos.rightFoot.getWorldPosition(k.pe1)];
        nos.hips.parent.getWorldScale(k.x);
        nos.hips.position.y -= this.queda / (k.x.y || 1);
        nos.hips.updateMatrixWorld(true);
        const frente = k.f.set(Math.sin(mundo ? mundo.rumo : 0), 0, Math.cos(mundo ? mundo.rumo : 0));
        doisOssos(nos.leftUpperLeg, nos.leftLowerLeg, nos.leftFoot, pes[0], k.n.copy(frente));
        doisOssos(nos.rightUpperLeg, nos.rightLowerLeg, nos.rightFoot, pes[1], k.n.copy(frente));
      }
      // 2. a cabeça: a rotação do óculos (no mundo); o pescoço leva um pouco
      if (nos.head) {
        const qCab = this.girarParaMundo(this.cab.q, k.q).multiply(k.vira); // a câmera olha para −Z; a personagem, para +Z
        // canônico (em relação à raiz) → o osso normalizado no mundo
        const raizQ = p.raiz.getWorldQuaternion(k.r);
        const can = k.q3.copy(raizQ).invert().multiply(qCab);
        const alvo = k.pq.copy(qCena).multiply(espelho(can)); // (pq é usado por porNoMundo: copia antes)
        const quer = k.quer.copy(alvo);
        if (nos.neck) {
          nos.neck.parent.getWorldQuaternion(k.pi);
          const rel = k.pi.invert().multiply(quer); // pescoço · cabeça (locais)
          nos.neck.quaternion.identity().slerp(rel, 0.35);
          nos.neck.updateMatrixWorld(true);
        }
        porNoMundo(nos.head, quer);
      }
      // 3. os braços: a mão vai para o controle (ou o pulso de verdade), virada como ele
      const raizQ = p.raiz.getWorldQuaternion(k.rq), raizQi = k.rqi.copy(raizQ).invert();
      for (const m of this.maos) {
        this.lerMao(m, dt);
        const l = m.lado;
        const ossos = [nos[l + "UpperArm"], nos[l + "LowerArm"], nos[l + "Hand"]];
        m.marca.visible = !ossos.every(Boolean) || !m.ok;
        if (!m.ok || !ossos.every(Boolean)) continue;
        const s = l === "left" ? 1 : -1;
        // a rotação da mão, no espaço canônico: a frente da mão (do pulso aos dedos) e a palma
        const f1 = k.f.copy(m.frente).applyQuaternion(raizQi), n1 = k.n.copy(m.palma).applyQuaternion(raizQi);
        const canMao = deBases(k.a.set(s, 0, 0), k.b.set(0, -1, 0), f1, n1, k.canMao);
        const qMao = k.qMao.copy(qCena).multiply(espelho(canMao));
        // o pulso: um pouco atrás do punho fechado (controle) ou o pulso de verdade (mãos)
        const comp = ossos[2].getWorldPosition(k.c).distanceTo(ossos[1].getWorldPosition(k.d)) * 0.28;
        const alvo = k.alvoMao.copy(m.pos);
        if (!m.fonte.hand) alvo.addScaledVector(m.frente, -comp);
        // o cotovelo: para baixo, para trás e para fora
        const frente = k.frente.set(0, 0, 1).applyQuaternion(raizQ), fora = k.fora.set(s, 0, 0).applyQuaternion(raizQ);
        const polo = k.polo.set(0, -1, 0).addScaledVector(frente, -0.45).addScaledVector(fora, 0.35);
        doisOssos(ossos[0], ossos[1], ossos[2], alvo, polo);
        // metade do giro do pulso vai para o antebraço (a mão não fica torcida)
        ossos[1].getWorldQuaternion(k.q3);
        const giro = k.loc.copy(k.q3).invert().multiply(qMao);
        const eixo = k.eixo.set(p.v0 ? -s : s, 0, 0);
        const proj = k.proj.copy(eixo).multiplyScalar(eixo.x * giro.x + eixo.y * giro.y + eixo.z * giro.z);
        const torcao = k.torcao.set(proj.x, proj.y, proj.z, giro.w).normalize();
        ossos[1].quaternion.multiply(k.meio.identity().slerp(torcao, 0.5));
        ossos[1].updateMatrixWorld(true);
        porNoMundo(ossos[2], qMao);
      }
      // 4. a pose canônica volta a saber dos ossos (para a sala ver e para a câmera de quem olha)
      const sx = p.v0 ? -1 : 1;
      const ler = (n) => { const b = nos[n]; if (b && p.pose[n]) p.pose[n].set(b.quaternion.x * sx, b.quaternion.y, b.quaternion.z * sx, b.quaternion.w); };
      for (const n of OSSOS_ENVIAR) ler(n);
      if (this.abaixou) for (const n of PERNAS) ler(n);
    }
    /** Onde está a mão (no mundo), a frente dela (do pulso aos dedos), a palma e a velocidade. */
    lerMao(m, dt) {
      const T = k.T;
      m.frente = m.frente || new T.Vector3();
      m.palma = m.palma || new T.Vector3();
      if (!m.ok) { m.antes = null; return; }
      const s = m.lado === "left" ? -1 : 1;
      if (m.fonte.hand) {
        const j = m.mao.joints, w = j.wrist, meio = j["middle-finger-phalanx-proximal"], ind = j["index-finger-phalanx-proximal"], min = j["pinky-finger-phalanx-proximal"];
        if (!w || !meio || !ind || !min) { m.ok = false; return; }
        this.paraMundo(w.position, m.pos);
        const pm = this.paraMundo(meio.position, k.h1);
        m.frente.subVectors(pm, m.pos).normalize();
        const a = this.paraMundo(ind.position, k.h2).sub(this.paraMundo(min.position, k.h3));
        if (m.lado === "right") m.palma.crossVectors(a, m.frente); else m.palma.crossVectors(m.frente, a);
      } else {
        this.paraMundo(m.grip.position, m.pos);
        const q = this.girarParaMundo(m.grip.quaternion, k.q3);
        m.frente.set(0, 0, -1).applyQuaternion(q);
        m.palma.set(-s, 0, 0).applyQuaternion(q); // segurando o controle, a palma da direita olha para −X e a da esquerda para +X
        // a mão fechada no controle aponta um pouco para baixo do cano
        m.frente.applyAxisAngle(k.x.set(1, 0, 0).applyQuaternion(q), -0.35);
      }
      m.palma.addScaledVector(m.frente, -m.palma.dot(m.frente));
      if (m.palma.lengthSq() < 1e-8) m.palma.set(0, -1, 0);
      m.palma.normalize();
      if (m.antes) m.vel.lerp(k.u.subVectors(m.pos, m.antes).multiplyScalar(1 / Math.max(1e-3, dt)), 0.5); else m.vel.set(0, 0, 0);
      m.antes = (m.antes || new T.Vector3()).copy(m.pos);
    }

    /** O rig: o pescoço de quem joga fica em cima dos pés da personagem (ou do ponto solto, sem personagem). */
    posicionarRig() {
      const p = this.palco, mundo = p.mundo, rig = this.rig;
      const base = mundo && mundo.andando ? p.raiz.position : this.livre;
      const pesc = this.pescoco(k.y).multiplyScalar(this.esc).applyAxisAngle(k.cima, this.giroRig);
      rig.position.set(base.x - pesc.x, base.y, base.z - pesc.z);
      rig.rotation.set(0, this.giroRig, 0);
      rig.scale.setScalar(this.esc);
      rig.updateMatrixWorld(true);
    }

    // ── antes de desenhar: o rig, a luz, o painel e os raios ──
    depois() {
      const p = this.palco;
      this.posicionarRig();
      const mundo = p.mundo;
      if (mundo && p.vrm) mundo.esconderCabeca(true);
      const olhos = this.paraMundo(this.cab.pos, k.c);
      if (!p.luzSol) {
        p.luz.position.copy(olhos).add(k.d.set(0.6, 2.2, 0.6));
        p.luz.target.position.copy(olhos);
        p.luz.target.updateMatrixWorld();
      }
      if (!p.vrm) for (const m of this.maos) { m.ok = !!(m.fonte && m.grip.visible); m.marca.visible = m.ok; }
      this.mirar();
      if (this.painel.malha.visible && performance.now() - (this.painel.desenhado || 0) > 1000 && this.painel.aba === "papo") this.desenharPainel(); // as mensagens novas
    }

    // ── o painel ──────────────────────────────────────────────────
    criarPainel() {
      const T = k.T, tela = document.createElement("canvas");
      tela.width = PAINEL_L; tela.height = PAINEL_A;
      const textura = new T.CanvasTexture(tela);
      textura.colorSpace = T.SRGBColorSpace;
      const malha = new T.Mesh(new T.PlaneGeometry(PAINEL_M, PAINEL_M * PAINEL_A / PAINEL_L), new T.MeshBasicMaterial({ map: textura, transparent: true, depthTest: false, side: T.DoubleSide }));
      malha.name = "vr-painel";
      malha.renderOrder = 10;
      malha.visible = false;
      return { malha, tela, textura, g: tela.getContext("2d"), aba: "expressoes", botoes: [], sobre: -1, pagina: 0, texto: "", maiusculas: false, movimentos: null };
    }
    alternarPainel(aba) {
      const pn = this.painel;
      if (pn.malha.visible && pn.aba === aba) { pn.malha.visible = false; return; }
      pn.aba = aba;
      pn.pagina = 0;
      if (!pn.malha.visible) {
        // na frente da cabeça, um pouco abaixo dos olhos, virado para ela
        const f = k.n.set(0, 0, -1).applyQuaternion(this.cab.q);
        f.y = 0;
        if (f.lengthSq() < 1e-6) f.set(0, 0, -1);
        f.normalize();
        pn.malha.position.copy(this.cab.pos).addScaledVector(f, 0.62);
        pn.malha.position.y -= 0.14;
        pn.malha.lookAt(k.a.copy(this.cab.pos).applyMatrix4(this.rig.matrixWorld)); // (lookAt é no mundo)
        pn.malha.visible = true;
      }
      if (aba === "acoes" && C.movimentos) C.movimentos.lista().then((l) => { pn.movimentos = l || []; this.desenharPainel(); }).catch(() => { pn.movimentos = []; });
      this.desenharPainel();
    }
    /** Os raios das mãos no painel: o botão embaixo e o ponto. */
    mirar() {
      const pn = this.painel;
      let sobre = -1;
      for (const m of this.maos) {
        m.mira = null;
        const ligado = pn.malha.visible && m.fonte && m.raio.visible !== false;
        m.linha.visible = !!ligado;
        if (!ligado) continue;
        pn.malha.updateMatrix();
        const inv = k.m.copy(pn.malha.matrix).invert();
        const o = k.a.copy(m.raio.position).applyMatrix4(inv);
        const d = k.b.set(0, 0, -1).applyQuaternion(m.raio.quaternion).transformDirection(inv);
        const L = PAINEL_M, A = PAINEL_M * PAINEL_A / PAINEL_L;
        let dist = 1.5;
        if (Math.abs(d.z) > 1e-6) {
          const tt = -o.z / d.z;
          const x = o.x + d.x * tt, y = o.y + d.y * tt;
          if (tt > 0 && Math.abs(x) <= L / 2 && Math.abs(y) <= A / 2) {
            m.mira = { x: (x / L + 0.5) * PAINEL_L, y: (0.5 - y / A) * PAINEL_A };
            dist = tt; // (o painel não tem escala: a distância é a mesma no espaço do aparelho)
            const i = this.botaoEm(m.mira.x, m.mira.y);
            if (i >= 0) sobre = i;
          }
        }
        m.linha.scale.set(1, 1, dist);
      }
      if (sobre !== pn.sobre) { pn.sobre = sobre; this.desenharPainel(); }
    }
    botaoEm(x, y) { return this.painel.botoes.findIndex((b) => !b.desligado && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); }
    clicarPainel(x, y) {
      const i = this.botaoEm(x, y);
      if (i < 0) return;
      const b = this.painel.botoes[i];
      try { b.acao(); } catch (e) { console.error(e); }
      if (this.ativo) this.desenharPainel();
    }
    /** Desenha a aba aberta (e guarda onde fica cada botão, para o raio). */
    desenharPainel() {
      const pn = this.painel, g = pn.g, W = PAINEL_L, H = PAINEL_A;
      if (!pn.malha.visible) return;
      pn.desenhado = performance.now();
      pn.botoes = [];
      g.clearRect(0, 0, W, H);
      g.fillStyle = "rgba(18, 24, 38, 0.92)";
      caixa(g, 0, 0, W, H, 34); g.fill();
      g.textBaseline = "middle";
      const botao = (x, y, w, h, rotulo, acao, { marcado = false, desligado = false, icone = null, tamanho = 30, alinhar = "center" } = {}) => {
        const i = pn.botoes.length;
        pn.botoes.push({ x, y, w, h, acao, desligado, rotulo });
        g.fillStyle = desligado ? "rgba(255,255,255,0.05)" : marcado ? "#4f7cff" : i === pn.sobre ? "rgba(140,170,255,0.38)" : "rgba(255,255,255,0.12)";
        caixa(g, x, y, w, h, 16); g.fill();
        g.fillStyle = desligado ? "rgba(255,255,255,0.35)" : "#fff";
        g.font = `600 ${tamanho}px system-ui, sans-serif`;
        if (icone) {
          desenharIcone(g, icone, x + w / 2 - 36, y + 14, 72);
          g.textAlign = "center";
          g.font = `600 ${Math.round(tamanho * 0.8)}px system-ui, sans-serif`;
          g.fillText(cortar(g, rotulo, w - 12), x + w / 2, y + h - 26);
        } else {
          g.textAlign = alinhar;
          g.fillText(cortar(g, rotulo, w - 24), alinhar === "left" ? x + 20 : x + w / 2, y + h / 2 + 1);
        }
      };
      // as abas e o fechar
      const largura = (W - 40 - 80) / ABAS.length;
      ABAS.forEach(([id, nome], i) => botao(20 + i * largura, 18, largura - 8, 64, t(nome), () => { pn.aba = id; pn.pagina = 0; if (id === "acoes") this.alternarPainel("acoes"); }, { marcado: pn.aba === id, tamanho: 26 }));
      botao(W - 92, 18, 72, 64, "X", () => { pn.malha.visible = false; }, { tamanho: 30 });
      const topo = 104, base = H - 92;
      const aba = pn.aba, jogo = this.ctx.jogo && this.ctx.jogo(), mundo = this.palco && this.palco.mundo;
      if (aba === "expressoes") {
        const lista = jogo && jogo.EXPRESSOES ? jogo.EXPRESSOES : [];
        const cols = 5, bw = (W - 40) / cols, bh = (base - topo - 10) / 2;
        lista.forEach((x, i) => botao(20 + (i % cols) * bw, topo + Math.floor(i / cols) * bh, bw - 10, bh - 10, t(x.nome), () => jogo.expressar(x.id),
          { icone: x.icone, marcado: this.palco && this.palco.emocao === x.id, tamanho: 28 }));
        if (!lista.length) texto(g, t("As expressões aparecem dentro do jogo."), W / 2, (topo + base) / 2);
      } else if (aba === "acoes") {
        const lista = pn.movimentos;
        if (!lista) texto(g, t("Carregando..."), W / 2, (topo + base) / 2);
        else {
          const tocando = this.palco && this.palco.anim && this.palco.anim.info && this.palco.anim.info.id;
          const porPagina = 10, paginas = Math.max(1, Math.ceil(lista.length / porPagina));
          pn.pagina = Math.min(pn.pagina, paginas - 1);
          lista.slice(pn.pagina * porPagina, (pn.pagina + 1) * porPagina).forEach((x, i) => {
            const bw = (W - 40) / 2;
            botao(20 + (i % 2) * bw, topo + Math.floor(i / 2) * 82, bw - 10, 72, x.nome || x.id, () => this.tocar(x), { marcado: tocando === x.id, alinhar: "left", tamanho: 28 });
          });
          if (!lista.length) texto(g, t("Nenhum movimento ainda: adicione um pacote em Personagem › Movimentos."), W / 2, (topo + base) / 2);
          botao(20, base, 220, 70, t("Parar"), () => { if (this.palco) this.palco.pararMovimento(0.35); });
          if (paginas > 1) this.paginas(botao, paginas);
        }
      } else if (aba === "movimento") {
        const cw = (W - 40) / 2, linha = (i, rotulo, acao, op) => botao(20 + (i % 2) * cw, topo + Math.floor(i / 2) * 92, cw - 10, 80, rotulo, acao, { alinhar: "left", tamanho: 28, ...op });
        const podeVoar = mundo && mundo.podeVoar();
        linha(0, t("Voar"), () => { if (mundo && !mundo.alternarVoo() && !mundo.podeVoar()) this.palco.emit("voo-negado"); }, { marcado: !!(mundo && mundo.voando), desligado: !mundo || !podeVoar });
        linha(1, t("Correr sempre"), () => { if (mundo) mundo.correrFixo = !mundo.correrFixo; }, { marcado: !!(mundo && mundo.correrFixo), desligado: !mundo });
        linha(2, t("Pular"), () => { if (mundo) mundo.querPular = true; }, { desligado: !mundo || !mundo.andando });
        linha(3, t("Cair como boneco de pano (e levantar)"), () => { if (mundo) mundo.alternarRagdoll(); }, { marcado: !!(mundo && mundo.caido), desligado: !mundo || !mundo.ragdoll });
        const virar = { 30: t("Virar: 30°"), 45: t("Virar: 45°"), suave: t("Virar: suave") };
        linha(4, virar[this.cfg.virar] || virar[30], () => { const o = ["30", "45", "suave"]; this.cfg.virar = o[(o.indexOf(this.cfg.virar) + 1) % o.length]; this.salvarCfg(); });
        linha(5, this.cfg.andarPor === "mao" ? t("Andar para onde a mão esquerda aponta") : t("Andar para onde a cabeça olha"), () => { this.cfg.andarPor = this.cfg.andarPor === "mao" ? "cabeca" : "mao"; this.salvarCfg(); });
        linha(6, t("Recalibrar a altura (fique em pé)"), () => this.recalibrar());
        g.fillStyle = "rgba(255,255,255,0.7)";
        g.font = "24px system-ui, sans-serif";
        g.textAlign = "left";
        const ajuda = [t("Analógico esquerdo: andar (apertado: correr) · direito: virar"), t("A: pular · X: voar · B: ações · Y: este painel · aperto: pegar e jogar")];
        ajuda.forEach((s, i) => g.fillText(cortar(g, s, W - 40), 24, topo + 4 * 92 + 22 + i * 34));
      } else if (aba === "papo") {
        this.desenharPapo(botao, topo, base);
      } else if (aba === "opcoes") {
        const sec = this.ctx.secoes ? this.ctx.secoes() : {};
        const itens = [...(sec.personagem || []), ...(sec.sala || [])].filter((i) => i && typeof i === "object" && i.rotulo && i.acao);
        const porPagina = 10, paginas = Math.max(1, Math.ceil(itens.length / porPagina));
        pn.pagina = Math.min(pn.pagina, paginas - 1);
        itens.slice(pn.pagina * porPagina, (pn.pagina + 1) * porPagina).forEach((x, i) => {
          const bw = (W - 40) / 2;
          botao(20 + (i % 2) * bw, topo + Math.floor(i / 2) * 82, bw - 10, 72, t(x.rotulo), () => this.opcao(x), { marcado: !!x.marcado, desligado: x.ativo === false, alinhar: "left", tamanho: 26 });
        });
        if (!itens.length) texto(g, t("Nada aqui por enquanto."), W / 2, (topo + base) / 2);
        if (paginas > 1) this.paginas(botao, paginas);
      }
      botao(W - 260, base, 240, 70, t("Sair do VR"), () => this.sair(), { tamanho: 28 });
      pn.textura.needsUpdate = true;
    }
    paginas(botao, paginas) {
      const pn = this.painel, base = PAINEL_A - 92;
      botao(PAINEL_L / 2 - 170, base, 100, 70, "<", () => { pn.pagina = Math.max(0, pn.pagina - 1); }, { desligado: pn.pagina === 0 });
      texto(pn.g, `${pn.pagina + 1} / ${paginas}`, PAINEL_L / 2, base + 35, 26);
      botao(PAINEL_L / 2 + 70, base, 100, 70, ">", () => { pn.pagina = Math.min(paginas - 1, pn.pagina + 1); }, { desligado: pn.pagina >= paginas - 1 });
    }
    /** O bate-papo: as últimas mensagens, o que está sendo escrito e o teclado. */
    desenharPapo(botao, topo, base) {
      const pn = this.painel, g = pn.g, W = PAINEL_L;
      const caixaMsgs = document.getElementById("mensagens");
      const msgs = caixaMsgs ? [...caixaMsgs.children].map((e) => (e.innerText || e.textContent || "").replace(/\s+/g, " ").trim()).filter(Boolean).slice(-4) : [];
      g.font = "24px system-ui, sans-serif";
      g.textAlign = "left";
      g.fillStyle = "rgba(255,255,255,0.85)";
      msgs.forEach((s, i) => g.fillText(cortar(g, s, W - 48), 24, topo + 16 + i * 32));
      if (!msgs.length) { g.fillStyle = "rgba(255,255,255,0.5)"; g.fillText(t("Nenhuma mensagem ainda."), 24, topo + 16); }
      // o campo
      const cy = topo + 4 * 32 + 8;
      g.fillStyle = "rgba(255,255,255,0.95)";
      caixa(g, 20, cy, W - 40, 56, 12); g.fill();
      g.fillStyle = "#111";
      g.font = "28px system-ui, sans-serif";
      g.fillText(cortarInicio(g, pn.texto + "|", W - 70), 34, cy + 29);
      // o teclado
      const ty = cy + 66, kh = 50, kw = (W - 40) / 11;
      TECLAS.forEach((linha, li) => {
        [...linha].forEach((c, ci) => {
          const ch = pn.maiusculas ? c.toUpperCase() : c;
          botao(20 + ci * kw + (li === 0 ? kw / 2 : li % 2 ? kw / 4 : kw / 2), ty + li * (kh + 4), kw - 6, kh, ch, () => { pn.texto = (pn.texto + ch).slice(0, 400); if (pn.maiusculas) pn.maiusculas = false; }, { tamanho: 26 });
        });
      });
      const fy = ty + TECLAS.length * (kh + 4);
      botao(20, fy, 140, kh, t("Maiúsc."), () => { pn.maiusculas = !pn.maiusculas; }, { marcado: pn.maiusculas, tamanho: 22 });
      botao(170, fy, 330, kh, t("Espaço"), () => { pn.texto = (pn.texto + " ").slice(0, 400); }, { tamanho: 22 });
      botao(510, fy, 140, kh, t("Apagar"), () => { pn.texto = pn.texto.slice(0, -1); }, { tamanho: 22 });
      botao(660, fy, 100, kh, "!", () => { pn.texto = (pn.texto + "!").slice(0, 400); }, { tamanho: 22 });
      botao(770, fy, 234, kh, t("Enviar"), () => this.enviar(), { marcado: !!pn.texto.trim(), desligado: !pn.texto.trim(), tamanho: 24 });
      void base;
    }
    /** Manda o que foi escrito pelo mesmo caminho do campo da página (o bate-papo da sala ou a conversa com a personagem). */
    enviar() {
      const pn = this.painel, texto = pn.texto.trim();
      const campo = document.getElementById("texto"), form = document.getElementById("form-entrada");
      if (!texto || !campo || !form) return;
      campo.value = texto;
      campo.dispatchEvent(new Event("input", { bubbles: true }));
      if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      pn.texto = "";
    }
    async tocar(x) {
      const p = this.palco;
      if (!p || !C.movimentos) return;
      if (p.anim && p.anim.info && p.anim.info.id === x.id && p.anim.alvo > 0) { p.pararMovimento(0.35); this.desenharPainel(); return; }
      try {
        const clip = await C.movimentos.clip(x.id);
        if (clip && this.palco === p) p.tocarMovimento(clip, { repetir: x.repetir !== false, velocidade: 1, transicao: 0.4, info: { tipo: "acao", id: x.id, nome: x.nome } });
      } catch (e) { console.error(e); }
      if (this.ativo) this.desenharPainel();
    }
    /** Um item das Opções: se ele abrir uma janela da página, o VR fecha para ela aparecer. */
    opcao(x) {
      const antes = new Set(document.querySelectorAll(".lnux-fundo-modal, .jogo-opcoes-fundo, .lnux-menu, .loja:not(.em-pagina)"));
      try { x.acao(); } catch (e) { console.error(e); }
      setTimeout(() => {
        const nova = [...document.querySelectorAll(".lnux-fundo-modal, .jogo-opcoes-fundo, .lnux-menu, .loja:not(.em-pagina)")].some((e) => !antes.has(e));
        if (nova && this.ativo) { this.sair(); avisar(t("Essa opção abre uma janela na página: o VR fechou para ela aparecer."), "info"); }
      }, 350);
    }
    /** Os ossos que a sala manda (a cabeça e as mãos rastreadas; abaixada, as pernas também). */
    ossosParaSala() {
      const l = ["neck", "head"];
      for (const m of this.maos || []) if (m.ok) for (const n of OSSOS_ENVIAR) if (n.startsWith(m.lado)) l.push(n);
      return this.abaixou ? l.concat(PERNAS) : l;
    }
    /** Para os testes e para quem quiser saber: o estado das mãos e do painel. */
    estado() {
      return { ativo: this.ativo, esc: this.esc, painel: this.painel ? { visivel: this.painel.malha.visible, aba: this.painel.aba, botoes: this.painel.botoes.map((b) => b.rotulo) } : null,
        maos: this.maos ? this.maos.map((m) => ({ lado: m.lado, ok: m.ok, mira: m.mira })) : [], abaixou: !!this.abaixou };
    }
  }

  /** O botão VR do canto do jogo (js/jogo.js) mostra se está no VR. */
  function marcarBotao(sim) {
    const b = document.getElementById("jogo-vr");
    if (!b) return;
    b.setAttribute("aria-pressed", String(sim));
    b.title = sim ? t("Sair do VR") : t("Entrar no VR (óculos de realidade virtual)");
  }

  // ── desenho no canvas ──
  function caixa(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function texto(g, s, x, y, tamanho = 28) { g.fillStyle = "rgba(255,255,255,0.75)"; g.font = `${tamanho}px system-ui, sans-serif`; g.textAlign = "center"; g.fillText(cortar(g, s, PAINEL_L - 60), x, y); }
  function cortar(g, s, max) {
    s = String(s || "");
    if (g.measureText(s).width <= max) return s;
    while (s.length > 1 && g.measureText(s + "…").width > max) s = s.slice(0, -1);
    return s + "…";
  }
  function cortarInicio(g, s, max) {
    while (s.length > 1 && g.measureText(s).width > max) s = s.slice(1);
    return s;
  }
  /** Os ícones das expressões (SVG próprios): os caminhos viram Path2D no canvas. */
  const CAMINHOS = new Map();
  function desenharIcone(g, svg, x, y, tam) {
    let l = CAMINHOS.get(svg);
    if (!l) {
      l = [];
      const re = /<(path|circle)\b([^>]*)\/?>/g;
      let m;
      while ((m = re.exec(svg))) {
        const at = (n) => { const r = new RegExp(`\\b${n}="([^"]*)"`).exec(m[2]); return r ? r[1] : null; };
        try {
          if (m[1] === "path" && at("d")) l.push({ p: new Path2D(at("d")), regra: at("fill-rule") === "evenodd" ? "evenodd" : "nonzero", traco: at("fill") === "none" ? +at("stroke-width") || 1.6 : 0, op: +at("opacity") || 1 });
          if (m[1] === "circle") { const p = new Path2D(); p.arc(+at("cx"), +at("cy"), +at("r"), 0, Math.PI * 2); l.push({ p, regra: "nonzero", traco: 0, op: 1 }); }
        } catch (e) { /* caminho que o navegador não lê */ }
      }
      CAMINHOS.set(svg, l);
    }
    g.save();
    g.translate(x, y);
    g.scale(tam / 32, tam / 32);
    g.fillStyle = g.strokeStyle = "#fff";
    for (const c of l) {
      g.globalAlpha = c.op;
      if (c.traco) { g.lineWidth = c.traco; g.lineCap = "round"; g.stroke(c.p); } else g.fill(c.p, c.regra);
    }
    g.restore();
  }

  C.vr = new VR();
})();
