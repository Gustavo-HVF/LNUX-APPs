// Teste das ANIMAÇÕES DO VRCHAT (Unity Humanoid) e do MENU RADIAL de ações, no Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_animacoes
//
// Monta aqui mesmo (nada baixado) um pacote do VRChat de mentira: .anim humanoides em texto (músculos + RootT/RootQ,
// como os do Unity), o Expression Menu com um submenu, o Animator Controller da camada Action (transições com
// condição "igual a" levando aos estados, um deles por uma Blend Tree), um ícone e um "Dummy" sem músculos.
// Cobre: o conversor de músculos (se abaixar: o quadril desce e os joelhos dobram; levantar o braço; o "Mirror" do
// Unity troca o lado), o menu do pacote dando os nomes, o ícone e a ordem, as variações que o menu não usa ficam de
// fora, o menu radial (pastas, "Mais", tocar, a ação marcada, Parar, teclas), andar tira a ação, e a pose que vai
// para a sala. Com o modelo de exemplo da pixiv (se baixar, ou LNUX_TESTE_VRM), também tira fotos para conferir.
// LNUX_TESTE_ANIM_PACOTE=pacote.unitypackage: importa também um pacote de verdade e fotografa cada animação.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { bonecoVRM0, unityPackage, png } = require("./companhia_arquivos.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const URL_VRM = "https://raw.githubusercontent.com/pixiv/three-vrm/v3.5.5/packages/three-vrm/examples/models/VRM1_Constraint_Twist_Sample.vrm";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

/** Um AnimationClip humanoide do Unity em texto. curvas: {atributo: [[tempo, valor], ...]}. */
function animUnity(nome, curvas, { loop = false, espelho = false, fim = null } = {}) {
  let ultimo = 0;
  const bloco = Object.entries(curvas).map(([attr, chaves]) => {
    ultimo = Math.max(ultimo, ...chaves.map((k) => k[0]));
    return `  - curve:\n      serializedVersion: 2\n      m_Curve:\n` + chaves.map(([t, v]) => `      - serializedVersion: 3\n        time: ${t}\n        value: ${v}\n        inSlope: 0\n        outSlope: 0\n        tangentMode: 0\n        weightedMode: 0\n        inWeight: 0.33333334\n        outWeight: 0.33333334\n`).join("") +
      `      m_PreInfinity: 2\n      m_PostInfinity: 2\n      m_RotationOrder: 4\n    attribute: ${attr}\n    path: \n    classID: 95\n    script: {fileID: 0}\n`;
  }).join("");
  return `%YAML 1.1\n%TAG !u! tag:unity3d.com,2011:\n--- !u!74 &7400000\nAnimationClip:\n  m_ObjectHideFlags: 0\n  m_Name: ${nome}\n  serializedVersion: 6\n  m_Legacy: 0\n  m_Compressed: 0\n  m_RotationCurves: []\n  m_CompressedRotationCurves: []\n  m_EulerCurves: []\n  m_PositionCurves: []\n  m_ScaleCurves: []\n` +
    `  m_FloatCurves:\n${bloco}  m_PPtrCurves: []\n  m_SampleRate: 30\n  m_WrapMode: 0\n  m_AnimationClipSettings:\n    serializedVersion: 2\n    m_StartTime: 0\n    m_StopTime: ${fim === null ? ultimo : fim}\n    m_OrientationOffsetY: 0\n    m_Level: 0\n    m_CycleOffset: 0\n` +
    `    m_LoopTime: ${loop ? 1 : 0}\n    m_KeepOriginalOrientation: 0\n    m_KeepOriginalPositionY: 1\n    m_KeepOriginalPositionXZ: 0\n    m_HeightFromFeet: 0\n    m_Mirror: ${espelho ? 1 : 0}\n  m_EditorCurves: []\n  m_Events: []\n`;
}
const fixo = (v) => [[0, v], [0.0833, v]];
/** Se abaixar (agachado, de cócoras): o corpo desce, as coxas sobem e os joelhos dobram. */
const AGACHAR = { "RootT.x": fixo(0), "RootT.y": fixo(0.42), "RootT.z": fixo(0.05), "RootQ.x": fixo(0.17), "RootQ.y": fixo(0), "RootQ.z": fixo(0), "RootQ.w": fixo(0.985),
  "Left Upper Leg Front-Back": fixo(1), "Right Upper Leg Front-Back": fixo(1), "Left Lower Leg Stretch": fixo(-1), "Right Lower Leg Stretch": fixo(-1),
  "Left Foot Up-Down": fixo(0.3), "Right Foot Up-Down": fixo(0.3), "Spine Front-Back": fixo(0.4), "Left Arm Down-Up": fixo(0.4), "Right Arm Down-Up": fixo(0.4), "LeftHand.Index.1 Stretched": fixo(-1) };
/** Levantar o braço esquerdo (de 0 a 1 em um segundo), em pé. */
const BRACO = { "RootT.x": [[0, 0], [1, 0]], "RootT.y": [[0, 1], [1, 1]], "RootT.z": [[0, 0], [1, 0]], "RootQ.x": [[0, 0], [1, 0]], "RootQ.y": [[0, 0], [1, 0]], "RootQ.z": [[0, 0], [1, 0]], "RootQ.w": [[0, 1], [1, 1]],
  "Left Arm Down-Up": [[0, 0.4], [1, 1]], "Right Arm Down-Up": [[0, 0.4], [1, 0.4]], "Left Lower Leg Stretch": [[0, 1], [1, 1]], "Right Lower Leg Stretch": [[0, 1], [1, 1]], "Left Forearm Stretch": [[0, 1], [1, 1]] };

const G = { agachar: "a1".padEnd(32, "1"), agacharUp: "a2".padEnd(32, "2"), braco: "a3".padEnd(32, "3"), dummy: "a4".padEnd(32, "4"), icone: "a5".padEnd(32, "5"), menu: "a6".padEnd(32, "6"), mais: "a7".padEnd(32, "7"), ctrl: "a8".padEnd(32, "8"), params: "a9".padEnd(32, "9"), arvore: "aa".padEnd(32, "a") };
const controle = (nome, tipo, param, valor, icone, sub) => `  - name: ${nome}\n    icon: {fileID: ${icone ? 2800000 : 0}${icone ? `, guid: ${icone}, type: 3` : ""}}\n    type: ${tipo}\n    parameter:\n      name: ${param}\n    value: ${valor}\n    style: 0\n    subMenu: {fileID: ${sub ? 11400000 : 0}${sub ? `, guid: ${sub}, type: 2` : ""}}\n    subParameters: []\n    labels: []\n`;
const menuVRC = (nome, controles) => `%YAML 1.1\n%TAG !u! tag:unity3d.com,2011:\n--- !u!114 &11400000\nMonoBehaviour:\n  m_ObjectHideFlags: 0\n  m_Script: {fileID: -340790334, guid: 67cc4cb7839cd3741b63733d5adf0442, type: 3}\n  m_Name: ${nome}\n  m_EditorClassIdentifier: \n  controls:\n${controles.join("")}`;
const CONTROLLER = `%YAML 1.1\n%TAG !u! tag:unity3d.com,2011:\n--- !u!1101 &110100001\nAnimatorStateTransition:\n  m_Name: \n  m_Conditions:\n  - m_ConditionMode: 6\n    m_ConditionEvent: Pose\n    m_EventTreshold: 7\n  m_DstStateMachine: {fileID: 0}\n  m_DstState: {fileID: 110200001}\n` +
  `--- !u!1101 &110100002\nAnimatorStateTransition:\n  m_Name: \n  m_Conditions:\n  - m_ConditionMode: 6\n    m_ConditionEvent: Pose\n    m_EventTreshold: 8\n  m_DstStateMachine: {fileID: 0}\n  m_DstState: {fileID: 110200002}\n` +
  `--- !u!1102 &110200001\nAnimatorState:\n  m_Name: Agachar\n  m_Motion: {fileID: 20600001}\n` +
  `--- !u!1102 &110200002\nAnimatorState:\n  m_Name: Braco\n  m_Motion: {fileID: 7400000, guid: ${G.braco}, type: 2}\n` +
  `--- !u!206 &20600001\nBlendTree:\n  m_Name: Agachar Arvore\n  m_Childs:\n  - serializedVersion: 2\n    m_Motion: {fileID: 7400000, guid: ${G.agachar}, type: 2}\n    m_Threshold: 0\n  - serializedVersion: 2\n    m_Motion: {fileID: 7400000, guid: ${G.agacharUp}, type: 2}\n    m_Threshold: 1\n  m_BlendParameter: PlaySpace\n`;
function pacoteVRChat() {
  const icone = png(32, 32, (x, y) => ((x - 16) ** 2 + (y - 16) ** 2 < 140 ? [0, 0, 0, 255] : [0, 0, 0, 0]), true); // preto no transparente, como os do icons8
  return unityPackage([
    { caminho: "Assets/Poses/Animacoes/Agachar.anim", dados: animUnity("Agachar", AGACHAR), guid: G.agachar },
    { caminho: "Assets/Poses/Animacoes/Agachar_UP.anim", dados: animUnity("Agachar_UP", { ...AGACHAR, "RootT.y": fixo(4) }), guid: G.agacharUp },
    { caminho: "Assets/Poses/Animacoes/Levantar braco.anim", dados: animUnity("Levantar braco", BRACO, { loop: true }), guid: G.braco },
    { caminho: "Assets/Poses/Animacoes/Dummy.anim", dados: animUnity("Dummy", { "RootT.y": fixo(0.1) }), guid: G.dummy },
    { caminho: "Assets/Poses/Icones/agachar.png", dados: icone, guid: G.icone },
    { caminho: "Assets/Poses/Menu/Menu Poses.asset", dados: menuVRC("Menu Poses", [controle("Agachar", 102, "Pose", 7, G.icone), controle("Mais", 103, "", 1, null, G.mais)]), guid: G.menu },
    { caminho: "Assets/Poses/Menu/Menu Poses Mais.asset", dados: menuVRC("Menu Poses Mais", [controle("Braço pra cima", 102, "Pose", 8, null)]), guid: G.mais },
    { caminho: "Assets/Poses/Action Poses.controller", dados: CONTROLLER, guid: G.ctrl },
  ]);
}

async function baixar(url, destino) {
  if (fs.existsSync(destino)) return true;
  try { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status); fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer())); return true; }
  catch (e) { return false; }
}

(async () => {
  const boneco = path.join(PASTA, "boneco-vrm0.vrm"), pacote = path.join(PASTA, "poses-vrchat.unitypackage"), solto = path.join(PASTA, "Levantar braco espelhado.anim");
  fs.writeFileSync(boneco, bonecoVRM0());
  fs.writeFileSync(pacote, pacoteVRChat());
  fs.writeFileSync(solto, animUnity("Levantar braco espelhado", BRACO, { espelho: true }));
  const vrmPixiv = process.env.LNUX_TESTE_VRM || path.join(PASTA, "exemplo-pixiv.vrm");
  const temPixiv = process.env.LNUX_TESTE_VRM ? fs.existsSync(vrmPixiv) : await baixar(URL_VRM, vrmPixiv);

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
  const importarPersonagem = async (arquivo) => {
    await menu("Personagem", "Importar ZIP ou .vrm...");
    await escolherArquivo(arquivo);
    await pagina.waitForFunction(() => window.Companhia.atual && window.Companhia.palco.modelo && window.Companhia.pronto && window.Companhia.palco.vrm, null, { timeout: 90000 });
    await esperar(600);
  };
  /** Medidas do corpo agora: alturas (no mundo) e o ângulo do joelho esquerdo. */
  const medir = () => ev(() => {
    const p = window.Companhia.palco, h = p.vrm.humanoid, T = window.THREE;
    p.raiz.updateMatrixWorld(true);
    const pos = (n) => { const o = h.getNormalizedBoneNode(n) || h.getRawBoneNode(n); return o ? o.getWorldPosition(new T.Vector3()) : null; };
    const q = pos("hips"), j = pos("leftLowerLeg"), c = pos("leftUpperLeg"), pe = pos("leftFoot"), mao = pos("leftHand"), maoD = pos("rightHand"), ombro = pos("leftUpperArm"), cab = pos("head");
    const a = new T.Vector3().subVectors(j, c).normalize(), b = new T.Vector3().subVectors(pe, j).normalize();
    return { quadril: q.y - p.raiz.position.y, base: p.alturaQuadril, joelho: Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) * 180 / Math.PI,
      mao: mao.y - ombro.y, maoD: maoD.y - ombro.y, cabeca: cab.y - p.raiz.position.y, peso: p.anim.peso, info: p.anim.info && p.anim.info.nome };
  });

  try {
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=conversa`);
    await pagina.waitForFunction(() => window.Companhia && window.Companhia.live2d !== undefined, null, { timeout: 30000 });
    await importarPersonagem(boneco);
    const parado = await medir();

    // ── importar o pacote do VRChat (o .unitypackage) e um .anim solto ──
    const imp = await ev(async ([s1, s2]) => {
      const blob = (s) => new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]);
      const r = await C.movimentos.importar(new Map([["Poses VRChat.unitypackage", blob(s1)], ["Levantar braco espelhado.anim", blob(s2)]]));
      return { novos: r.novos.map((m) => ({ nome: m.nome, tipo: m.tipo, pacote: m.pacote, icone: !!(m.menu && m.menu.icone), ordem: m.menu && m.menu.ordem, repetir: m.repetir, duracao: m.duracao })), erros: r.erros, pulados: r.pulados };
    }, [fs.readFileSync(pacote).toString("base64"), fs.readFileSync(solto).toString("base64")]);
    const nomes = imp.novos.map((m) => m.nome), doPacote = imp.novos.filter((m) => m.pacote === "Poses VRChat"), por = (n) => imp.novos.find((m) => m.nome === n) || {};
    ok(doPacote.map((m) => m.nome).join("|") === "Agachar|Braço pra cima" && nomes.includes("Levantar braco espelhado") && imp.novos.every((m) => m.tipo === "anim"),
      `o pacote do VRChat vira movimentos com os nomes do menu, na ordem do menu (o submenu "Mais" junto), e o .anim solto também: ${nomes.join(", ")}`);
    ok(por("Agachar").icone && !por("Braço pra cima").icone, "o ícone do menu vem junto (e o pacote dá o nome da pasta)");
    ok(imp.pulados.includes("Dummy") || !nomes.includes("Dummy"), `o "Dummy" (sem músculos) e a variação "_UP" que o menu não usa ficam de fora (pulados: ${imp.pulados.join(", ") || "—"})`);
    ok(!nomes.some((n) => /_UP/.test(n)) && !imp.erros.length, `nenhum erro na importação (${imp.erros.join(" / ") || "ok"})`);
    ok(por("Agachar").repetir === true && por("Agachar").duracao < 0.2, "uma pose (dois quadros) fica parada enquanto durar a ação");

    // ── o conversor: o clip canônico ──
    const clip = await ev(async () => {
      const l = await C.movimentos.lista(), c = await C.movimentos.clip(l.find((m) => m.nome === "Agachar").id);
      const tr = Object.fromEntries(c.tracks.map((t) => [t.name, Array.from(t.values.slice(0, t.name.endsWith("position") ? 3 : 4))]));
      return { trilhas: c.tracks.length, quadril: tr["hips.position"], temDedo: !!tr["leftIndexProximal.quaternion"], semDedoDireito: !tr["rightIndexProximal.quaternion"], olho: !!tr["leftEye.quaternion"] };
    });
    ok(clip.quadril && clip.quadril[1] < -0.35 && clip.quadril[1] > -0.75, `se abaixar: o quadril desce (RootT.y 0,42 → ${clip.quadril && clip.quadril[1].toFixed(2)} alturas do quadril)`);
    ok(clip.temDedo && clip.semDedoDireito && !clip.olho, "os dedos só entram na mão que a animação mexe (a outra fica no descanso); os olhos ficam com o olhar do VRM");

    // ── o menu radial: abrir pelo menu Movimento ──
    await menu("Movimento", "Menu de ações (sentar, deitar, emotes)...");
    await pagina.waitForSelector(".menu-radial .radial-item");
    const anel = await ev(() => ({ itens: [...document.querySelectorAll(".radial-item")].map((b) => b.getAttribute("aria-label")), titulo: document.querySelector(".radial-titulo").textContent, setores: document.querySelectorAll(".radial-setor").length }));
    ok(anel.itens.includes("Poses VRChat") && anel.itens.includes("Avulsos") && anel.itens[0] === "Parar" && anel.setores === anel.itens.length,
      `com dois pacotes, o anel mostra as pastas e o Parar: ${anel.itens.join(", ")} (título "${anel.titulo}")`);
    await pagina.click('.radial-item[aria-label="Poses VRChat"]');
    await pagina.waitForSelector('.radial-item[aria-label="Agachar"]');
    const pasta = await ev(() => ({ itens: [...document.querySelectorAll(".radial-item")].map((b) => b.getAttribute("aria-label")), titulo: document.querySelector(".radial-titulo").textContent, img: !!document.querySelector('.radial-item[aria-label="Agachar"] img'), svg: !!document.querySelector('.radial-item[aria-label="Braço pra cima"] svg') }));
    ok(pasta.itens.join("|") === "Voltar|Agachar|Braço pra cima" && pasta.titulo === "Poses VRChat", `a pasta abre com Voltar e as animações: ${pasta.itens.join(", ")}`);
    ok(pasta.img && pasta.svg, "o ícone do pacote aparece; sem ícone, um desenho nosso pelo nome");
    if (temPixiv) await pagina.screenshot({ path: path.join(FOTOS, "animacoes-menu-radial.png") });
    await pagina.click('.radial-item[aria-label="Agachar"]');
    await esperar(900);
    const agachada = await medir();
    const marcado = await ev(() => document.querySelector('.radial-item[aria-label="Agachar"]').getAttribute("aria-pressed"));
    ok(agachada.quadril < parado.quadril - 0.3 * parado.base && agachada.peso > 0.95 && agachada.info === "Agachar",
      `tocando "Agachar": o corpo desce (quadril ${parado.quadril.toFixed(2)} → ${agachada.quadril.toFixed(2)} m)`);
    ok(agachada.joelho > 60 && parado.joelho < 25, `e o joelho dobra (${parado.joelho.toFixed(0)}° → ${agachada.joelho.toFixed(0)}°)`);
    ok(marcado === "true", "no anel, a ação tocando fica marcada");

    // a pose que vai para a sala (os outros veem a ação)
    const sala = await ev(() => { const e = C.Sala.prototype.meuEstado.call({ palco: window.Companhia.palco, gesto: [0, ""], mochila: null, captura: null, poseDoVR: C.Sala.prototype.poseDoVR }); return { pose: e.pose && Object.keys(e.pose).length, qd: e.qd, ac: e.ac }; });
    ok(sala.pose >= 15 && sala.qd && sala.qd[1] < -0.3 && sala.ac === "Agachar", `numa sala, vão a pose e o quadril da ação (${sala.pose} ossos, quadril ${sala.qd && sala.qd[1]})`);

    // teclas: 3 escolhe o terceiro item (o braço)
    await pagina.keyboard.press("Digit3");
    await esperar(1500);
    const braco = await medir();
    ok(braco.info === "Braço pra cima" && braco.mao > 0.05 && braco.quadril > parado.quadril - 0.1 * parado.base, `a tecla 3 escolhe "Braço pra cima": o braço esquerdo sobe (mão ${braco.mao.toFixed(2)} m acima do ombro) e o corpo volta a ficar em pé`);
    if (temPixiv) await pagina.screenshot({ path: path.join(FOTOS, "animacoes-braco.png") });
    // Voltar e Parar
    await pagina.click('.radial-item[aria-label="Voltar"]');
    await pagina.click('.radial-item[aria-label="Parar"]');
    await esperar(800);
    const parou = await medir();
    ok(parou.peso < 0.05, "Parar tira a ação");
    await pagina.keyboard.press("Escape");
    ok(await ev(() => !document.querySelector(".menu-radial") && !C.menuRadial.aberto), "Esc fecha o menu");

    // o "Mirror" do Unity: a mesma animação para o outro lado
    await ev(async () => { const l = await C.movimentos.lista(); await window.Companhia.estudio.tocar(l.find((m) => m.nome === "Levantar braco espelhado").id); });
    await esperar(1500);
    const espelhado = await medir();
    ok(espelhado.maoD > 0.05 && espelhado.maoD > espelhado.mao + 0.15, `com "Mirror" ligado no Unity, quem levanta é o braço direito (direita ${espelhado.maoD.toFixed(2)}, esquerda ${espelhado.mao.toFixed(2)})`);
    await ev(() => window.Companhia.estudio.parar());

    // muitas animações: o "Mais" divide em páginas
    const pags = await ev(async () => {
      const curvas = (i) => `%YAML 1.1\n--- !u!74 &7400000\nAnimationClip:\n  m_Name: P${i}\n  m_Compressed: 0\n  m_FloatCurves:\n  - curve:\n      serializedVersion: 2\n      m_Curve:\n      - serializedVersion: 3\n        time: 0\n        value: ${i / 20}\n        inSlope: 0\n        outSlope: 0\n    attribute: Spine Front-Back\n    path: \n    classID: 95\n  m_PPtrCurves: []\n  m_AnimationClipSettings:\n    m_StopTime: 0\n    m_LoopTime: 0\n    m_Mirror: 0\n  m_EditorCurves: []\n`;
      const m = new Map();
      for (let i = 1; i <= 12; i++) m.set(`Emote ${String(i).padStart(2, "0")}.anim`, new Blob([curvas(i)]));
      await C.movimentos.importar(m, "Emotes");
      C.menuRadial.abrir({ palco: () => window.Companhia.palco });
      await new Promise((r) => setTimeout(r, 300));
      document.querySelector('.radial-item[aria-label="Emotes"]').click();
      await new Promise((r) => setTimeout(r, 100));
      const p1 = [...document.querySelectorAll(".radial-item")].map((b) => b.getAttribute("aria-label"));
      document.querySelector('.radial-item[aria-label="Mais"]').click();
      await new Promise((r) => setTimeout(r, 100));
      const p2 = [...document.querySelectorAll(".radial-item")].map((b) => b.getAttribute("aria-label"));
      C.menuRadial.fechar();
      return { p1, p2 };
    });
    ok(pags.p1.length === 10 && pags.p1[pags.p1.length - 1] === "Mais" && pags.p2[0] === "Voltar" && pags.p2.includes("Emote 12") && !pags.p2.includes("Mais"),
      `com 12 animações, a pasta tem duas páginas ("Mais" e "Voltar"): ${pags.p1.length} + ${pags.p2.length} itens`);

    // ── no jogo: tecla B, e andar tira a ação ──
    const jogo = await ev(async () => {
      const p = window.Companhia.palco, l = await C.movimentos.lista();
      p.tocarMovimento(await C.movimentos.clip(l.find((m) => m.nome === "Agachar").id), { repetir: true, transicao: 0, info: { tipo: "acao", id: "x", nome: "Agachar" } });
      const antes = p.anim.alvo;
      // (de mentira: a personagem "andando" no cenário, sem precisar de um mapa)
      const m = p.mundo, andando = m.andando;
      m.andando = true;
      Object.defineProperty(m, "estado", { get: () => "andando", set() {}, configurable: true });
      await new Promise((r) => setTimeout(r, 250));
      const depois = p.anim.alvo;
      delete m.estado; m.estado = "parado"; m.andando = andando;
      return { antes, depois };
    });
    ok(jogo.antes === 1 && jogo.depois === 0, "sair andando tira a ação (como no VRChat)");

    // ── fotos com o modelo da pixiv (para conferir de olho) e o pacote de verdade, se houver ──
    if (temPixiv) {
      await importarPersonagem(vrmPixiv);
      await pagina.click('button:text-is("Corpo")').catch(() => {});
      const foto = async (nome, arquivo) => {
        await ev(async (n) => { const l = await C.movimentos.lista(); const m = l.find((x) => x.nome === n); const p = window.Companhia.palco; p.tocarMovimento(await C.movimentos.clip(m.id), { repetir: true, transicao: 0, info: { tipo: "acao", id: m.id, nome: n } }); }, nome);
        await esperar(1200);
        await pagina.screenshot({ path: path.join(FOTOS, arquivo) });
      };
      await foto("Agachar", "animacoes-agachar.png");
      for (const real of (process.env.LNUX_TESTE_ANIM_PACOTE || "").split(path.delimiter).filter((x) => x && fs.existsSync(x))) {
        const r = await ev(async ([nome, s]) => { const b = new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]); const x = await C.movimentos.importar(new Map([[nome, b]])); return { novos: x.novos.map((m) => m.nome), erros: x.erros, pulados: x.pulados }; }, [path.basename(real), fs.readFileSync(real).toString("base64")]);
        console.log("  · pacote de verdade:", JSON.stringify(r));
        const base = path.basename(real).replace(/\W+/g, "-").slice(-24);
        for (const [i, n] of r.novos.entries()) await foto(n, `animacoes-real-${base}-${i}.png`);
      }
    }

    ok(!consola.length, `sem erros no console${consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""}`);
  } catch (e) {
    erros.push("exceção: " + e.message);
    console.log(e);
    try { await pagina.screenshot({ path: path.join(FOTOS, "animacoes-erro.png") }); } catch (x) { /* sem foto */ }
  } finally {
    await navegador.close();
  }
  console.log(`\n${passos} ok, ${erros.length} com problema`);
  if (erros.length) process.exit(1);
})();
