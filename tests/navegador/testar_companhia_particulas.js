// Teste das PARTÍCULAS do Unity (ParticleSystem) no WEBC, no Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_particulas
//
// Monta aqui mesmo (nada baixado) um pacote de efeitos de mentira, como os do VRChat: um prefab com um lança-chamas
// (um objeto vazio na altura da boca, a chama que solta faíscas quando morre, a fumaça em rajadas que acompanha o
// mundo, com a escala do pai encolhendo tudo), o Animator Controller que liga o efeito com o punho (GestureRight = 1),
// um material "aditivo" dos antigos (_TintColor), um de shader próprio que não veio no pacote (a mistura no
// _SrcBlend/_DstBlend, a textura é uma máscara sem alfa), um com GrabPass (só entorta o fundo: não desenha), e um
// segundo prefab de pegadas (dispara uma vez: aqui toca de novo a cada passo).
// Cobre: o leitor (sistemas, pais, lugar na mão direita, módulos, sub-emissores, escala), o material, importar para
// a biblioteca, o lugar no corpo, o menu radial (pasta Efeitos, ligar e desligar), as partículas vivas e desenhadas,
// o punho (Z), o que vai para a sala (e.ef, o pacote do PUT), a janela Opções › Efeitos e o mapa (a cena do Unity
// com um ParticleSystem vira um grupo WEBC_particulas que o mundo toca).
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { bonecoVRM0, unityPackage, png } = require("./companhia_arquivos.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

const G = { cometa: "bc".padEnd(32, "c"), matRastro: "bd".padEnd(32, "d"), prefab: "b1".padEnd(32, "1"), pegadas: "b2".padEnd(32, "2"), matChama: "b3".padEnd(32, "3"), matFumaca: "b4".padEnd(32, "4"), matVidro: "b5".padEnd(32, "5"),
  texChama: "b6".padEnd(32, "6"), texFumaca: "b7".padEnd(32, "7"), vidro: "b8".padEnd(32, "8"), ctrl: "b9".padEnd(32, "9"), cena: "ba".padEnd(32, "a"), matPegada: "bb".padEnd(32, "b") };
const CAB = "%YAML 1.1\n%TAG !u! tag:unity3d.com,2011:\n";
const constante = (k) => `      serializedVersion: 2\n      minMaxState: 0\n      scalar: ${k}\n      minScalar: ${k}\n`;
const entre = (a, b) => `      serializedVersion: 2\n      minMaxState: 3\n      scalar: ${b}\n      minScalar: ${a}\n`;
const curvaDesce = `      serializedVersion: 2\n      minMaxState: 1\n      scalar: 1\n      minScalar: 1\n      maxCurve:\n        serializedVersion: 2\n        m_Curve:\n        - serializedVersion: 3\n          time: 0\n          value: 1\n          inSlope: 0\n          outSlope: -1\n          tangentMode: 0\n        - serializedVersion: 3\n          time: 1\n          value: 0\n          inSlope: -1\n          outSlope: 0\n          tangentMode: 0\n`;
const cor = (r, g, b, a = 1) => `      serializedVersion: 2\n      minMaxState: 0\n      maxColor: {r: ${r}, g: ${g}, b: ${b}, a: ${a}}\n      minColor: {r: 1, g: 1, b: 1, a: 1}\n`;

/** Um ParticleSystem do Unity em texto (só os módulos que importam aqui). */
function sistema(id, go, o) {
  const subs = (o.subs || []).map(([alvo, tipo]) => `    - emitter: {fileID: ${alvo}}\n      type: ${tipo}\n      properties: 0\n      emitProbability: 1\n`).join("");
  return `--- !u!198 &${id}\nParticleSystem:\n  m_GameObject: {fileID: ${go}}\n  serializedVersion: 8\n  lengthInSec: ${o.duracao ?? 1}\n  simulationSpeed: 1\n  looping: ${o.repetir ?? 1}\n  prewarm: 0\n  playOnAwake: 1\n` +
    `  moveWithTransform: ${o.mundo ? 1 : 0}\n  scalingMode: ${o.escala ?? 1}\n  startDelay:\n${constante(0)}` +
    `  InitialModule:\n    serializedVersion: 3\n    enabled: 1\n    startLifetime:\n${o.vida || constante(0.6)}    startSpeed:\n${o.velocidade || constante(3)}    startColor:\n${o.cor || cor(1, 0.5, 0.1)}    startSize:\n${o.tamanho || constante(0.2)}` +
    `    startRotation:\n${constante(0)}    gravityModifier:\n${constante(o.gravidade ?? 0)}    maxNumParticles: ${o.max ?? 200}\n    size3D: 0\n    rotation3D: ${o.giro3d ? 1 : 0}\n` + (o.giro3d ? `    startRotationX:\n${constante(1.5707963)}    startRotationY:\n${constante(0)}` : "") +
    `  ShapeModule:\n    serializedVersion: 6\n    enabled: ${o.forma === undefined ? 1 : o.forma ? 1 : 0}\n    type: ${o.forma ?? 4}\n    angle: 12\n    length: 5\n    radiusThickness: 1\n    m_Position: {x: 0, y: 0, z: 0}\n    m_Rotation: {x: 0, y: 0, z: 0}\n    m_Scale: {x: 1, y: 1, z: 1}\n    radius:\n      value: ${o.raio ?? 0.05}\n    arc:\n      value: 360\n` +
    `  EmissionModule:\n    enabled: 1\n    serializedVersion: 4\n    rateOverTime:\n${constante(o.taxa ?? 0)}    rateOverDistance:\n${constante(0)}    m_BurstCount: ${o.rajada ? 1 : 0}\n    m_Bursts:\n` +
    (o.rajada ? `    - serializedVersion: 2\n      time: 0\n      countCurve:\n${constante(o.rajada).replace(/^(?=.)/gm, "  ")}      cycleCount: 0\n      repeatInterval: 0.2\n      probability: 1\n` : "") +
    `  SizeModule:\n    enabled: 1\n    curve:\n${curvaDesce}    separateAxes: 0\n` +
    `  ColorModule:\n    enabled: 1\n    gradient:\n      serializedVersion: 2\n      minMaxState: 1\n      maxGradient:\n        serializedVersion: 2\n        key0: {r: 1, g: 1, b: 1, a: 1}\n        key1: {r: 1, g: 1, b: 1, a: 0}\n        ctime0: 0\n        ctime1: 65535\n        atime0: 0\n        atime1: 65535\n        m_Mode: 0\n        m_NumColorKeys: 2\n        m_NumAlphaKeys: 2\n` +
    (o.colisao ? `  CollisionModule:\n    enabled: 1\n    serializedVersion: 4\n    type: 1\n    collisionMode: 0\n    m_Planes: []\n    m_Dampen:\n${constante(0)}    m_Bounce:\n${constante(0.5)}    m_EnergyLossOnCollision:\n${constante(0)}    minKillSpeed: 0\n    radiusScale: 1\n` : "") +
    (o.extra || "") +
    `  SubModule:\n    serializedVersion: 2\n    enabled: ${subs ? 1 : 0}\n    subEmitters:\n${subs}`;
}
function desenho(id, go, modo, mat, extra = "") {
  return `--- !u!199 &${id}\nParticleSystemRenderer:\n  m_GameObject: {fileID: ${go}}\n  m_Enabled: 1\n  m_Materials:\n  - {fileID: 2100000, guid: ${mat}, type: 2}\n  m_RenderMode: ${modo}\n  m_LengthScale: 2\n  m_VelocityScale: 0\n  m_MaxParticleSize: 0.5\n${extra}`;
}
/** Um objeto (GameObject + Transform) com os componentes dados. */
function objeto(docs, { go, tr, nome, pai = 0, pos = [0, 0, 0], esc = [1, 1, 1], rot = [0, 0, 0, 1], ativo = 1, comps = [] }) {
  docs.push(`--- !u!1 &${go}\nGameObject:\n  m_Component:\n  - component: {fileID: ${tr}}\n` + comps.map((c) => `  - component: {fileID: ${c}}\n`).join("") + `  m_Name: ${nome}\n  m_IsActive: ${ativo}\n`);
  docs.push(`--- !u!4 &${tr}\nTransform:\n  m_GameObject: {fileID: ${go}}\n  m_LocalRotation: {x: ${rot[0]}, y: ${rot[1]}, z: ${rot[2]}, w: ${rot[3]}}\n  m_LocalPosition: {x: ${pos[0]}, y: ${pos[1]}, z: ${pos[2]}}\n  m_LocalScale: {x: ${esc[0]}, y: ${esc[1]}, z: ${esc[2]}}\n  m_Father: {fileID: ${pai}}\n`);
}
/** O lança-chamas: a raiz (desligada, como no VRChat: o menu é que liga), a boca a 0,8 m, a chama, as faíscas (morte) e a fumaça (escala 0,5 no pai). */
function prefabFogo() {
  const d = [];
  // ids de 19 dígitos, como os do Unity (não cabem num número do JavaScript)
  const id = (n) => "54585999938" + String(n).padStart(8, "0");
  objeto(d, { go: id(1), tr: id(2), nome: "Fogo de teste", ativo: 0 });
  objeto(d, { go: id(3), tr: id(4), nome: "Boca", pai: id(2), pos: [0, 0.8, 0] });
  objeto(d, { go: id(5), tr: id(6), nome: "Chama", pai: id(4), comps: [id(7), id(8)] });
  d.push(sistema(id(7), id(5), { taxa: 60, mundo: 1, subs: [[id(11), 2]] }), desenho(id(8), id(5), 0, G.matChama));
  objeto(d, { go: id(9), tr: id(10), nome: "Faiscas", pai: id(6), comps: [id(11), id(12)] });
  d.push(sistema(id(11), id(9), { taxa: 0, rajada: 2, mundo: 1, forma: 0, velocidade: entre(0.5, 1.5), gravidade: 1, colisao: true, tamanho: constante(0.04) }), desenho(id(12), id(9), 1, G.matChama));
  objeto(d, { go: id(13), tr: id(14), nome: "Escala", pai: id(4), esc: [0.5, 0.5, 0.5] });
  objeto(d, { go: id(15), tr: id(16), nome: "Fumaca", pai: id(14), comps: [id(17), id(18)] });
  d.push(sistema(id(17), id(15), { taxa: 0, rajada: 3, mundo: 1, escala: 0, tamanho: constante(1), vida: constante(1.5), velocidade: constante(1), cor: cor(0.3, 0.3, 0.3, 0.8) }), desenho(id(18), id(15), 0, G.matFumaca));
  objeto(d, { go: id(19), tr: id(20), nome: "Distorcao", pai: id(4), comps: [id(21), id(22)] });
  d.push(sistema(id(21), id(19), { taxa: 5 }), desenho(id(22), id(19), 0, G.matVidro));
  return CAB + d.join("");
}
/** As pegadas: um "spawner" que dispara uma vez (0,1 s, 1 partícula) e faz nascer a pegada deitada no chão. */
function prefabPegadas() {
  const d = [];
  objeto(d, { go: 700, tr: 701, nome: "Pegadas R" });
  objeto(d, { go: 702, tr: 703, nome: "Spawner", pai: 701, comps: [704, 705], pos: [0, 0.05, 0] });
  d.push(sistema(704, 702, { duracao: 0.1, repetir: 0, taxa: 100000, max: 1, vida: constante(0.5), velocidade: constante(0), mundo: 1, forma: 0, subs: [[708, 0]] }),
    desenho(705, 702, 5, G.matPegada).replace("m_Enabled: 1", "m_Enabled: 0"));
  objeto(d, { go: 706, tr: 707, nome: "Pegada", pai: 701, comps: [708, 709] });
  d.push(sistema(708, 706, { taxa: 10, vida: constante(5), velocidade: constante(0), mundo: 1, forma: 0, giro3d: true, tamanho: constante(0.017) }),
    desenho(709, 706, 4, G.matPegada, "  m_Mesh: {fileID: 10209, guid: 0000000000000000e000000000000000, type: 0}\n"));
  return CAB + d.join("");
}
const material = (nome, shader, tex, extra = "") => CAB + `--- !u!21 &2100000\nMaterial:\n  m_Name: ${nome}\n  m_Shader: ${shader}\n  m_SavedProperties:\n    serializedVersion: 3\n    m_TexEnvs:\n` +
  `    - _MainTex:\n        m_Texture: {fileID: 2800000, guid: ${tex}, type: 3}\n        m_Scale: {x: 1, y: 1}\n        m_Offset: {x: 0, y: 0}\n    m_Floats:\n${extra}    m_Colors:\n    - _TintColor: {r: 0.5, g: 0.5, b: 0.5, a: 0.5}\n    - _Color: {r: 1, g: 1, b: 1, a: 1}\n`;
const CONTROLLER = CAB + `--- !u!1101 &110100001\nAnimatorStateTransition:\n  m_Name: \n  m_Conditions:\n  - m_ConditionMode: 6\n    m_ConditionEvent: GestureRight\n    m_EventTreshold: 1\n  m_DstState: {fileID: 110200001}\n--- !u!1102 &110200001\nAnimatorState:\n  m_Name: Fogo\n`;
const VIDRO = `Shader "Teste/Vidro" {\n  SubShader {\n    Tags { "Queue"="Transparent" }\n    GrabPass { }\n    Pass { CGPROGRAM\n      ENDCG }\n  }\n}\n`;
/** Uma cena do Unity com um chão e uma fonte de faíscas (para o mapa). */
function cenaComParticulas() {
  const d = [];
  objeto(d, { go: 900, tr: 901, nome: "Fonte", pos: [2, 0, 0], comps: [902, 903] });
  d.push(sistema(902, 900, { taxa: 30, forma: 0, velocidade: constante(1) }), desenho(903, 900, 0, G.matChama));
  return CAB + d.join("");
}
/** O cometa: a cabeça com rastro (um por partícula), luz (o módulo Lights com um Light do prefab) e ruído; e a fita (Ribbon) girando (orbital). */
function prefabCometa() {
  const d = [];
  const RASTRO = (modo) => `  TrailModule:\n    enabled: 1\n    mode: ${modo}\n    ratio: 1\n    lifetime:\n${constante(1)}    minVertexDistance: 0.05\n    textureMode: 0\n    ribbonCount: 1\n    worldSpace: 0\n    dieWithParticles: 1\n    sizeAffectsWidth: 1\n    sizeAffectsLifetime: 0\n    inheritParticleColor: 1\n` +
    `    colorOverLifetime:\n${cor(1, 1, 1)}    widthOverTrail:\n${constante(1)}    colorOverTrail:\n${cor(1, 1, 1)}`;
  const LUZES = `  LightsModule:\n    enabled: 1\n    ratio: 1\n    light: {fileID: 820}\n    randomDistribution: 0\n    color: 1\n    range: 0\n    intensity: 0\n    rangeCurve:\n${constante(1)}    intensityCurve:\n${constante(1)}    maxLights: 2\n`;
  const RUIDO = `  NoiseModule:\n    enabled: 1\n    strength:\n${constante(1.5)}    strengthY:\n${constante(1)}    strengthZ:\n${constante(1)}    separateAxes: 0\n    frequency: 2\n    damping: 0\n    octaves: 2\n    octaveMultiplier: 0.5\n    octaveScale: 2\n    scrollSpeed:\n${constante(1)}    positionAmount:\n${constante(1)}    rotationAmount:\n${constante(0)}    sizeAmount:\n${constante(0)}`;
  const ORBITAL = `  VelocityModule:\n    enabled: 1\n    x:\n${constante(0)}    y:\n${constante(0)}    z:\n${constante(0)}    orbitalX:\n${constante(0)}    orbitalY:\n${constante(3)}    orbitalZ:\n${constante(0)}    radial:\n${constante(0)}    speedModifier:\n${constante(1)}    inWorldSpace: 0\n`;
  const dois = (id, go, modo, a, b) => `--- !u!199 &${id}\nParticleSystemRenderer:\n  m_GameObject: {fileID: ${go}}\n  m_Enabled: 1\n  m_Materials:\n  - ${a ? `{fileID: 2100000, guid: ${a}, type: 2}` : "{fileID: 0}"}\n  - {fileID: 2100000, guid: ${b}, type: 2}\n  m_RenderMode: ${modo}\n  m_LengthScale: 2\n  m_MaxParticleSize: 0.5\n`;
  objeto(d, { go: 800, tr: 801, nome: "Cometa" });
  objeto(d, { go: 802, tr: 803, nome: "Cabeca", pai: 801, comps: [804, 805] });
  d.push(sistema(804, 802, { taxa: 20, mundo: 1, vida: constante(1), velocidade: constante(2), tamanho: constante(0.2), extra: RASTRO(0) + LUZES + RUIDO }), dois(805, 802, 0, G.matChama, G.matRastro));
  objeto(d, { go: 806, tr: 807, nome: "Fita", pai: 801, comps: [808, 809], pos: [0, 1, 0] });
  d.push(sistema(808, 806, { taxa: 30, vida: constante(1.5), velocidade: constante(0), raio: 0.4, tamanho: constante(0.1), extra: RASTRO(1) + ORBITAL }), dois(809, 806, 5, null, G.matRastro));
  objeto(d, { go: 818, tr: 819, nome: "Luz", pai: 801, ativo: 0, comps: [820] });
  d.push(`--- !u!108 &820\nLight:\n  m_GameObject: {fileID: 818}\n  m_Enabled: 1\n  m_Type: 2\n  m_Color: {r: 1, g: 0.2, b: 0.1, a: 1}\n  m_Intensity: 3\n  m_Range: 2\n`);
  return CAB + d.join("");
}
function pacoteCometa() {
  const branco = png(16, 16, (x, y) => { const r = Math.hypot(x - 7.5, y - 7.5) / 8; return [255, 255, 255, Math.max(0, Math.round(255 * (1 - r)))]; }, true);
  const faixa = png(16, 4, () => [255, 255, 255, 255], true);
  const embutido = (id) => `{fileID: ${id}, guid: 0000000000000000f000000000000000, type: 0}`;
  return unityPackage([
    { caminho: "Assets/Cometa/Cometa.prefab", dados: prefabCometa(), guid: G.cometa },
    { caminho: "Assets/Cometa/Chama.mat", dados: material("Chama", embutido(200), G.texChama), guid: G.matChama },
    { caminho: "Assets/Cometa/Rastro.mat", dados: material("Rastro", embutido(200), G.texFumaca), guid: G.matRastro },
    { caminho: "Assets/Cometa/chama.png", dados: branco, guid: G.texChama },
    { caminho: "Assets/Cometa/faixa.png", dados: faixa, guid: G.texFumaca },
  ]);
}
function pacoteEfeitos() {
  const branco = png(16, 16, (x, y) => { const r = Math.hypot(x - 7.5, y - 7.5) / 8; return [255, 255, 255, Math.max(0, Math.round(255 * (1 - r)))]; }, true);
  const mascara = png(16, 16, (x, y) => { const v = Math.max(0, Math.round(255 * (1 - Math.hypot(x - 7.5, y - 7.5) / 8))); return [v, v, v]; }); // sem alfa: fundo preto
  const embutido = (id) => `{fileID: ${id}, guid: 0000000000000000f000000000000000, type: 0}`;
  return unityPackage([
    { caminho: "Assets/Fogo/Fogo de teste.prefab", dados: prefabFogo(), guid: G.prefab },
    { caminho: "Assets/Fogo/Pegadas R.prefab", dados: prefabPegadas(), guid: G.pegadas },
    { caminho: "Assets/Fogo/Chama.mat", dados: material("Chama", embutido(200), G.texChama), guid: G.matChama },
    { caminho: "Assets/Fogo/Fumaca.mat", dados: material("Fumaca", "{fileID: 4800000, guid: cccccccccccccccccccccccccccccccc, type: 3}", G.texFumaca, "    - _SrcBlend: 5\n    - _DstBlend: 10\n    - _Mode: 0\n"), guid: G.matFumaca },
    { caminho: "Assets/Fogo/Vidro.mat", dados: material("Vidro", `{fileID: 4800000, guid: ${G.vidro}, type: 3}`, G.texFumaca), guid: G.matVidro },
    { caminho: "Assets/Fogo/Pegada.mat", dados: material("Pegada", embutido(211), G.texChama, "    - _Mode: 2\n"), guid: G.matPegada },
    { caminho: "Assets/Fogo/Vidro.shader", dados: VIDRO, guid: G.vidro },
    { caminho: "Assets/Fogo/chama.png", dados: branco, guid: G.texChama },
    { caminho: "Assets/Fogo/fumaca.png", dados: mascara, guid: G.texFumaca },
    { caminho: "Assets/Fogo/Gestos.controller", dados: CONTROLLER, guid: G.ctrl },
  ]);
}
function pacoteCena() {
  const branco = png(8, 8, () => [255, 200, 120, 255], true);
  return unityPackage([
    { caminho: "Assets/Cena.unity", dados: cenaComParticulas(), guid: G.cena },
    { caminho: "Assets/Chama.mat", dados: material("Chama", "{fileID: 200, guid: 0000000000000000f000000000000000, type: 0}", G.texChama), guid: G.matChama },
    { caminho: "Assets/chama.png", dados: branco, guid: G.texChama },
  ]);
}

(async () => {
  const boneco = path.join(PASTA, "boneco-vrm0.vrm");
  fs.writeFileSync(boneco, bonecoVRM0());
  const pacote = pacoteEfeitos(), cena = pacoteCena(), cometa = pacoteCometa();

  const navegador = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const contexto = await navegador.newContext({ viewport: { width: 1200, height: 800 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);
  const esperar = (ms) => pagina.waitForTimeout(ms);
  const menu = async (topo, item) => { await pagina.click(`.lnux-menubar > button:text-is("${topo}")`); await pagina.click(`.lnux-menu button:has(.rotulo:text-is("${item}"))`); };
  const escolherArquivo = async (arquivos) => {
    await pagina.waitForSelector(".lnux-dialogo");
    const [esc] = await Promise.all([pagina.waitForEvent("filechooser"), pagina.click('.lnux-dialogo:last-of-type footer button:text-is("Escolher pelo navegador...")')]);
    await esc.setFiles(arquivos);
  };

  try {
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=conversa`);
    await pagina.waitForFunction(() => window.Companhia && window.Companhia.live2d !== undefined, null, { timeout: 30000 });

    await ev(() => C.prepararVRM());
    // ── o leitor, sozinho ──
    const lido = await ev(async (b64) => {
      const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]);
      const arq = await C.lerUnityPackage(blob);
      const texto = await arq.get([...arq.keys()].find((n) => n.endsWith("Fogo de teste.prefab"))).text();
      const r = C.particulas.ler(texto), por = (n) => r.sistemas.find((s) => s.nome === n);
      const ch = por("Chama"), fa = por("Faiscas"), fu = por("Fumaca");
      return { n: r.sistemas.length, nomes: r.sistemas.map((s) => s.nome), chama: { pai: ch.pai, y: ch.lugar.pos[1], ativo: ch.ativo, mundo: ch.espaco, taxa: ch.taxa.k, forma: ch.forma && ch.forma.tipo, subs: ch.subs, cor: ch.cor.a },
        faiscas: { pai: fa.pai, sub: !!fa.ehSub, modo: fa.desenho.modo, colisao: fa.colisao && fa.colisao.tipo, rajadas: fa.rajadas.length }, fumaca: { pai: fu.pai, escala: fu.escala, esc: fu.lugar.esc, rajada: fu.rajadas[0] && fu.rajadas[0].n.k, ciclos: fu.rajadas[0] && fu.rajadas[0].ciclos },
        caminho: ch.caminho, idIntacto: /^\d{19}$/.test(ch.id) };
    }, pacote.toString("base64"));
    ok(lido.n === 4 && lido.nomes.join(",") === "Chama,Distorcao,Faiscas,Fumaca", `o prefab tem 4 sistemas, os pais antes dos filhos (${lido.nomes.join(", ")})`);
    ok(lido.idIntacto && lido.caminho === "Fogo de teste/Boca/Chama", `os ids de 19 dígitos do Unity ficam como texto e o caminho sai certo (${lido.caminho})`);
    ok(lido.chama.pai === -1 && Math.abs(lido.chama.y - 0.8) < 1e-4 && !lido.chama.ativo && lido.chama.mundo === "mundo" && lido.chama.taxa === 60 && lido.chama.forma === "cone",
      `a chama: na raiz, 0,8 m acima (a "Boca" vazia entra no lugar), desligada como a raiz, no mundo, 60 por segundo, cone`);
    ok(lido.chama.subs && lido.chama.subs[0].tipo === "morte" && lido.chama.subs[0].alvo === lido.nomes.indexOf("Faiscas"), "o sub-emissor de morte aponta para as faíscas (pelo fileID longo)");
    ok(lido.faiscas.sub && lido.faiscas.modo === "esticado" && lido.faiscas.colisao === "mundo" && lido.faiscas.rajadas === 1, "as faíscas: sub-emissor, esticadas, batem no mundo, uma rajada");
    ok(lido.fumaca.escala === "hierarquia" && Math.abs(lido.fumaca.esc[0] - 0.5) < 1e-4 && lido.fumaca.rajada === 3 && lido.fumaca.ciclos === 0, "a fumaça: escala da hierarquia (0,5 do pai), rajada de 3 que repete sem fim");
    const mats = await ev(async (b64) => {
      const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]);
      const arq = await C.lerUnityPackage(blob);
      const txt = async (fim) => arq.get([...arq.keys()].find((n) => n.endsWith(fim))).text();
      const m = async (fim, sh) => C.particulas.materialDoUnity(C.avatar.lerMat(await txt(fim)), sh ? await txt(sh) : null);
      return { chama: await m("Chama.mat"), fumaca: await m("Fumaca.mat"), vidro: await m("Vidro.mat", "Vidro.shader"), pegada: await m("Pegada.mat") };
    }, pacote.toString("base64"));
    ok(mats.chama.mistura === "somar" && Math.abs(mats.chama.cor[0] - 1) < 1e-3, `o "Particles/Additive" antigo soma, e o _TintColor dobra (${mats.chama.cor.join(", ")})`);
    ok(mats.fumaca.mistura === "alfa", `o shader que não veio: a mistura sai do _SrcBlend/_DstBlend do material (${mats.fumaca.mistura}, não opaco pelo _Mode 0)`);
    ok(mats.vidro.mistura === "distorcer" && mats.pegada.mistura === "alfa", `o GrabPass vira "distorcer" (${mats.vidro.mistura}) e o Standard Particles pelo _Mode (${mats.pegada.mistura})`);

    // ── a personagem, depois importar o pacote ──
    await menu("Personagem", "Importar ZIP ou .vrm...");
    await escolherArquivo(boneco);
    await pagina.waitForFunction(() => window.Companhia.atual && window.Companhia.palco && window.Companhia.palco.vrm && window.Companhia.pronto, null, { timeout: 90000 });
    await esperar(500);
    const imp = await ev(async (b64) => {
      const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]);
      const r = await C.efeitosParticulas.importar(new Map([["Efeitos de teste.unitypackage", blob]]));
      const dados = r.novos.length ? await C.efeitosParticulas.carregar(r.novos[0].id) : null;
      return { novos: r.novos.map((x) => ({ id: x.id, nome: x.nome, lugar: x.lugar, punho: x.punho, sistemas: x.sistemas, pacote: x.pacote })), erros: r.erros,
        texturas: dados ? dados.texturas.size : 0, semAlfa: dados ? [...dados.texturas.values()].map((t) => !!t.userData.semAlfa).sort().join(",") : "", materiais: dados ? Object.keys(dados.materiais).length : 0 };
    }, pacote.toString("base64"));
    const fogo = imp.novos.find((x) => x.nome === "Fogo de teste") || {}, pegadas = imp.novos.find((x) => x.nome === "Pegadas R") || {};
    ok(imp.novos.length === 2 && !imp.erros.length && fogo.sistemas === 4 && fogo.pacote === "Efeitos de teste", `o pacote vira 2 efeitos na biblioteca, sem erros (${imp.novos.map((x) => x.nome + "@" + x.lugar).join(", ")}; ${imp.erros.join(" / ") || "ok"})`);
    ok(fogo.punho && fogo.lugar === "boca" && pegadas.lugar === "peD", `o Animator com GestureRight = 1 marca "de punho"; o lugar pelo nome: o fogo na boca, as pegadas "R" no pé direito (${fogo.lugar}, ${pegadas.lugar})`);
    ok(imp.texturas === 2 && imp.semAlfa === "false,true" && imp.materiais >= 3, `as texturas guardadas (${imp.texturas}), a máscara sem alfa reconhecida, os materiais (${imp.materiais})`);

    // ── o menu radial: a pasta Efeitos liga o fogo ──
    await menu("Movimento", "Menu de ações (sentar, deitar, emotes)...");
    await pagina.waitForSelector(".menu-radial .radial-item");
    const anel = await ev(() => [...document.querySelectorAll(".radial-item")].map((b) => b.getAttribute("aria-label")));
    ok(anel.includes("Efeitos"), `o anel tem a pasta "Efeitos" (${anel.join(", ")})`);
    await pagina.click('.radial-item[aria-label="Efeitos"]');
    await pagina.waitForSelector('.radial-item[aria-label="Fogo de teste"]');
    await pagina.click('.radial-item[aria-label="Fogo de teste"]');
    await pagina.waitForFunction((id) => window.Companhia.palco.efeitos && window.Companhia.palco.efeitos.ligado(id), fogo.id, { timeout: 15000 });
    await esperar(400);
    const marcado = await ev(() => { const b = document.querySelector('.radial-item[aria-label="Fogo de teste"]'); return b.classList.contains("tocando") && b.getAttribute("aria-pressed") === "true"; });
    await pagina.keyboard.press("Escape");
    await esperar(800);
    const semPunho = await ev((id) => window.Companhia.palco.efeitos.vivos.get(id).ef.vivas, fogo.id);
    ok(marcado && semPunho === 0, `ligado pelo menu (marcado: ${marcado}); de punho, sem a mão fechada não sai nada (${semPunho} partículas)`);

    // segurar Z: o punho fecha e a chama sai da boca
    await pagina.keyboard.down("KeyZ");
    await esperar(1200);
    const comPunho = await ev((id) => {
      const p = window.Companhia.palco, v = p.efeitos.vivos.get(id), T = window.THREE, por = (n) => v.ef.sistemas.find((s) => s.def.nome === n);
      const cabeca = p.nos.head.getWorldPosition(new T.Vector3()), chama = por("Chama");
      const base = v.base.getWorldPosition(new T.Vector3());
      // as partículas da chama vão para a frente da personagem (no mundo: estão no espaço do mundo)
      let frente = 0; const dir = new T.Vector3(0, 0, 1).applyQuaternion(p.raiz.getWorldQuaternion(new T.Quaternion()));
      for (let i = 0; i < chama.n; i++) frente += (chama.pos[i * 3] - base.x) * dir.x + (chama.pos[i * 3 + 2] - base.z) * dir.z;
      const desenhadas = v.ef.sistemas.filter((s) => s.malha && s.malha.geometry.instanceCount > 0).map((s) => s.def.nome);
      return { chama: chama.n, faiscas: por("Faiscas").n, fumaca: por("Fumaca").n, dist: base.distanceTo(cabeca), frente: chama.n ? frente / chama.n : 0, desenhadas,
        vidroVisivel: por("Distorcao").material ? por("Distorcao").material.visible : null, tamFumaca: por("Fumaca").n ? por("Fumaca").tam[0] : 0, osso: v.base.parent && v.base.parent.name,
        meio: v.ef.raiz.position.y };
    }, fogo.id);
    ok(comPunho.chama > 20 && comPunho.fumaca > 0, `com Z, a chama sai (${comPunho.chama}) e a fumaça em rajadas (${comPunho.fumaca})`);
    ok(comPunho.desenhadas.includes("Chama") && comPunho.desenhadas.includes("Fumaca"), `desenhadas por instâncias: ${comPunho.desenhadas.join(", ")}`);
    ok(comPunho.dist < 0.25 && Math.abs(comPunho.meio + 0.8) < 1e-3, `presa na cabeça (o meio dos emissores no osso: desloca ${comPunho.meio.toFixed(2)} m, a ${comPunho.dist.toFixed(2)} m da cabeça)`);
    ok(comPunho.frente > 0.1, `a chama vai para a frente da personagem (${comPunho.frente.toFixed(2)} m em média)`);
    ok(comPunho.vidroVisivel === true, "o sistema de GrabPass agora desenha (o vidro que entorta o fundo)");
    ok(Math.abs(comPunho.tamFumaca - 0.5) < 0.01, `a escala de hierarquia: a fumaça de 1 m nasce com 0,5 m (${comPunho.tamFumaca.toFixed(3)})`);
    await esperar(800);
    const faiscas = await ev((id) => window.Companhia.palco.efeitos.vivos.get(id).ef.sistemas.find((s) => s.def.nome === "Faiscas").n, fogo.id);
    ok(faiscas > 0, `as faíscas nascem quando a chama morre (sub-emissor de morte: ${faiscas})`);
    // o que vai para a sala: os ligados (e.ef) e o punho (e.pu)
    const sala = await ev(async (id) => {
      const pac = await C.efeitosParticulas.paraSala([id]);
      const volta = await C.efeitosParticulas.deSala(JSON.parse(JSON.stringify(pac)));
      const ef = volta.get(id);
      return { versao: pac.versao, n: pac.efeitos.length, texturas: Object.values(pac.efeitos[0].texturas).every((x) => /^data:image\/png;base64,/.test(x)), tam: JSON.stringify(pac).length,
        volta: ef && ef.def.sistemas.length, texVolta: ef && ef.texturas.size, punho: ef && ef.reg.punho };
    }, fogo.id);
    ok(sala.versao === 1 && sala.n === 1 && sala.texturas && sala.volta === 4 && sala.texVolta === 2 && sala.punho, `o pacote da sala leva a descrição e as texturas pequenas (${Math.round(sala.tam / 1024)} KB) e volta inteiro`);
    await pagina.keyboard.up("KeyZ");
    await esperar(1700);
    const soltou = await ev((id) => window.Companhia.palco.efeitos.vivos.get(id).ef.sistemas.find((s) => s.def.nome === "Chama").n, fogo.id);
    ok(soltou === 0, `soltou o Z: a chama para de sair e as que estavam morrem (${soltou})`);

    // ── as pegadas: tocam de novo a cada passo ──
    const passos1 = await ev(async (id) => {
      // (o pacote todo veio "de punho", por causa do Animator; as pegadas não precisam)
      await C.efeitosParticulas.definirPunho(id, false);
      const p = window.Companhia.palco; await p.efeitos.ligar(id, true);
      const v = p.efeitos.vivos.get(id);
      return { passo: v.passo, osso: v.base.parent === p.nos.rightFoot };
    }, pegadas.id);
    await esperar(600);
    const antes = await ev((id) => window.Companhia.palco.efeitos.vivos.get(id).ef.sistemas.find((s) => s.def.nome === "Pegada").n, pegadas.id);
    await ev(() => { window.Companhia.palco.raiz.position.x += 0.6; });
    await esperar(400);
    await ev(() => { window.Companhia.palco.raiz.position.x += 0.6; });
    await esperar(400);
    const depois = await ev((id) => { const s = window.Companhia.palco.efeitos.vivos.get(id).ef.sistemas.find((x) => x.def.nome === "Pegada"); return { n: s.n, max: s.max, y: s.n ? s.pos[1] : null }; }, pegadas.id);
    ok(passos1.passo && passos1.osso, "as pegadas (sistemas de uma vez só) ficam no pé direito, no modo de passo");
    ok(antes >= 1 && depois.n > antes, `cada passo deixa mais pegadas (${antes} → ${depois.n}); o spawner de 1 partícula continua de 1`);
    ok(await ev((id) => window.Companhia.palco.efeitos.vivos.get(id).ef.sistemas.find((s) => s.def.nome === "Spawner").max === 1, pegadas.id), "o sistema de max 1 não vira 8");

    // ── a janela Opções › Efeitos ──
    await menu("Personagem", "Efeitos de partículas...");
    await pagina.waitForSelector("#lista-efeitos .efeito-linha");
    const janela = await ev(() => [...document.querySelectorAll("#lista-efeitos .efeito-linha")].map((l) => ({ nome: l.querySelector("strong, .nome") ? l.querySelector("strong, .nome").textContent : l.textContent.slice(0, 40), lugar: l.querySelector("select.efeito-lugar").value })));
    ok(janela.length === 2 && janela.some((l) => l.lugar === "boca"), `a janela lista os efeitos com o lugar de cada um (${janela.map((l) => l.lugar).join(", ")})`);
    await pagina.selectOption(`.efeito-linha[data-efeito="${fogo.id}"] select.efeito-lugar`, "maoD");
    await esperar(300);
    const mudou = await ev(async (id) => ({ guardado: (await C.efeitosParticulas.lista()).find((x) => x.id === id).lugar, osso: window.Companhia.palco.efeitos.vivos.get(id).base.parent === window.Companhia.palco.nos.rightHand }), fogo.id);
    ok(mudou.guardado === "maoD" && mudou.osso, "trocar o lugar guarda e muda o efeito ligado de osso na hora");
    await pagina.screenshot({ path: path.join(FOTOS, "particulas-janela.png") });
    await pagina.click(`.efeito-linha[data-efeito="${pegadas.id}"] button:text-is("Apagar")`);
    await esperar(300);
    ok((await ev(async () => (await C.efeitosParticulas.lista()).length)) === 1, "Apagar tira o efeito da biblioteca");
    await pagina.click('.lnux-dialogo footer button:text-is("Fechar")');

    // ── rastros, luzes, ruído e orbital (o cometa) ──
    const lidoCometa = await ev(async (b64) => {
      const arq = await C.lerUnityPackage(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
      const r = C.particulas.ler(await arq.get([...arq.keys()].find((n) => n.endsWith("Cometa.prefab"))).text()), por = (n) => r.sistemas.find((s) => s.nome === n);
      const ca = por("Cabeca"), fi = por("Fita");
      return { rastro: ca.rastro && !ca.rastro.fita && ca.rastro.tamLargura, fita: fi.rastro && fi.rastro.fita, mats: fi.desenho.materiais, modoFita: fi.desenho.modo,
        luz: ca.luzes && ca.luzes.luz, maxLuzes: ca.luzes && ca.luzes.max, ruido: ca.ruido && [ca.ruido.oitavas, ca.ruido.freq, ca.ruido.posicao.k].join(","), orbital: fi.velocidadeVida && fi.velocidadeVida.orbital[1].k };
    }, cometa.toString("base64"));
    ok(lidoCometa.rastro && lidoCometa.fita && lidoCometa.mats[0] === null && lidoCometa.mats[1] && lidoCometa.modoFita === "nenhum", "o leitor: o rastro (por partícula e em fita) e o material do rastro (o segundo do renderer)");
    ok(lidoCometa.luz && Math.abs(lidoCometa.luz.intensidade - 3) < 1e-6 && lidoCometa.luz.alcance === 2 && lidoCometa.luz.cor[1] < 0.3 && lidoCometa.maxLuzes === 2, `o módulo Lights aponta para o Light do prefab (${JSON.stringify(lidoCometa.luz)})`);
    ok(lidoCometa.ruido === "2,2,1" && lidoCometa.orbital === 3, `o ruído (oitavas, frequência, quanto mexe: ${lidoCometa.ruido}) e o orbital (${lidoCometa.orbital} rad/s)`);
    const vivoCometa = await ev(async (b64) => {
      const r = await C.efeitosParticulas.importar(new Map([["Cometa.unitypackage", new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))])]]));
      const id = r.novos[0].id, p = window.Companhia.palco;
      await C.efeitosParticulas.definirLugar(id, "raiz");
      await p.efeitos.ligar(id, true);
      const v = p.efeitos.vivos.get(id), fita = v.ef.sistemas.find((s) => s.def.nome === "Fita");
      const antes = fita.n ? [fita.pos[0], fita.pos[2]] : null;
      await new Promise((ok) => setTimeout(ok, 1500));
      const ca = v.ef.sistemas.find((s) => s.def.nome === "Cabeca"), T = window.THREE;
      const luzes = (p.cena.userData.luzesParticulas || []).filter((l) => l.luz.intensity > 0);
      const perto = luzes.every((l) => { let m = Infinity; const w = new T.Vector3(); for (let i = 0; i < ca.n; i++) m = Math.min(m, w.set(ca.pos[i * 3], ca.pos[i * 3 + 1], ca.pos[i * 3 + 2]).distanceTo(l.luz.position)); return m < 0.05; });
      // o orbital: sem velocidade própria, a mesma partícula (achada pelo instante em que nasceu) anda de lado
      let k = 0; for (let i = 1; i < fita.n; i++) if (fita.nasc[i] > fita.nasc[k]) k = i;
      const marca = fita.nasc[k], p0 = [fita.pos[k * 3], fita.pos[k * 3 + 2]];
      await new Promise((ok) => setTimeout(ok, 300));
      const j = Array.from(fita.nasc.slice(0, fita.n)).indexOf(marca);
      const andou = j < 0 ? 0 : Math.hypot(fita.pos[j * 3] - p0[0], fita.pos[j * 3 + 2] - p0[1]);
      return { id, rastros: ca.rastrosFeitos, fita: fita.rastrosFeitos, semParticulas: !fita.malha, luzes: luzes.length, vermelha: luzes.every((l) => l.luz.color.r > l.luz.color.g * 3), perto, distancia: luzes.map((l) => l.luz.distance), andou,
        larguras: ca.rMalha ? Array.from(ca.rLarg.array.slice(0, 4)) : [], drawRange: ca.rMalha && ca.rMalha.geometry.drawRange.count };
    }, cometa.toString("base64"));
    ok(vivoCometa.rastros > 10 && vivoCometa.drawRange > 0 && vivoCometa.larguras[0] > 0, `os rastros atrás das partículas (${vivoCometa.rastros} pedaços; a largura vem do tamanho: ${vivoCometa.larguras[0] && vivoCometa.larguras[0].toFixed(2)})`);
    ok(vivoCometa.fita > 5 && vivoCometa.semParticulas && vivoCometa.andou > 0.1, `a fita liga as partículas (${vivoCometa.fita} pedaços), sem desenhar as partículas (material vazio), girando pelo orbital (${vivoCometa.andou.toFixed(2)} m)`);
    ok(vivoCometa.luzes === 2 && vivoCometa.vermelha && vivoCometa.perto && vivoCometa.distancia.every((d) => Math.abs(d - 2) < 1e-3), `as luzes: 2 (o máximo do módulo), vermelhas como o Light, em cima das partículas, alcance 2 m`);
    await ev(async (id) => window.Companhia.palco.efeitos.ligar(id, false), vivoCometa.id);
    await esperar(1800);
    const apagou = await ev(() => (window.Companhia.palco.cena.userData.luzesParticulas || []).every((l) => l.luz.intensity === 0 && !l.dono));
    ok(apagou, "desligado (e sem partículas), as luzes apagam e voltam para a cena");

    // ── o vidro (GrabPass): numa tela própria, o fundo listrado entorta onde a partícula está ──
    const vidro = await ev(async () => {
      const T = window.THREE, tela = document.createElement("canvas"); tela.width = tela.height = 96;
      const r = new T.WebGLRenderer({ canvas: tela, antialias: false, preserveDrawingBuffer: true }); r.setSize(96, 96, false);
      const cena = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 0.1, 100); cam.position.set(0, 0, 3);
      const N = 64, px = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const v = (i % N) % 8 < 4 ? 255 : 0; px.set([v, v, v, 255], i * 4); }
      const listras = new T.DataTexture(px, N, N); listras.needsUpdate = true;
      const fundo = new T.Mesh(new T.PlaneGeometry(6, 6), new T.MeshBasicMaterial({ map: listras })); fundo.position.z = -1; cena.add(fundo);
      const prefab = `%YAML 1.1\n%TAG !u! tag:unity3d.com,2011:\n--- !u!1 &1\nGameObject:\n  m_Name: Vidro\n  m_IsActive: 1\n--- !u!4 &2\nTransform:\n  m_GameObject: {fileID: 1}\n  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}\n  m_LocalPosition: {x: 0, y: 0, z: 0}\n  m_LocalScale: {x: 1, y: 1, z: 1}\n  m_Father: {fileID: 0}\n` +
        `--- !u!198 &3\nParticleSystem:\n  m_GameObject: {fileID: 1}\n  lengthInSec: 5\n  looping: 1\n  moveWithTransform: 0\n  InitialModule:\n    enabled: 1\n    startLifetime:\n      minMaxState: 0\n      scalar: 100\n    startSpeed:\n      minMaxState: 0\n      scalar: 0\n    startSize:\n      minMaxState: 0\n      scalar: 2\n    maxNumParticles: 1\n  EmissionModule:\n    enabled: 1\n    rateOverTime:\n      minMaxState: 0\n      scalar: 100\n` +
        `--- !u!199 &4\nParticleSystemRenderer:\n  m_GameObject: {fileID: 1}\n  m_Enabled: 1\n  m_Materials:\n  - {fileID: 2100000, guid: 99999999999999999999999999999999, type: 2}\n  m_RenderMode: 0\n  m_MaxParticleSize: 5\n`;
      const def = C.particulas.ler(prefab);
      const ef = new C.particulas.Efeito(def, { cena, materiais: { "99999999999999999999999999999999": { mistura: "distorcer", cor: [1, 1, 1, 1], textura: null, forca: 0.12 } } });
      cena.add(ef.raiz); ef.atualizar(0.05, {}); ef.atualizar(0.05, {});
      const ler = () => { r.render(cena, cam); const c = document.createElement("canvas"); c.width = c.height = 96; const g = c.getContext("2d"); g.drawImage(tela, 0, 0); return g.getImageData(0, 0, 96, 96).data; };
      const com = ler(); ef.sistemas[0].malha.visible = false; const sem = ler();
      let dif = 0, difBorda = 0;
      for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) { const i = (y * 96 + x) * 4, d = Math.abs(com[i] - sem[i]) > 60; if (d) { const m = Math.hypot(x - 48, y - 48); if (m < 30) dif++; else difBorda++; } }
      const ligado = ef.sistemas[0].material.uniforms.ligado.value;
      ef.descartar(); r.dispose();
      return { n: def.sistemas[0] && ef.sistemas[0].n, dif, difBorda, ligado };
    });
    ok(vidro.ligado && vidro.dif > 150 && vidro.difBorda < vidro.dif / 4, `o vidro copia a tela e entorta o fundo no meio da partícula (${vidro.dif} pixels mudaram no meio, ${vidro.difBorda} longe dela)`);

    // ── o mapa: a cena do Unity com um ParticleSystem ──
    const mapa = await ev(async (b64) => {
      const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]);
      const arq = await C.lerUnityPackage(blob);
      const r = await C.unityCena.montar(arq, C.unityCena.cenas(arq)[0], {});
      let g = null; r.grupo.traverse((o) => { if (o.name === "WEBC_particulas") g = o; });
      const dados = g && g.userData.webc.particulas;
      return { feitas: r.particulas, achou: !!g, sistemas: dados && dados.sistemas.length, texturas: dados && Object.keys(dados.texturas).length, x: g && g.getWorldPosition(new window.THREE.Vector3()).x };
    }, cena.toString("base64"));
    ok(mapa.feitas === 1 && mapa.achou && mapa.sistemas === 1 && mapa.texturas === 1, `a cena vira um grupo WEBC_particulas com a descrição e a textura (${JSON.stringify(mapa)})`);
  } catch (e) {
    erros.push("exceção: " + e.message);
    console.log(e.stack);
    await pagina.screenshot({ path: path.join(FOTOS, "particulas-erro.png") }).catch(() => {});
  }
  if (consola.length) { erros.push("erros no console: " + consola.slice(0, 5).join(" | ")); }
  await navegador.close();
  console.log(`\n${passos} passos ok, ${erros.length} falharam`);
  if (erros.length) { for (const e of erros) console.log("  ✖ " + e); process.exit(1); }
})();
