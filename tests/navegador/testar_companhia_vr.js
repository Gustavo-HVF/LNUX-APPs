// Teste do modo VR do WEBC (Meta Quest e outros, pelo WebXR), no Chromium, com um óculos de mentira.
// Rode com: python3 tests/testar_navegador.py companhia_vr
//
// O navigator.xr é trocado por um simulado (a sessão, o espaço do chão, os quadros com a pose da cabeça, os controles
// e as mãos de verdade). Entra numa sala (com o boneco padrão), aperta o botão VR e confere: a cabeça da personagem
// segue a do óculos (360°) e o corpo vira junto; o tamanho pela altura dos olhos; a mão vai onde o controle está e os
// dedos fecham com o gatilho; o analógico anda e vira; andar de verdade anda; se abaixar abaixa com os pés no chão; o
// painel abre (Y), o raio aperta uma expressão, o bate-papo manda pelo campo da página; as mãos de verdade dobram os
// dedos; a sala recebe a pose; e sair do VR volta tudo.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const FOTOS = process.env.LNUX_TESTE_FOTOS || "";
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

/** O WebXR de mentira (roda na página antes de tudo). */
function xrFalso() {
  const M = (window.__xr = { cabeca: { p: [0, 1.6, 0], q: [0, 0, 0, 1] }, sessao: null, fontes: {} });
  const matriz = (p, q) => {
    const [x, y, z, w] = q, x2 = x + x, y2 = y + y, z2 = z + z;
    const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
    return new Float32Array([1 - (yy + zz), xy + wz, xz - wy, 0, xy - wz, 1 - (xx + zz), yz + wx, 0, xz + wy, yz - wx, 1 - (xx + yy), 0, p[0], p[1], p[2], 1]);
  };
  const pose = (p, q) => ({ transform: { position: { x: p[0], y: p[1], z: p[2], w: 1 }, orientation: { x: q[0], y: q[1], z: q[2], w: q[3] }, matrix: matriz(p, q) }, emulatedPosition: false });
  const f = 1 / Math.tan(Math.PI / 4), n = 0.05, l = 1000;
  const proj = new Float32Array([f, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, (2 * l * n) / (n - l), 0]);
  class Espaco { constructor(nome) { this.nome = nome; this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; } getOffsetReferenceSpace() { return this; } }
  M.Espaco = Espaco;
  class Sessao extends EventTarget {
    constructor() {
      super();
      this.renderState = { baseLayer: null, depthNear: 0.1, depthFar: 1000 };
      this.inputSources = [];
      this.enabledFeatures = ["local-floor", "hand-tracking"];
      this.visibilityState = "visible";
      this.environmentBlendMode = "opaque";
      this.terminou = false;
      this.pedidos = new Map();
      this.n = 0;
    }
    updateRenderState(s) { Object.assign(this.renderState, s); }
    async requestReferenceSpace(tipo) { return new Espaco(tipo); }
    requestAnimationFrame(cb) {
      const id = ++this.n;
      this.pedidos.set(id, window.requestAnimationFrame((t) => { this.pedidos.delete(id); if (!this.terminou) cb(t, quadro(this)); }));
      return id;
    }
    cancelAnimationFrame(id) { window.cancelAnimationFrame(this.pedidos.get(id)); this.pedidos.delete(id); }
    async end() { if (this.terminou) return; this.terminou = true; this.dispatchEvent(new Event("end")); }
  }
  function quadro(s) {
    return {
      session: s,
      getViewerPose() {
        const c = M.cabeca, v = pose(c.p, c.q);
        v.views = ["left", "right"].map((eye, i) => ({ eye, projectionMatrix: proj, transform: pose([c.p[0] + (i ? 0.03 : -0.03), c.p[1], c.p[2]], c.q).transform }));
        return v;
      },
      getPose(espaco) { return espaco && espaco.p ? pose(espaco.p, espaco.q) : null; },
      getJointPose(j) { return j && j.p ? Object.assign(pose(j.p, j.q), { radius: 0.008 }) : null; },
    };
  }
  try { delete window.XRWebGLBinding; } catch (e) { /* não dá */ }
  if (typeof window.XRWebGLBinding !== "undefined") window.XRWebGLBinding = undefined; // (as camadas de projeção do Chromium querem uma sessão de verdade)
  window.XRWebGLLayer = class {
    constructor() { this.framebuffer = null; this.framebufferWidth = 800; this.framebufferHeight = 400; this.antialias = true; this.ignoreDepthValues = false; }
    getViewport(v) { return { x: v.eye === "left" ? 0 : 400, y: 0, width: 400, height: 400 }; }
    static getNativeFramebufferScaleFactor() { return 1; }
  };
  for (const K of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (K) K.prototype.makeXRCompatible = () => Promise.resolve(); // (o do Chromium recusa sem um óculos de verdade)
  Object.defineProperty(navigator, "xr", { configurable: true, value: {
    isSessionSupported: async (modo) => modo === "immersive-vr",
    requestSession: async () => (M.sessao = new Sessao()),
    addEventListener() {}, removeEventListener() {},
  } });
  /** Um controle (gamepad de 6 botões e 4 eixos) ou uma mão (as juntas). */
  M.controle = (lado) => ({ handedness: lado, targetRayMode: "tracked-pointer", targetRaySpace: new Espaco("raio"), gripSpace: new Espaco("grip"), profiles: ["oculus-touch-v3"],
    gamepad: { axes: [0, 0, 0, 0], buttons: [0, 1, 2, 3, 4, 5].map(() => ({ pressed: false, touched: false, value: 0 })) } });
  M.mao = (lado) => {
    const nomes = ["wrist", "thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"];
    for (const d of ["index-finger", "middle-finger", "ring-finger", "pinky-finger"]) for (const j of ["metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal", "tip"]) nomes.push(d + "-" + j);
    const hand = new Map(nomes.map((nome) => { const e = new Espaco(nome); e.jointName = nome; return [nome, e]; }));
    return { handedness: lado, targetRayMode: "tracked-pointer", targetRaySpace: new Espaco("raio"), gripSpace: new Espaco("grip"), profiles: ["generic-hand"], hand, gamepad: null };
  };
  M.trocar = (added, removed = []) => {
    const s = M.sessao;
    s.inputSources = s.inputSources.filter((x) => !removed.includes(x)).concat(added);
    const e = new Event("inputsourceschange");
    e.added = added; e.removed = removed;
    s.dispatchEvent(e);
  };
  M.evento = (tipo, fonte) => { const e = new Event(tipo); e.inputSource = fonte; e.frame = quadro(M.sessao); M.sessao.dispatchEvent(e); };
}

(async () => {
  const navegador = await chromium.launch();
  const consola = [];
  const contexto = await navegador.newContext({ viewport: { width: 1100, height: 760 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  await contexto.addInitScript(() => { try { localStorage.setItem("companhia.luz", JSON.stringify({ realista: false, sombras: false })); localStorage.removeItem("companhia.mundo"); localStorage.removeItem("companhia.vr"); } catch (e) { /* sem armazenamento */ } });
  await contexto.addInitScript(xrFalso);
  const pagina = await contexto.newPage();
  pagina.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|voz do navegador/.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);
  const foto = async (nome) => { if (FOTOS) await pagina.screenshot({ path: path.join(FOTOS, nome + ".png") }); };
  const esperar = (ms) => pagina.waitForTimeout(ms);
  try {
    // ── entra numa sala (o boneco padrão) ──
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}`);
    await pagina.waitForSelector(".tela-inicio #inicio-sem-conta", { timeout: 30000 });
    await pagina.click("#inicio-sem-conta");
    await pagina.fill("#inicio-nome", "Quésia");
    await pagina.click("#inicio-jogar");
    await pagina.waitForSelector('.webc-cartao[data-ir="sala"]', { timeout: 30000 });
    await ev(() => C.webc.ir("sala"));
    await pagina.waitForSelector(".salas #sala-criar", { timeout: 20000 });
    await pagina.click("#sala-criar");
    await pagina.waitForSelector('.lnux-dialogo input[aria-label="Nome da sala"]');
    await pagina.click('.lnux-dialogo footer button:text-is("Criar e entrar")');
    await pagina.waitForFunction(() => window.Companhia.sala && window.Companhia.sala.dentro && window.Companhia.palco.mundo.andando, null, { timeout: 90000 });
    await pagina.waitForSelector(".link-sala input");
    await pagina.click('.lnux-dialogo footer button:text-is("Fechar")');
    await esperar(1000);

    // ── o botão VR (só aparece com WebXR) e a entrada ──
    await pagina.waitForSelector("#jogo-vr:not([hidden])", { timeout: 10000 });
    ok(true, "com WebXR, o botão VR aparece no canto do jogo");
    await ev(() => { window.__avisos = []; const a = LNUX.aviso; LNUX.aviso = (m, t) => { window.__avisos.push(String(m)); return a.call(LNUX, m, t); }; });
    await pagina.click("#jogo-vr");
    await pagina.waitForFunction(() => C.vr.ativo, null, { timeout: 10000 }).catch(async (err) => { console.log("avisos:", await ev(() => window.__avisos)); throw err; });
    await esperar(900);
    let e = await ev(() => {
      const p = window.Companhia.palco;
      return { rig: p.camera.parent && p.camera.parent.name, presente: p.renderer.xr.isPresenting, marca: "vr" in document.documentElement.dataset, botao: document.getElementById("jogo-vr").getAttribute("aria-pressed"),
        cabeca: p.ossoBruto("head").scale.x, esc: C.vr.esc, olhos: p.medidas.cabecaY - Math.min(0, p.medidas.peY) + p.altura * 0.055, emVR: p.mundo.emVR };
    });
    ok(e.rig === "vr-rig" && e.presente && e.marca && e.botao === "true" && e.emVR, "entrar: a sessão imersiva começa, a câmera vai para o corpo de quem joga e o botão fica marcado");
    ok(e.cabeca < 1e-3, "no VR, a cabeça da personagem some só para quem joga (a câmera está nos olhos)");
    ok(Math.abs(e.esc - e.olhos / 1.6) < 0.05 * e.esc, `o tamanho: os olhos de quem joga (1,60 m) ficam na altura dos olhos da personagem (escala ${e.esc.toFixed(2)})`);
    await foto("vr-dentro");

    // ── a cabeça: 360° (vira 90° para a esquerda e olha para baixo) ──
    const frenteDaCabeca = () => ev(() => {
      const p = window.Companhia.palco, T = THREE;
      const can = p.rotacaoCanonica("head", new T.Quaternion());
      const f = new T.Vector3(0, 0, 1).applyQuaternion(can).applyQuaternion(p.raiz.getWorldQuaternion(new T.Quaternion()));
      const c = p.camera.getWorldDirection(new T.Vector3());
      return { angulo: f.angleTo(c), f: f.toArray(), c: c.toArray(), rumo: p.mundo.rumo, giroCam: p.mundo.cam.giro };
    });
    await ev(() => { const a = Math.PI / 4; __xr.cabeca.q = [0, Math.sin(a), 0, Math.cos(a)]; });
    await esperar(1500);
    let c = await frenteDaCabeca();
    ok(c.angulo < 0.35 && c.c[0] < -0.9, `a cabeça da personagem segue o óculos virando 90° (diferença de ${(c.angulo * 180 / Math.PI).toFixed(0)}°)`);
    ok(Math.abs(Math.atan2(Math.sin(c.rumo - Math.PI / 2 - Math.PI), Math.cos(c.rumo - Math.PI / 2 - Math.PI))) < 0.3, `virando demais a cabeça, o corpo vira junto (rumo ${(c.rumo * 180 / Math.PI).toFixed(0)}°)`);
    await ev(() => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.7, Math.PI / 2, 0, "YXZ")); __xr.cabeca.q = q.toArray(); });
    await esperar(800);
    c = await frenteDaCabeca();
    ok(c.angulo < 0.35 && c.f[1] < -0.45, `olhando para baixo, a cabeça abaixa junto (diferença de ${(c.angulo * 180 / Math.PI).toFixed(0)}°)`);
    await ev(() => { __xr.cabeca.q = [0, 0, 0, 1]; });
    await esperar(1500);

    // ── os controles: a mão vai até eles e os dedos fecham com o gatilho ──
    await ev(() => { __xr.fontes.e = __xr.controle("left"); __xr.fontes.d = __xr.controle("right"); __xr.trocar([__xr.fontes.e, __xr.fontes.d]); });
    await ev(() => {
      const d = __xr.fontes.d, s = __xr.fontes.e;
      d.gripSpace.p = [0.22, 1.25, -0.35]; d.targetRaySpace.p = [0.22, 1.25, -0.35];
      s.gripSpace.p = [-0.22, 1.1, -0.25]; s.targetRaySpace.p = [-0.22, 1.1, -0.25];
    });
    await esperar(900);
    e = await ev(() => {
      const p = window.Companhia.palco, T = THREE, m = C.vr.maos.find((x) => x.lado === "right"), me = C.vr.maos.find((x) => x.lado === "left");
      const mao = p.nos.rightHand.getWorldPosition(new T.Vector3()), maoE = p.nos.leftHand.getWorldPosition(new T.Vector3());
      return { ok: m.ok && me.ok, dist: mao.distanceTo(m.pos), distE: maoE.distanceTo(me.pos), altura: p.altura, ras: p.rastreado };
    });
    ok(e.ok && e.dist < 0.08 * e.altura && e.distE < 0.08 * e.altura, `as mãos da personagem vão onde os controles estão (a ${(e.dist * 100).toFixed(1)} e ${(e.distE * 100).toFixed(1)} cm)`);
    ok(e.ras && e.ras.bracos && e.ras.maos && e.ras.cabeca, "no VR, os braços, as mãos e a cabeça saem do óculos (as emoções não mexem neles)");
    const angulo = (n) => ev((n) => { const q = window.Companhia.palco.pose[n]; return 2 * Math.acos(Math.min(1, Math.abs(q.w))); }, n);
    const antesDedo = await angulo("rightIndexProximal");
    await ev(() => { const b = __xr.fontes.d.gamepad.buttons; b[0].value = 1; b[0].pressed = true; b[1].value = 1; b[1].pressed = true; });
    await esperar(400);
    const indicador = await angulo("rightIndexProximal"), medio = await angulo("rightMiddleIntermediate");
    ok(antesDedo < 0.3 && indicador > 0.9 && medio > 1.1, `o gatilho fecha o indicador e o aperto fecha os outros dedos (${antesDedo.toFixed(2)} → ${indicador.toFixed(2)} rad)`);
    await ev(() => { const b = __xr.fontes.d.gamepad.buttons; b[0].value = 0; b[0].pressed = false; b[1].value = 0; b[1].pressed = false; });

    // ── a sala recebe a pose do VR ──
    e = await ev(() => { const st = window.Companhia.sala.meuEstado(); return { cabeca: !!(st.pose && st.pose.head), mao: !!(st.pose && st.pose.rightHand), dedo: !!(st.pose && st.pose.rightIndexProximal) }; });
    ok(e.cabeca && e.mao && e.dedo, "na sala, os outros recebem a cabeça, as mãos e os dedos do VR");

    // ── o analógico esquerdo anda; o direito vira 30° ──
    const raiz = () => ev(() => window.Companhia.palco.raiz.position.toArray());
    let r0 = await raiz();
    await ev(() => { __xr.fontes.e.gamepad.axes[3] = -1; });
    await esperar(1000);
    await ev(() => { __xr.fontes.e.gamepad.axes[3] = 0; });
    let r1 = await raiz();
    ok(r0[2] - r1[2] > 0.5 && Math.abs(r1[0] - r0[0]) < 0.4, `o analógico esquerdo anda para onde a cabeça olha (${(r0[2] - r1[2]).toFixed(2)} m para a frente)`);
    const giro0 = await ev(() => C.vr.giroRig);
    await ev(() => { __xr.fontes.d.gamepad.axes[2] = 1; });
    await esperar(250);
    await ev(() => { __xr.fontes.d.gamepad.axes[2] = 0; });
    await esperar(250);
    const giro1 = await ev(() => C.vr.giroRig);
    ok(Math.abs(giro1 - giro0 + Math.PI / 6) < 0.01, `o analógico direito vira 30° de uma vez (${((giro1 - giro0) * 180 / Math.PI).toFixed(0)}°)`);
    await ev(() => { __xr.fontes.d.gamepad.axes[2] = -1; });
    await esperar(250);
    await ev(() => { __xr.fontes.d.gamepad.axes[2] = 0; });
    await esperar(1500);

    // ── andar de verdade ──
    r0 = await raiz();
    for (let i = 1; i <= 10; i++) { await ev((i) => { __xr.cabeca.p = [0.05 * i, 1.6, 0]; }, i); await esperar(60); }
    await esperar(400);
    r1 = await raiz();
    const esc = await ev(() => C.vr.esc);
    ok(Math.abs((r1[0] - r0[0]) - 0.5 * esc) < 0.12 * esc, `andar de verdade pela sala anda com a personagem (${(r1[0] - r0[0]).toFixed(2)} m de ${(0.5 * esc).toFixed(2)})`);
    e = await ev(() => { const p = window.Companhia.palco, T = THREE, cam = p.camera.getWorldPosition(new T.Vector3()), cab = p.nos.head.getWorldPosition(new T.Vector3()); return { dxz: Math.hypot(cam.x - cab.x, cam.z - cab.z), altura: p.altura }; });
    ok(e.dxz < 0.15 * e.altura, `a câmera continua nos olhos da personagem depois de andar (${(e.dxz * 100).toFixed(1)} cm da cabeça)`);

    // ── se abaixar ──
    const quadrilAntes = await ev(() => window.Companhia.palco.nos.hips.getWorldPosition(new THREE.Vector3()).y);
    await ev(() => { __xr.cabeca.p = [0.5, 1.05, 0]; });
    await esperar(900);
    e = await ev(() => {
      const p = window.Companhia.palco, T = THREE;
      return { quadril: p.nos.hips.getWorldPosition(new T.Vector3()).y, pe: Math.min(p.nos.leftFoot.getWorldPosition(new T.Vector3()).y, p.nos.rightFoot.getWorldPosition(new T.Vector3()).y) - p.raiz.position.y,
        abaixou: C.vr.estado().abaixou, qd: (window.Companhia.sala.meuEstado().qd || [0, 0, 0])[1], altura: p.altura };
    });
    ok(e.abaixou && quadrilAntes - e.quadril > 0.12 * e.altura && e.pe < 0.12 * e.altura, `se abaixar abaixa a personagem com os pés no chão (o quadril desceu ${((quadrilAntes - e.quadril) * 100).toFixed(0)} cm)`);
    ok(e.qd < -0.1, "na sala, os outros a veem abaixada");
    await ev(() => { __xr.cabeca.p = [0.5, 1.6, 0]; });
    await esperar(800);

    // ── o painel: Y abre; o raio e o gatilho apertam uma expressão ──
    await ev(() => { __xr.fontes.e.gamepad.buttons[5].pressed = true; });
    await esperar(200);
    await ev(() => { __xr.fontes.e.gamepad.buttons[5].pressed = false; });
    await esperar(300);
    e = await ev(() => C.vr.estado().painel);
    ok(e.visivel && e.aba === "expressoes" && e.botoes.includes("Feliz") && e.botoes.includes("Sair do VR"), "o Y abre o painel, com as expressões e o Sair do VR");
    /** Mira o raio da mão direita no meio de um botão do painel. */
    const mirar = (rotulo) => ev((rotulo) => {
      const pn = C.vr.painel, T = THREE, b = pn.botoes.find((x) => x.rotulo === rotulo);
      const L = 0.68, A = 0.68 * 720 / 1024;
      const local = new T.Vector3(((b.x + b.w / 2) / 1024 - 0.5) * L, (0.5 - (b.y + b.h / 2) / 720) * A, 0);
      pn.malha.updateMatrix();
      const alvo = local.applyMatrix4(pn.malha.matrix);
      const origem = new T.Vector3(0.7, 1.3, -0.1);
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, -1), alvo.clone().sub(origem).normalize());
      __xr.fontes.d.targetRaySpace.p = origem.toArray();
      __xr.fontes.d.targetRaySpace.q = q.toArray();
    }, rotulo);
    const apertar = async () => { await esperar(250); await ev(() => __xr.evento("selectstart", __xr.fontes.d)); await esperar(60); await ev(() => __xr.evento("selectend", __xr.fontes.d)); await esperar(250); };
    await mirar("Feliz");
    await esperar(250);
    e = await ev(() => C.vr.estado().maos.find((m) => m.lado === "right"));
    ok(!!e.mira, "o raio da mão direita encosta no painel");
    await apertar();
    ok(await ev(() => window.Companhia.palco.emocao === "feliz"), "o gatilho no botão Feliz liga a expressão (como a tecla 1)");
    await foto("vr-painel");

    // ── o bate-papo: o teclado do painel manda pelo campo da página ──
    await mirar("Bate-papo");
    await apertar();
    e = await ev(() => C.vr.estado().painel);
    ok(e.aba === "papo" && e.botoes.includes("q") && e.botoes.includes("Enviar"), "a aba Bate-papo mostra o teclado");
    for (const letra of ["o", "i"]) { await mirar(letra); await apertar(); }
    await mirar("Espaço"); await apertar();
    for (const letra of ["v", "r"]) { await mirar(letra); await apertar(); }
    ok(await ev(() => C.vr.painel.texto === "oi vr"), "as teclas do painel escrevem (pelo raio)");
    await mirar("Enviar"); await apertar();
    await pagina.waitForFunction(() => /oi vr/.test(document.getElementById("mensagens").textContent), null, { timeout: 10000 }).then(() => ok(true, "Enviar manda a mensagem para a sala"), () => ok(false, "Enviar manda a mensagem para a sala"));

    // ── Movimento e Opções ──
    await mirar("Movimento"); await apertar();
    e = await ev(() => C.vr.estado().painel);
    ok(e.botoes.includes("Voar") && e.botoes.includes("Recalibrar a altura (fique em pé)") && e.botoes.some((b) => /^Virar/.test(b)), "a aba Movimento tem voar, virar e recalibrar a altura");
    await mirar("Voar"); await apertar();
    ok(await ev(() => window.Companhia.palco.mundo.voando), "Voar no painel faz voar (quem criou a sala pode)");
    await mirar("Voar"); await apertar();
    await mirar("Opções"); await apertar();
    e = await ev(() => C.vr.estado().painel);
    ok(e.botoes.length > 8, `a aba Opções tem os itens da janela Opções (${e.botoes.length} botões)`);
    await ev(() => { __xr.fontes.e.gamepad.buttons[5].pressed = true; });
    await esperar(200);
    await ev(() => { __xr.fontes.e.gamepad.buttons[5].pressed = false; });
    await esperar(200);

    // ── as mãos de verdade: o pulso leva a mão e os dedos dobram como os de verdade ──
    await ev(() => {
      const m = __xr.mao("right"), W = [0.72, 1.2, -0.3], J = m.hand;
      const por = (nome, d) => { const j = J.get(nome); j.p = [W[0] + d[0], W[1] + d[1], W[2] + d[2]]; };
      por("wrist", [0, 0, 0]);
      const dedos = { "index-finger": -0.03, "middle-finger": -0.01, "ring-finger": 0.01, "pinky-finger": 0.03 };
      for (const [d, ox] of Object.entries(dedos)) {
        por(d + "-metacarpal", [ox, 0, -0.02]);
        por(d + "-phalanx-proximal", [ox, 0, -0.09]);
        if (d === "index-finger") { por(d + "-phalanx-intermediate", [ox, -0.04, -0.105]); por(d + "-phalanx-distal", [ox, -0.06, -0.08]); por(d + "-tip", [ox, -0.05, -0.06]); }
        else { por(d + "-phalanx-intermediate", [ox, 0, -0.135]); por(d + "-phalanx-distal", [ox, 0, -0.16]); por(d + "-tip", [ox, 0, -0.18]); }
      }
      por("thumb-metacarpal", [-0.03, -0.01, -0.02]); por("thumb-phalanx-proximal", [-0.05, -0.01, -0.05]); por("thumb-phalanx-distal", [-0.065, -0.01, -0.075]); por("thumb-tip", [-0.075, -0.01, -0.095]);
      m.targetRaySpace.p = W;
      __xr.fontes.m = m;
      __xr.trocar([m], [__xr.fontes.d]);
    });
    await esperar(900);
    const ind = await angulo("rightIndexProximal"), med = await angulo("rightMiddleProximal");
    e = await ev(() => { const p = window.Companhia.palco, m = C.vr.maos.find((x) => x.lado === "right"); return { ok: m.ok, mao: !!m.fonte.hand, dist: p.nos.rightHand.getWorldPosition(new THREE.Vector3()).distanceTo(m.pos), altura: p.altura }; });
    ok(e.ok && e.mao && e.dist < 0.08 * e.altura, `com as mãos de verdade (sem controle), a mão da personagem vai até o pulso (a ${(e.dist * 100).toFixed(1)} cm)`);
    ok(ind > 0.6 && med < 0.25, `os dedos seguem os de verdade: o indicador dobrado (${ind.toFixed(2)} rad), o médio esticado (${med.toFixed(2)} rad)`);

    // ── sair do VR ──
    await ev(() => C.vr.sair());
    await pagina.waitForFunction(() => !C.vr.ativo, null, { timeout: 5000 });
    await esperar(800);
    e = await ev(() => { const p = window.Companhia.palco; return { pai: p.camera.parent ? p.camera.parent.name : null, xr: p.renderer.xr.enabled, cabeca: p.ossoBruto("head").scale.x, marca: "vr" in document.documentElement.dataset, emVR: p.mundo.emVR, botao: document.getElementById("jogo-vr").getAttribute("aria-pressed"), rig: !!p.cena.getObjectByName("vr-rig") }; });
    ok(!e.pai && !e.xr && e.cabeca > 0.5 && !e.marca && !e.emVR && e.botao === "false" && !e.rig, "sair do VR volta a câmera do jogo, a cabeça e o botão");
    await foto("vr-saiu");

    // ── entrar de novo: os controles (os mesmos objetos a cada sessão) não acumulam raios, bolinhas nem ouvintes ──
    await pagina.click("#jogo-vr");
    await pagina.waitForFunction(() => C.vr.ativo, null, { timeout: 10000 });
    await esperar(500);
    e = await ev(() => {
      const xr = window.Companhia.palco.renderer.xr, raio = xr.getController(0), grip = xr.getControllerGrip(0);
      const ouv = (raio._listeners && raio._listeners.selectstart) || [];
      return { raios: raio.children.filter((o) => o.name === "vr-raio").length, marcas: grip.children.filter((o) => o.name === "vr-marca-mao").length, ouvintes: ouv.length };
    });
    ok(e.raios === 1 && e.marcas === 1 && e.ouvintes === 1, `entrar no VR de novo: um raio, uma bolinha e um ouvinte do gatilho por controle (${e.raios}, ${e.marcas}, ${e.ouvintes})`);
    await ev(() => C.vr.sair());
    await pagina.waitForFunction(() => !C.vr.ativo, null, { timeout: 5000 });
  } catch (err) {
    erros.push("exceção: " + (err && err.stack || err));
    console.log(err);
  }
  const ruins = consola.filter((m) => !/WebGL|GPU stall|THREE\.WebGLRenderer|favicon/.test(m));
  ok(!ruins.length, "sem erros no console" + (ruins.length ? ": " + ruins.slice(0, 5).join(" | ") : ""));
  await navegador.close();
  console.log(`\n${passos} ok, ${erros.length} falha(s)`);
  process.exit(erros.length ? 1 : 0);
})();
