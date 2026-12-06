// Teste do conversor PC → META QUEST (js/quest.js e o painel "PC → Meta Quest" da página Conversão), no Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_quest
//
// O avatar de teste é feito aqui mesmo (nada baixado): o esqueleto do boneco VRM 0.x com um corpo de ~19 mil
// triângulos (uma esfera bem dividida, presa nos ossos), três materiais MToon com texturas de cores diferentes, uma
// forma do rosto (piscar) com a cor de um material na expressão, e um osso de cabelo com balanço. Confere: a medida e
// a classificação (Ruim); o painel (a personagem, o nível, otimizar) e a tabela antes → depois; no .vrm otimizado,
// os triângulos no alvo, um material só (o atlas), as cores certas nas coordenadas novas, a forma e a expressão ainda
// ligadas, o esqueleto de pessoa inteiro e o tamanho igual; tirar o balanço e texturas de 512; um VRM 1.0 (o Y Bot)
// abre de novo pelo carregador de VRM; "Salvar como versão da personagem"; e o atalho no resultado de "converter avatar".
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { bonecoVRM0, glb, png, pelaConversao } = require("./companhia_arquivos.js");
const { nomeGuardado } = require("./companhia_menus.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall|TUNNEL/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

/** O avatar pesado: o esqueleto do boneco + uma esfera de 120 × 80 em três faixas (cabelo, pele, roupa). */
function avatarPesado() {
  const b = bonecoVRM0(), tj = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + tj).toString());
  const nOssos = json.extensions.VRM.humanoid.humanBones.length;
  // tira as caixinhas (os nós de malha do boneco ficam no fim) e guarda a posição de cada osso no mundo
  json.nodes = json.nodes.slice(0, nOssos);
  for (const n of json.nodes) if (n.children) { n.children = n.children.filter((c) => c < nOssos); if (!n.children.length) delete n.children; }
  const mundo = [];
  const andar = (i, p) => { const n = json.nodes[i], w = p.map((v, k) => v + (n.translation || [0, 0, 0])[k]); mundo[i] = w; for (const c of n.children || []) andar(c, w); };
  andar(0, [0, 0, 0]);
  const osso = (nome) => json.extensions.VRM.humanoid.humanBones.find((h) => h.bone === nome).node;
  const [hips, spine, chest, head] = ["hips", "spine", "chest", "head"].map(osso);
  // o osso do cabelo (filho da cabeça) com balanço
  const cabelo = json.nodes.length;
  json.nodes.push({ name: "J_Sec_Hair", translation: [0, 0.2, -0.05] });
  (json.nodes[head].children = json.nodes[head].children || []).push(cabelo);
  mundo[cabelo] = mundo[head].map((v, k) => v + [0, 0.2, -0.05][k]);
  const juntas = json.nodes.map((n, i) => i);
  // a esfera: centro em y = 1.1, raio 0.5; faixas pela latitude
  const L = 120, A = 80, R = 0.5, CY = 1.1;
  const faixas = [[0, 20], [20, 40], [40, A]]; // cabelo, pele, roupa
  const pedacos = [], vistas = [], acessores = [];
  let tam = 0;
  const por = (buf, alvo) => { const sobra = (4 - (tam % 4)) % 4; if (sobra) { pedacos.push(Buffer.alloc(sobra)); tam += sobra; } pedacos.push(buf); vistas.push({ buffer: 0, byteOffset: tam, byteLength: buf.length, ...(alvo ? { target: alvo } : {}) }); tam += buf.length; return vistas.length - 1; };
  const acessor = (arr, tipo, comp, extra = {}) => { acessores.push({ bufferView: por(Buffer.from(arr.buffer), extra.alvo), componentType: comp, count: arr.length / { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[tipo], type: tipo, ...(extra.min ? { min: extra.min, max: extra.max } : {}) }); return acessores.length - 1; };
  const primitives = [];
  faixas.forEach(([a0, a1], fi) => {
    const pos = [], nor = [], uv = [], jo = [], we = [], pisca = [], idx = [];
    for (let a = a0; a <= a1; a++) for (let l = 0; l <= L; l++) {
      const th = (a / A) * Math.PI, ph = (l / L) * Math.PI * 2;
      const nx = Math.sin(th) * Math.cos(ph), ny = Math.cos(th), nz = Math.sin(th) * Math.sin(ph);
      const y = CY + ny * R;
      pos.push(nx * R, y, nz * R); nor.push(nx, ny, nz);
      uv.push(l / L, (a - a0) / (a1 - a0));
      const j = y > 1.42 ? head : y > 1.15 ? chest : y > 0.95 ? spine : hips;
      jo.push(j, 0, 0, 0); we.push(1, 0, 0, 0);
      pisca.push(0, fi === 0 && ny > 0.97 ? -0.05 : 0, 0); // a forma mexe só o alto da cabeça
    }
    const linha = L + 1;
    for (let a = 0; a < a1 - a0; a++) for (let l = 0; l < L; l++) {
      const p0 = a * linha + l, p1 = p0 + 1, p2 = p0 + linha, p3 = p2 + 1;
      if (a + a0 !== 0) idx.push(p0, p1, p2);
      if (a + a0 !== A - 1) idx.push(p1, p3, p2);
    }
    const P = new Float32Array(pos), mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
    const D = new Float32Array(pisca), dmn = [0, -0.05, 0], dmx = [0, 0, 0];
    primitives.push({
      attributes: { POSITION: acessor(P, "VEC3", 5126, { min: mn, max: mx, alvo: 34962 }), NORMAL: acessor(new Float32Array(nor), "VEC3", 5126, { alvo: 34962 }), TEXCOORD_0: acessor(new Float32Array(uv), "VEC2", 5126, { alvo: 34962 }),
        JOINTS_0: acessor(new Uint8Array(jo), "VEC4", 5121, { alvo: 34962 }), WEIGHTS_0: acessor(new Float32Array(we), "VEC4", 5126, { alvo: 34962 }) },
      indices: acessor(new Uint16Array(idx), "SCALAR", 5123, { alvo: 34963 }), material: fi,
      targets: [{ POSITION: acessor(D, "VEC3", 5126, { min: dmn, max: dmx }) }],
    });
  });
  // a segunda malha (uma fita na cabeça), com a própria pele (só a cabeça e o cabelo) e a própria forma (Arrepia)
  const fita = (() => {
    const pos = [], uv = [], jo = [], we = [], arr = [], idx = [], N = 24, M = 6;
    for (let a = 0; a <= M; a++) for (let l = 0; l <= N; l++) {
      const ph = (l / N) * Math.PI * 2, y = 1.5 + (a / M) * 0.08;
      pos.push(Math.cos(ph) * 0.52, y, Math.sin(ph) * 0.52); uv.push(l / N, a / M);
      jo.push(a > 3 ? 1 : 0, 0, 0, 0); we.push(1, 0, 0, 0); arr.push(0, a === M ? 0.03 : 0, 0);
    }
    for (let a = 0; a < M; a++) for (let l = 0; l < N; l++) { const p0 = a * (N + 1) + l; idx.push(p0, p0 + 1, p0 + N + 1, p0 + 1, p0 + N + 2, p0 + N + 1); }
    const P = new Float32Array(pos), mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], P[i + k]); mx[k] = Math.max(mx[k], P[i + k]); }
    return { attributes: { POSITION: acessor(P, "VEC3", 5126, { min: mn, max: mx, alvo: 34962 }), TEXCOORD_0: acessor(new Float32Array(uv), "VEC2", 5126, { alvo: 34962 }),
      JOINTS_0: acessor(new Uint8Array(jo), "VEC4", 5121, { alvo: 34962 }), WEIGHTS_0: acessor(new Float32Array(we), "VEC4", 5126, { alvo: 34962 }) },
      indices: acessor(new Uint16Array(idx), "SCALAR", 5123, { alvo: 34963 }), material: 3, targets: [{ POSITION: acessor(new Float32Array(arr), "VEC3", 5126, { min: [0, 0, 0], max: [0, 0.03, 0] }) }] };
  })();
  const ibmFita = acessor(new Float32Array([head, cabelo].flatMap((j) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -mundo[j][0], -mundo[j][1], -mundo[j][2], 1])), "MAT4", 5126);
  const inv = new Float32Array(juntas.length * 16);
  juntas.forEach((j, k) => { const m = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -mundo[j][0], -mundo[j][1], -mundo[j][2], 1]; inv.set(m, k * 16); });
  const ibm = acessor(inv, "MAT4", 5126);
  // as texturas: cabelo vermelho, pele bege, roupa azul (64 × 64)
  const cores = [[220, 30, 40], [240, 200, 170], [40, 70, 220], [30, 200, 60]], nomes = ["Cabelo", "Pele", "Roupa", "Fita"];
  const images = cores.map((c, i) => ({ name: nomes[i], mimeType: "image/png", bufferView: por(png(64, 64, () => c)) }));
  const bin = Buffer.concat(pedacos);
  json.nodes.push({ name: "Corpo", mesh: 0, skin: 0 }, { name: "Fita", mesh: 1, skin: 1, translation: [5, 5, 5] }); // (o nó de uma malha com pele não conta)
  json.scenes[0].nodes.push(json.nodes.length - 2, json.nodes.length - 1);
  Object.assign(json, {
    buffers: [{ byteLength: bin.length }], bufferViews: vistas, accessors: acessores, images,
    samplers: [{ magFilter: 9729, minFilter: 9987 }], textures: images.map((x, i) => ({ source: i, sampler: 0 })),
    materials: nomes.map((n, i) => ({ name: n, pbrMetallicRoughness: { baseColorTexture: { index: i }, baseColorFactor: [1, 1, 1, 1], metallicFactor: 0 }, extensions: { KHR_materials_unlit: {} } })),
    meshes: [{ name: "Corpo", primitives, extras: { targetNames: ["Pisca"] } }, { name: "Fita", primitives: [fita], extras: { targetNames: ["Arrepia"] } }],
    skins: [{ joints: juntas, inverseBindMatrices: ibm, skeleton: hips }, { joints: [head, cabelo], inverseBindMatrices: ibmFita }],
  });
  json.extensionsUsed = ["VRM", "KHR_materials_unlit"];
  const V = json.extensions.VRM;
  V.materialProperties = nomes.map((n, i) => ({ name: n, shader: "VRM/MToon", renderQueue: 2000, floatProperties: { _Cutoff: 0.5, _ShadeToony: 0.9 }, vectorProperties: { _Color: [1, 1, 1, 1], _ShadeColor: [0.8, 0.8, 0.8, 1], _MainTex: [0, 0, 1, 1] }, textureProperties: { _MainTex: i }, keywordMap: {}, tagMap: { RenderType: "Opaque" } }));
  V.blendShapeMaster.blendShapeGroups = [{ name: "Blink", presetName: "blink", binds: [{ mesh: 0, index: 0, weight: 100 }], materialValues: [{ materialName: "Roupa", propertyName: "_Color", targetValue: [1, 0, 0, 1] }] },
    { name: "Joy", presetName: "joy", binds: [{ mesh: 1, index: 0, weight: 100 }], materialValues: [] }];
  V.secondaryAnimation = { boneGroups: [{ comment: "cabelo", stiffiness: 1, gravityPower: 0, gravityDir: { x: 0, y: -1, z: 0 }, dragForce: 0.4, center: -1, hitRadius: 0.02, bones: [cabelo], colliderGroups: [] }], colliderGroups: [] };
  return glb(json, bin);
}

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
  const arquivo = avatarPesado();
  const arqAvatar = path.join(PASTA, "avatar-pesado.vrm");
  fs.writeFileSync(arqAvatar, arquivo);

  try {
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=jogar`, { waitUntil: "commit" });
    await pagina.waitForSelector(".webc-quadrado", { timeout: 60000 });
    await ev(() => C.prepararVRM());
    const b64 = arquivo.toString("base64");

    // ── a medida ──
    const m = await ev(async (b) => C.quest.medir(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))])), b64);
    ok(m.triangulos > 18000 && m.triangulos <= 20000 && m.materiais === 4 && m.balanco === 1 && m.malhas === 2 && m.formas === 1,
      `a medida: ${m.triangulos} triângulos, ${m.materiais} materiais, ${m.malhas} malhas, ${m.balanco} balanço, ${m.formas} forma, ${m.ossos} ossos, ${m.texturasMB} MB`);
    ok(m.classificacao.geral === 3 && m.classificacao.itens.triangulos === 3 && m.classificacao.itens.materiais === 3 && m.classificacao.itens.malhas === 2,
      `a classificação do Quest: ${m.classificacao.geral} (Ruim), triângulos ${m.classificacao.itens.triangulos}, materiais ${m.classificacao.itens.materiais}, malhas ${m.classificacao.itens.malhas}`);

    // ── a personagem e o painel ──
    const id = await ev(async (b) => (await C.importarPacote(new Map([["Pesada.vrm", new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))])]]))).id, b64);
    await ev(() => C.webc.ir("conversao", { semTransicao: true }));
    await pagina.waitForSelector(".conversao-escolha[data-tipo=quest]", { timeout: 30000 });
    ok((await pagina.locator(".conversao-escolha").count()) === 4, "a Conversão tem a escolha PC → Meta Quest");
    await pagina.click(".conversao-escolha[data-tipo=quest]");
    await pagina.waitForFunction((i) => [...document.querySelectorAll("#quest-personagem option")].some((o) => o.value === i), id, { timeout: 20000, polling: 200 });
    await pagina.selectOption("#quest-personagem", id);
    await pagina.waitForSelector(".quest-medidas p", { timeout: 30000 });
    const agora = await pagina.innerText(".quest-medidas");
    ok(/Ruim/.test(agora) && /4 materiais/.test(agora), `ao escolher a personagem, a medida de agora: "${agora}"`);
    ok((await pagina.inputValue("#quest-nivel")) === "10000" && (await pagina.inputValue("#quest-textura")) === "1024" && (await pagina.isChecked("#quest-atlas")) && !(await pagina.isChecked("#quest-balanco")),
      "o padrão: Bom (10.000), texturas de 1024, juntar materiais, com balanço");
    const t0 = Date.now();
    await pagina.click("#quest-otimizar");
    await pagina.waitForSelector(".conversao-resultado:not([hidden]) #quest-usar", { timeout: 180000 });
    const tempo = Date.now() - t0;
    const texto = await pagina.innerText(".conversao-resultado");
    ok(/No Quest: Ruim → (Bom|Excelente)/.test(texto), `a tabela antes → depois: "${texto.split("\n")[0]}" (em ${(tempo / 1000).toFixed(1)} s)`);
    ok(tempo < 60000, `rápido o bastante: ${(tempo / 1000).toFixed(1)} s para ~19 mil triângulos`);
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-quest.png") });

    // ── o .vrm otimizado por dentro ──
    const r = await ev(async () => {
      const blob = await new Promise((ok) => { const orig = LNUX.arquivos.salvar; LNUX.arquivos.salvar = async (b, nome) => { LNUX.arquivos.salvar = orig; ok(Object.assign(b, { nome })); }; document.querySelector("#quest-baixar").click(); });
      const buf = await blob.arrayBuffer(), dv = new DataView(buf), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, dv.getUint32(12, true))));
      const med = await C.quest.medir(blob);
      // abre como VRM de verdade
      const { GLTFLoader, VRMLoaderPlugin } = window.CompanhiaVRM, car = new GLTFLoader();
      car.register((p) => new VRMLoaderPlugin(p));
      const g = await car.parseAsync(buf, "");
      const vrm = g.userData.vrm;
      g.scene.updateMatrixWorld(true);
      const caixa = new THREE.Box3().setFromObject(g.scene);
      // a cor do atlas no lugar de cada faixa: o ponto mais alto (cabelo), o do meio (pele) e o mais baixo (roupa)
      let malha = null, nMalhas = 0;
      g.scene.traverse((o) => { if (o.isMesh) { nMalhas++; if (!malha) malha = o; } });
      const geo = malha.geometry, pos = geo.attributes.position, uv = geo.attributes.uv;
      const mat = [].concat(malha.material)[0], im = mat.map && mat.map.image;
      const cv = document.createElement("canvas"); cv.width = im.width; cv.height = im.height; const x = cv.getContext("2d"); x.drawImage(im, 0, 0);
      const cor = (alvoY, raio = null) => { let melhor = 0, d = Infinity; for (let i = 0; i < pos.count; i++) { const e = Math.abs(pos.getY(i) - alvoY) + (raio === null ? 0 : Math.abs(Math.hypot(pos.getX(i), pos.getZ(i)) - raio) * 4) - (raio === null && Math.hypot(pos.getX(i), pos.getZ(i)) > 0.505 ? -9 : 0); if (e < d) { d = e; melhor = i; } } return [...x.getImageData(Math.floor(uv.getX(melhor) * im.width), Math.floor(uv.getY(melhor) * im.height), 1, 1).data].slice(0, 3); };
      const fitaNo = j.nodes.find((n) => n.name === "Fita");
      vrm.expressionManager.setValue("happy", 1); vrm.expressionManager.update();
      const influencias = []; g.scene.traverse((o) => { if (o.isMesh && o.morphTargetInfluences) influencias.push(o.morphTargetInfluences.map((x) => +x.toFixed(2)).join("/")); });
      return { nome: blob.nome, med, malhas: j.meshes.length, fitaSemMalha: fitaNo && fitaNo.mesh === undefined, joy: j.extensions.VRM.blendShapeMaster.blendShapeGroups[1].binds[0], nomesFormas: j.meshes[0].extras.targetNames, pesos: (j.meshes[0].weights || []).length,
        influencias, joyAbre: !!(vrm.expressionManager && vrm.expressionManager.getExpression("happy")), peles: j.skins.length, juntasPele: j.skins[0].joints.length, fita: cor(1.56, 0.52), materiais: j.materials.length, mp: j.extensions.VRM.materialProperties.length, imagens: j.images.length,
        alvos: j.meshes[0].primitives.map((p) => (p.targets || []).length), grupo: j.extensions.VRM.blendShapeMaster.blendShapeGroups[0], nomesMat: j.materials.map((x) => x.name),
        humanos: Object.keys(vrm.humanoid.humanBones).length, expressao: !!(vrm.expressionManager && vrm.expressionManager.getExpression("blink")), mola: vrm.springBoneManager ? vrm.springBoneManager.joints.size : 0,
        altura: +(caixa.max.y - caixa.min.y).toFixed(3), cabelo: cor(1.58), pele: cor(1.25), roupa: cor(0.65), gerador: j.asset.generator };
    });
    ok(r.malhas === 1 && r.med.malhas === 1 && r.fitaSemMalha && r.peles === 1 && r.juntasPele === 34, `as duas malhas com pele viraram uma (${r.malhas} malha, ${r.peles} pele com ${r.juntasPele} ossos)`);
    ok(r.nomesFormas.join() === "Pisca,Arrepia" && r.pesos === 2 && r.joy.mesh === 0 && r.joy.index === 1 && r.joyAbre, `as formas uma depois da outra (${r.nomesFormas.join(", ")}) e a expressão joy (happy) aponta para a nova (malha ${r.joy.mesh}, forma ${r.joy.index}; pesos ${r.pesos}, abre ${r.joyAbre})`);
    ok(r.influencias.length && r.influencias.every((x) => x === "0/1"), `ligar happy mexe só a forma Arrepia em todas as partes da malha nova: ${r.influencias.join(", ")}`);
    ok(r.fita[1] > 150 && r.fita[0] < 100, `a fita (da outra malha) com a cor dela no atlas: ${r.fita}`);
    ok(r.med.triangulos <= 10500 && r.med.triangulos > 7000, `os triângulos no alvo (Bom): ${m.triangulos} → ${r.med.triangulos}`);
    ok(r.materiais === 1 && r.mp === 1 && r.imagens <= 3 && r.med.classificacao.itens.materiais <= 1, `um material só (o atlas "${r.nomesMat[0]}"), com as propriedades do MToon alinhadas (${r.mp}) e ${r.imagens} imagem(ns)`);
    ok(r.cabelo[0] > 180 && r.cabelo[2] < 90 && r.roupa[2] > 180 && r.roupa[0] < 90 && r.pele[0] > 200 && r.pele[1] > 160,
      `as cores certas nas coordenadas novas do atlas: cabelo ${r.cabelo}, pele ${r.pele}, roupa ${r.roupa}`);
    ok(r.alvos.every((n) => n === 2) && r.grupo.binds[0].mesh === 0 && r.grupo.binds[0].index === 0 && r.expressao, "as formas (Pisca e Arrepia) continuam em cada parte e a expressão blink abre");
    ok(r.grupo.materialValues.length === 0 || r.grupo.materialValues.every((v) => r.nomesMat.includes(v.materialName)), "a cor de material da expressão só aponta para materiais que existem");
    ok(r.humanos >= 30 && r.mola > 0, `o esqueleto de pessoa inteiro (${r.humanos} ossos) e o balanço continuam (${r.mola} junta)`);
    ok(Math.abs(r.altura - 1.0) < 0.03, `o mesmo tamanho (altura do corpo ${r.altura} m)`);
    ok(/\(Quest\)\.vrm$/.test(r.nome) && /Meta Quest/.test(r.gerador), `baixar: "${r.nome}"`);

    // ── tirar o balanço, Excelente e texturas de 512 ──
    const s = await ev(async (b) => {
      const res = await C.quest.otimizar(new Blob([Uint8Array.from(atob(b), (c) => c.charCodeAt(0))]), { triangulos: 7500, textura: 512, atlas: true, semBalanco: true });
      const j = C.quest._abrirGLB(await res.vrm.arrayBuffer()).json;
      return { d: res.depois, grupos: j.extensions.VRM.secondaryAnimation.boneGroups.length };
    }, b64);
    ok(s.grupos === 0 && s.d.balanco === 0 && s.d.classificacao.itens.balanco === 0, "tirar o balanço: sem spring bones");
    ok(s.d.triangulos <= 7900 && s.d.maiorTextura <= 512, `Excelente: ${s.d.triangulos} triângulos, a maior textura com ${s.d.maiorTextura} px, ${s.d.texturasMB} MB`);

    // ── um VRM 1.0 (o Y Bot) ──
    const y = await ev(async () => {
      const blob = await C.bonecoYBot();
      const res = await C.quest.otimizar(blob, { triangulos: 7500, textura: 512, atlas: true });
      const { GLTFLoader, VRMLoaderPlugin } = window.CompanhiaVRM, car = new GLTFLoader();
      car.register((p) => new VRMLoaderPlugin(p));
      const g = await car.parseAsync(await res.vrm.arrayBuffer(), "");
      const v = g.userData.vrm;
      return { antes: res.antes.triangulos, depois: res.depois.triangulos, matAntes: res.antes.materiais, matDepois: res.depois.materiais, meta: v.meta && v.meta.metaVersion, humanos: Object.keys(v.humanoid.humanBones).length, avisos: res.avisos };
    });
    ok(y.meta === "1" && y.humanos > 15 && y.depois <= Math.max(7900, y.antes), `VRM 1.0 (Y Bot): abre de novo como VRM ${y.meta}, ${y.humanos} ossos; ${y.antes} → ${y.depois} triângulos, ${y.matAntes} → ${y.matDepois} materiais`);

    // ── salvar como versão da personagem ──
    await pagina.click("#quest-versao");
    await pagina.waitForTimeout(800);
    const versoes = await ev(async (i) => { const p = await C.lerPersonagem(i); return p.roupas.map((x) => x.nome); }, id);
    ok(versoes.some((n) => /\+ Meta Quest$/.test(n)), `a versão "Meta Quest" na personagem: ${versoes.join(", ")}`);

    // ── o atalho no resultado de "converter avatar" ──
    await pagina.click(".conversao-painel .conversao-fechar");
    await pagina.click(".conversao-escolha[data-tipo=avatar]");
    await pelaConversao(pagina, { arquivo: arqAvatar, usar: false, fechar: false });
    ok(await pagina.isVisible("#conversao-quest"), "o resultado de \"converter avatar\" tem \"Otimizar para Meta Quest\"");
    await pagina.click("#conversao-quest");
    await pagina.waitForSelector(".conversao-painel[data-tipo=quest] .quest-medidas p", { timeout: 30000 });
    ok(/avatar-pesado/.test(await pagina.innerText("#quest-escolher + .conversao-arquivo-nome")) && !(await pagina.isDisabled("#quest-otimizar")), "e abre o painel do Quest já com o avatar convertido");
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log(e);
  }
  const reais = consola.filter((c) => !/WebGL|THREE\.WebGLRenderer|GL_INVALID/.test(c));
  ok(!reais.length, "sem erros no console" + (reais.length ? ": " + reais.slice(0, 3).join(" | ") : ""));
  await navegador.close();
  try { fs.unlinkSync(arqAvatar); } catch (e) { /* já foi */ }
  console.log(`\n${passos} ok, ${erros.length} falha(s)`);
  process.exit(erros.length ? 1 : 0);
})();
