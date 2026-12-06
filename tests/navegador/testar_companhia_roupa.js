// Teste do conversor de ROUPAS (js/conversor-roupa.js e o painel "converter roupa" da página Conversão): um rabo
// (acessório, só com ossos próprios) preso no quadril com balanço, e uma camisa com os ossos do corpo ligada aos do
// avatar; num VRM 0.x (o boneco) e num VRM 1.0 (o Y Bot). As roupas são feitas aqui mesmo. No Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_roupa
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { bonecoVRM0, zip } = require("./companhia_arquivos.js");
const { nomeGuardado } = require("./companhia_menus.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall|TUNNEL/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

(async () => {
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  await nomeGuardado(contexto, "Duda");
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);

  try {
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=jogar`, { waitUntil: "commit" });
    await pagina.waitForSelector(".webc-quadrado", { timeout: 60000 });
    // ── as roupas de teste (feitas com o three.js e exportadas em .glb): o rabo e a camisa
    const feitas = await ev(async () => {
      await C.prepararVRM();
      const T = window.THREE, V = window.CompanhiaVRM;
      const glb = async (cena) => { const b = await new V.GLTFExporter().parseAsync(cena, { binary: true }); let s = ""; const u = new Uint8Array(b); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
      const malhaComOssos = (ossos, geo, pesos) => {
        const g = geo;
        const n = g.attributes.position.count, idx = new Uint16Array(n * 4), w = new Float32Array(n * 4);
        for (let i = 0; i < n; i++) { const [a, b] = pesos(new T.Vector3().fromBufferAttribute(g.attributes.position, i)); idx[i * 4] = a; w[i * 4] = 1; void b; }
        g.setAttribute("skinIndex", new T.Uint16BufferAttribute(idx, 4));
        g.setAttribute("skinWeight", new T.BufferAttribute(w, 4));
        const m = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ name: "Rosa", color: 0xff77aa }));
        return m;
      };
      // o rabo: 4 ossos para trás, a partir de y = 1 (feito para um corpo com o quadril a 1 m), em centímetros como os do Unity
      const cenaRabo = new T.Scene(), arm = new T.Group(); arm.name = "Armature"; arm.scale.setScalar(100); cenaRabo.add(arm);
      const ossosRabo = [];
      let pai = arm;
      for (let i = 0; i < 4; i++) { const b = new T.Bone(); b.name = i ? "Tail00" + i : "Tail"; b.position.set(0, i ? 0 : 1, i ? -0.15 : -0.1); pai.add(b); ossosRabo.push(b); pai = b; }
      cenaRabo.updateMatrixWorld(true);
      const geoRabo = new T.CylinderGeometry(4, 2, 50, 8, 8).rotateX(Math.PI / 2).translate(0, 100, -32);
      const rabo = malhaComOssos(ossosRabo, geoRabo, (p) => [Math.max(0, Math.min(3, Math.floor((-p.z - 10) / 15))), 0]);
      rabo.name = "Rabo";
      cenaRabo.add(rabo);
      rabo.bind(new T.Skeleton(ossosRabo), new T.Matrix4());
      // a camisa: os ossos do corpo (Hips, Spine, Chest com nomes de outro programa)
      const cenaCamisa = new T.Scene();
      const hips = new T.Bone(); hips.name = "J_Bip_C_Hips"; hips.position.set(0, 1, 0);
      const spine = new T.Bone(); spine.name = "J_Bip_C_Spine"; spine.position.set(0, 0.15, 0); hips.add(spine);
      const chest = new T.Bone(); chest.name = "J_Bip_C_Chest"; chest.position.set(0, 0.2, 0); spine.add(chest);
      const head = new T.Bone(); head.name = "J_Bip_C_Head"; head.position.set(0, 0.35, 0); chest.add(head);
      cenaCamisa.add(hips); cenaCamisa.updateMatrixWorld(true);
      const camisa = malhaComOssos([hips, spine, chest, head], new T.CylinderGeometry(0.16, 0.14, 0.5, 12, 6).translate(0, 1.25, 0), (p) => [p.y < 1.12 ? 0 : p.y < 1.3 ? 1 : 2, 0]);
      camisa.name = "Camisa";
      cenaCamisa.add(camisa);
      camisa.bind(new T.Skeleton([hips, spine, chest, head]), new T.Matrix4());
      return { rabo: await glb(cenaRabo), camisa: await glb(cenaCamisa), ybot: await (async () => { const b = await C.bonecoYBot(); let s = ""; const u = new Uint8Array(await b.arrayBuffer()); for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); })() };
    });
    const png = (r, g, b) => { const { png: f } = require("./companhia_arquivos.js"); return f(4, 4, () => [r, g, b]); };
    const arqRabo = path.join(PASTA, "rabo-de-teste.zip");
    fs.writeFileSync(arqRabo, zip([["Rabo/Rabo.glb", Buffer.from(feitas.rabo, "base64")], ["Rabo/Azul.png", png(30, 60, 240)], ["Rabo/Verde.png", png(30, 200, 60)]]));

    // ── os nomes dos ossos de pessoa ──
    const papeis = await ev(() => ["J_Bip_L_UpperArm", "mixamorig:RightForeArm", "Thigh.R", "Hips", "Tail", "Upper_Leg_L", "LeftHand", "Head_end"].map((n) => C.roupa.papelDoNome(n)));
    ok(JSON.stringify(papeis) === JSON.stringify(["leftUpperArm", "rightLowerArm", "rightUpperLeg", "hips", null, "leftUpperLeg", "leftHand", null]), `os ossos de pessoa pelo nome de cada programa: ${JSON.stringify(papeis)}`);

    // ── a personagem (o boneco, VRM 0.x) e o painel ──
    await ev(async (b64) => { await C.importarPacote(new Map([["Boneco.vrm", new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))])]])); }, bonecoVRM0().toString("base64"));
    await ev(() => C.webc.ir("conversao", { semTransicao: true }));
    await pagina.waitForSelector(".conversao-escolha[data-tipo=roupa]", { timeout: 30000 });
    ok((await pagina.locator(".conversao-escolha").count()) === 4, "a Conversão tem quatro escolhas: avatar, mapa, roupa e PC → Meta Quest");
    await pagina.click(".conversao-escolha[data-tipo=roupa]");
    const [esc] = await Promise.all([pagina.waitForEvent("filechooser"), pagina.click("#roupa-escolher").then(() => pagina.click('.lnux-dialogo:last-of-type footer button:text-is("Escolher pelo navegador...")'))]);
    await esc.setFiles(arqRabo);
    await pagina.waitForFunction(() => !document.querySelector("#roupa-converter").disabled, null, { timeout: 30000, polling: 250 });
    const texturas = await ev(() => [...document.querySelectorAll("#roupa-textura option")].map((o) => o.textContent));
    ok(texturas.join() === "A do arquivo,Azul,Verde", `a textura: a do arquivo ou as cores que vieram no ZIP (${texturas.join(", ")})`);
    await pagina.selectOption("#roupa-textura", { label: "Verde" });
    await pagina.click("#roupa-converter");
    await pagina.waitForSelector("#roupa-vestir", { timeout: 120000 });
    const resumo = await pagina.innerText(".conversao-resultado");
    ok(/Acessório/.test(resumo) && /Balanço: 1 cadeia/.test(resumo) && (await pagina.inputValue("#roupa-prender")) === "hips", `o rabo é um acessório, preso no quadril (pelo nome), com balanço: ${resumo.split("\n").slice(1, 3).join(" / ")}`);
    // o .vrm vestido: o rabo preso no quadril do avatar, na altura dele, com o balanço do VRM 0.x
    const vrm = await ev(async () => {
      // o resultado da prévia é o mesmo que vai para Baixar: lemos o .vrm de novo por dentro
      const blob = await new Promise((ok) => { const orig = LNUX.arquivos.salvar; LNUX.arquivos.salvar = async (b) => { LNUX.arquivos.salvar = orig; ok(b); }; document.querySelector("#roupa-baixar").click(); });
      const buf = await blob.arrayBuffer(), dv = new DataView(buf), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, dv.getUint32(12, true))));
      const hips = j.extensions.VRM.humanoid.humanBones.find((h) => h.bone === "hips").node;
      const tail = j.nodes.findIndex((n) => n.name === "Tail");
      const grupos = j.extensions.VRM.secondaryAnimation.boneGroups;
      const g = await new window.CompanhiaVRM.GLTFLoader().parseAsync(buf, "");
      g.scene.updateMatrixWorld(true);
      let caixa = null, cor = null;
      g.scene.traverse((o) => { if (o.isMesh && o.name === "Rabo") { o.updateMatrixWorld(true); const c = new THREE.Box3(); const v = new THREE.Vector3(); for (let i = 0; i < o.geometry.attributes.position.count; i++) { v.fromBufferAttribute(o.geometry.attributes.position, i); o.applyBoneTransform(i, v); c.expandByPoint(v); } caixa = c; const m = [].concat(o.material)[0]; cor = m.map && m.map.image ? (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 1; const x = cv.getContext("2d"); x.drawImage(m.map.image, 0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); })() : null; } });
      let hipsY = 0; g.scene.traverse((o) => { const a = g.parser.associations.get(o); if (a && a.nodes === hips) hipsY = o.getWorldPosition(new THREE.Vector3()).y; });
      return { filhoDoQuadril: (j.nodes[hips].children || []).includes(tail), grupo: grupos.some((x) => x.bones.includes(tail)), humanos: j.extensions.VRM.humanoid.humanBones.length, hipsY: +hipsY.toFixed(2),
        rabo: caixa ? { minY: +caixa.min.y.toFixed(2), maxY: +caixa.max.y.toFixed(2), minZ: +caixa.min.z.toFixed(2), maxZ: +caixa.max.z.toFixed(2) } : null, cor, tam: blob.size };
    });
    ok(vrm.filhoDoQuadril && vrm.grupo && vrm.humanos > 10, `no .vrm: o osso "Tail" é filho do quadril da personagem e balança (secondaryAnimation do VRM 0.x); o esqueleto de pessoa continua (${vrm.humanos} ossos)`);
    ok(vrm.rabo && Math.abs((vrm.rabo.minY + vrm.rabo.maxY) / 2 - vrm.hipsY) < 0.25 && Math.abs(vrm.rabo.maxZ - vrm.rabo.minZ) > 0.1,
      `o rabo fica na altura do quadril dela (quadril a ${vrm.hipsY} m; rabo de ${vrm.rabo && vrm.rabo.minY} a ${vrm.rabo && vrm.rabo.maxY} m)`);
    ok(vrm.cor && vrm.cor[1] > 150 && vrm.cor[2] < 120, `a textura escolhida (Verde) vai no rabo: ${JSON.stringify(vrm.cor)}`);
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-roupa.png") });
    // o ajuste refaz a prévia
    const antes = vrm.tam;
    await ev(() => { const i = document.querySelector("#roupa-tamanho"); i.value = "2"; i.dispatchEvent(new Event("input")); });
    await pagina.waitForFunction((t) => /200%/.test(document.querySelector(".roupa-valor").textContent), antes, { timeout: 5000, polling: 200 });
    await pagina.waitForFunction(() => !document.querySelector(".conversao-resultado").dataset.refazendo, null, { timeout: 60000, polling: 200 });
    const maior = await ev(async () => {
      const blob = await new Promise((ok) => { const orig = LNUX.arquivos.salvar; LNUX.arquivos.salvar = async (b) => { LNUX.arquivos.salvar = orig; ok(b); }; document.querySelector("#roupa-baixar").click(); });
      const g = await new window.CompanhiaVRM.GLTFLoader().parseAsync(await blob.arrayBuffer(), "");
      g.scene.updateMatrixWorld(true);
      let alt = 0; g.scene.traverse((o) => { if (o.isMesh && o.name === "Rabo") { const c = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < o.geometry.attributes.position.count; i++) { v.fromBufferAttribute(o.geometry.attributes.position, i); o.applyBoneTransform(i, v); c.expandByPoint(v); } alt = c.max.z - c.min.z; } });
      return +alt.toFixed(3);
    });
    ok(maior > (vrm.rabo.maxZ - vrm.rabo.minZ) * 1.6, `mexer no Tamanho (200%) refaz a roupa: o rabo fica maior (${(vrm.rabo.maxZ - vrm.rabo.minZ).toFixed(2)} → ${maior} m)`);
    // vestir: vira uma versão da personagem, já vestida
    await pagina.click("#roupa-vestir");
    await pagina.waitForFunction(async () => { const l = await C.listarPersonagens(); const p = await C.lerPersonagem(l[l.length - 1].id); const r = p.roupas.find((x) => x.id === p.roupaAtual); return p.roupas.length === 2 && r && / \+ Rabo$/.test(r.nome); }, null, { timeout: 30000, polling: 500 });
    ok(true, "\"Vestir na personagem\" guarda a personagem vestida como uma versão nova dela (\"... + Rabo\"), já em uso");

    // ── a camisa com os ossos do corpo, no Y Bot (VRM 1.0), pela API ──
    const corpo = await ev(async ([camisa, ybot]) => {
      const b = (s) => new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]);
      const roupa = await C.roupa.ler(new Map([["Camisa.glb", b(camisa)]]));
      const avatar = await C.roupa.lerAvatar(b(ybot));
      const aj = C.roupa.ajustePadrao(roupa, avatar);
      const r = await C.roupa.vestir(roupa, avatar, aj, {});
      const buf = await r.vrm.arrayBuffer(), dv = new DataView(buf), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, dv.getUint32(12, true))));
      const hb = j.extensions.VRMC_vrm.humanoid.humanBones;
      const malha = j.nodes.findIndex((n) => n.name === "Camisa"), skin = j.skins[j.nodes[malha].skin];
      // e abre como personagem (o three-vrm lê o arquivo)
      const V = window.CompanhiaVRM, L = new V.GLTFLoader(); L.register((p) => new V.VRMLoaderPlugin(p));
      const g = await L.parseAsync(buf, "");
      return { modo: aj.modo, ligados: aj.ligados, juntas: [hb.hips.node, hb.spine.node, hb.chest.node].every((n) => skin.joints.includes(n)), novos: j.nodes.length - avatar.json.nodes.length, vrm: !!g.userData.vrm,
        mtoon: !!(j.materials[j.meshes[j.nodes[malha].mesh].primitives[0].material].extensions || {}).VRMC_materials_mtoon, cadeias: r.cadeias };
    }, [feitas.camisa, feitas.ybot]);
    ok(corpo.modo === "corpo" && corpo.ligados >= 3 && corpo.juntas, `a camisa com os ossos do corpo (J_Bip_C_Hips...): ${corpo.ligados} ossos ligados aos do Y Bot (quadril, barriga, peito)`);
    ok(corpo.vrm && corpo.mtoon && corpo.novos === 1 && corpo.cadeias === 0, `o VRM 1.0 vestido abre como personagem; a camisa entra como um nó só (os ossos são os do avatar), com o material MToon e sem balanço (${JSON.stringify(corpo)})`);
    ok(consola.length === 0, "sem erros no console" + (consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log("  ✖ " + (e && e.stack || e));
    try { await pagina.screenshot({ path: path.join(FOTOS, "companhia-roupa-erro.png") }); } catch (x) { /* nada */ }
  } finally {
    await navegador.close();
  }
  console.log(`\nCompanhia (conversor de roupas): ${passos} ok, ${erros.length} com problema.`);
  process.exit(erros.length ? 1 : 0);
})();
