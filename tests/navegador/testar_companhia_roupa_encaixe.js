// Teste das ROUPAS NO CORPO: as peças de outros arquivos do pacote vestidas no avatar convertido, e o "Tamanho e
// lugar" de cada peça no Editor de personagem. No Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_roupa_encaixe
//
// Não baixa nada. O avatar é o de tests/navegador/companhia_arquivos.js (avatarDoUnity: um .fbx em centímetros, a
// armadura com escala 100, de costas). As roupas são montadas aqui, num .glb com o mesmo esqueleto (os mesmos nomes),
// mas em metros e de frente: a "Camisa" (um pouco maior que o peito) e o "Short" (5 mm menor que o quadril: entra no
// corpo). Antes, presas com as matrizes do arquivo delas, elas ficavam do tamanho errado ou dentro do corpo.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { avatarDoUnity, avatarFBX, pelaConversao } = require("./companhia_arquivos.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall|não tem esqueleto/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

(async () => {
  const { pacote } = avatarDoUnity();
  const { esqueleto: ossos } = avatarFBX();
  const navegador = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 860 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);

  try {
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=conversa`);
    await pagina.waitForFunction(() => window.Companhia && window.Companhia.live2d !== undefined && document.querySelector("#nucleo-aviso:not([hidden])"), null, { timeout: 30000 });

    // ── o conversor: o pacote + o .glb das roupas (montado na página, com o three) ──
    const r = await ev(async ([b64, ossos]) => {
      await C.prepararVRM();
      const T = window.THREE, V = window.CompanhiaVRM;
      const arqs = await C.lerUnityPackage(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
      // as roupas: o mesmo esqueleto, em metros e olhando para +Z (o avatar vem de costas, em centímetros)
      const cena = new T.Scene(), raiz = new T.Group();
      raiz.name = "Armature";
      cena.add(raiz);
      const lugar = Object.fromEntries(ossos.map(([n, , p]) => [n, p])), porNome = {};
      for (const [n, pai, p] of ossos) {
        const b = new T.Bone();
        b.name = n;
        const pp = pai ? lugar[pai] : [0, 0, 0];
        b.position.set(p[0] - pp[0], p[1] - pp[1], p[2] - pp[2]);
        (pai ? porNome[pai] : raiz).add(b);
        porNome[n] = b;
      }
      cena.updateMatrixWorld(true);
      const lista = Object.values(porNome);
      const peca = (nome, osso, centro, tam, cor) => {
        const g = new T.BoxGeometry(tam[0], tam[1], tam[2], 3, 3, 3).translate(...centro);
        const n = g.attributes.position.count, j = lista.indexOf(porNome[osso]);
        g.setAttribute("skinIndex", new T.Uint16BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : j)), 4));
        g.setAttribute("skinWeight", new T.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
        const m = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ name: nome, color: cor }));
        m.name = nome;
        cena.add(m);
        m.bind(new T.Skeleton(lista), new T.Matrix4());
      };
      peca("Camisa", "Chest", [0, 1.26, 0], [0.38, 0.26, 0.23], 0x3070ff); // (o peito: 0,36 × 0,24 × 0,21)
      peca("Short", "Hips", [0, 0.94, 0], [0.29, 0.19, 0.18], 0xff7030);   // (o quadril: 0,30 × 0,20 × 0,19)
      const glb = await new V.GLTFExporter().parseAsync(cena, { binary: true });
      arqs.set("Assets/Avatar/Roupas/Roupa.glb", new Blob([glb]));
      const principal = C.avatar.candidatos(arqs).find((n) => /Avatar\.fbx$/.test(n));
      const conv = await C.avatar.paraVRM(arqs, principal, { nome: "Roupa", juntos: ["Assets/Avatar/Roupas/Roupa.glb"] });
      // as caixas de cada malha no .vrm (os pontos das malhas com pele, no espaço da personagem)
      const { json } = C.ktx2.abrirGLB(await conv.vrm.arrayBuffer());
      const caixas = {};
      for (const no of json.nodes) {
        if (no.mesh === undefined) continue;
        const m = json.meshes[no.mesh], min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
        for (const pr of m.primitives) { const a = json.accessors[pr.attributes.POSITION]; for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], a.min[k]); max[k] = Math.max(max[k], a.max[k]); } }
        caixas[no.name] = { min, max };
      }
      return { caixas, avisos: conv.avisos };
    }, [pacote.toString("base64"), ossos]);
    // (os pontos das malhas com pele ficam na unidade do arquivo; quem leva a metros são os ossos: aqui, centímetros)
    const u = r.caixas.Body && r.caixas.Body.max[1] - r.caixas.Body.min[1] > 10 ? 100 : 1;
    const cx = (n) => r.caixas[n], larg = (b, k) => (b.max[k] - b.min[k]) / u, meio = (b, k) => (b.max[k] + b.min[k]) / 2 / u;
    const camisa = cx("Camisa"), short = cx("Short"), corpo = cx("Body");
    console.log("    caixas:", JSON.stringify({ camisa, short, corpo: corpo && { min: corpo.min.map((x) => +x.toFixed(3)), max: corpo.max.map((x) => +x.toFixed(3)) } }));
    console.log("    avisos:", r.avisos.join(" | "));
    ok(camisa && Math.abs(larg(camisa, 0) - 0.38) < 0.015 && Math.abs(larg(camisa, 1) - 0.26) < 0.015 && Math.abs(larg(camisa, 2) - 0.23) < 0.015,
      `a camisa (em metros, num .glb) fica do tamanho certo no avatar em centímetros: ${camisa && [0, 1, 2].map((k) => larg(camisa, k).toFixed(3)).join(" × ")}`);
    ok(camisa && Math.abs(meio(camisa, 1) - 1.26) < 0.03 && Math.abs(meio(camisa, 0)) < 0.01 && Math.abs(meio(camisa, 2)) < 0.01,
      `e no lugar do peito (o meio em ${camisa && [0, 1, 2].map((k) => meio(camisa, k).toFixed(3)).join(", ")}; o peito em 0, 1,26, 0)`);
    ok(short && larg(short, 0) >= 0.3 + 0.004 && larg(short, 2) >= 0.19 + 0.004 && larg(short, 0) < 0.33,
      `o short, 5 mm menor que o quadril, sai de dentro do corpo (${short && [0, 1, 2].map((k) => larg(short, k).toFixed(3)).join(" × ")}; o quadril: 0,300 × 0,200 × 0,190)`);
    ok(r.avisos.some((a) => /Roupa\.glb: veio em outro tamanho/.test(a)) && r.avisos.some((a) => /pontos que entravam no corpo/.test(a)), "o resumo conta o que foi ajustado (o tamanho e os pontos que saíram do corpo)");

    // ── o Editor de personagem: Tamanho e lugar ──
    {
      // pelo caminho de quem usa: a página Conversão com o pacote (o mesmo avatar, sem as roupas de fora)
      const arq = path.join(PASTA, "roupa-encaixe.unitypackage");
      fs.writeFileSync(arq, pacote);
      await pagina.goto("about:blank");
      await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}`);
      await pagina.waitForSelector(".tela-inicio #inicio-sem-conta", { timeout: 30000 });
      await pagina.click("#inicio-sem-conta");
      await pagina.fill("#inicio-nome", "Duda");
      await pagina.click("#inicio-jogar");
      await pagina.waitForSelector('.webc-quadrado[data-quadrado="conversao"]', { timeout: 30000 });
      await pagina.click('.webc-quadrado[data-quadrado="conversao"]');
      await pagina.waitForSelector(".conversao-escolha[data-tipo=avatar]", { timeout: 30000 });
      await pagina.click(".conversao-escolha[data-tipo=avatar]");
      await pelaConversao(pagina, { arquivo: arq });
      await pagina.waitForFunction(() => C.listarPersonagens().then((l) => l.length > 0), null, { timeout: 60000 });
      await ev(() => C.webc.ir("inicio", { semTransicao: true }));
    }
    await pagina.waitForSelector('.webc-quadrado[data-quadrado="editor"]', { timeout: 15000 });
    await pagina.click('.webc-quadrado[data-quadrado="editor"]');
    await pagina.waitForSelector(".editor-categoria", { timeout: 60000 });
    await pagina.click('.editor-categoria[data-categoria="corpo"]');
    await pagina.waitForSelector('.editor-ajustes input[data-ajuste-peca="Body"][data-ajuste="folga"]', { state: "attached" });
    const editor = (f, a) => ev(`(() => { const e = document.querySelector(".editor-personagem").editor; return (${f})(e, ${JSON.stringify(a)}); })()`);
    const medir = () => editor((e) => {
      const pc = e.pecas().find((p) => p.nome === "Body"), b = new THREE.Box3();
      // (no espaço da personagem, em metros: os pontos do arquivo estão em centímetros e de costas)
      for (const m of pc.malhas) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(C.paraCenaDe(m) || m.matrixWorld)); }
      return { min: b.min.toArray(), max: b.max.toArray() };
    });
    const antes = await medir();
    await pagina.click('.editor-ajustes:has(input[data-ajuste-peca="Body"]) summary');
    const mexer = async (chave, valor) => {
      await pagina.$eval(`.editor-ajustes input[data-ajuste-peca="Body"][data-ajuste="${chave}"]`, (i, v) => { i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); }, valor);
    };
    await mexer("folga", 10);
    const folga = await medir();
    ok(Math.abs((folga.max[0] - folga.min[0]) - (antes.max[0] - antes.min[0]) - 0.02) < 0.002, `Folga +10 mm: a peça cresce 1 cm para cada lado na prévia (${(antes.max[0] - antes.min[0]).toFixed(3)} → ${(folga.max[0] - folga.min[0]).toFixed(3)} m)`);
    await mexer("folga", 0);
    await mexer("escala", 110);
    await mexer("y", 5);
    const depois = await medir();
    const alt = (b) => b.max[1] - b.min[1];
    ok(Math.abs(alt(depois) / alt(antes) - 1.1) < 0.01 && Math.abs((depois.max[1] + depois.min[1]) / 2 - (antes.max[1] + antes.min[1]) / 2 - 0.05) < 0.003,
      `Tamanho 110% e Altura +5 cm: ${alt(antes).toFixed(3)} → ${alt(depois).toFixed(3)} m, o meio sobe ${(((depois.max[1] + depois.min[1]) - (antes.max[1] + antes.min[1])) / 2).toFixed(3)} m`);
    const valor = await pagina.$eval('.editor-ajustes input[data-ajuste-peca="Body"][data-ajuste="escala"]', (i) => i.parentElement.querySelector("output").textContent);
    ok(valor === "110%", `o valor aparece ao lado do controle (${valor})`);
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-roupa-ajuste.png") });
    await pagina.click('.conversao-painel button.primario:text-is("Salvar")');
    await pagina.waitForFunction(async () => { const l = await C.listarPersonagens(), p = await C.lerPersonagem(l[l.length - 1].id), r = p.roupas.find((x) => x.id === p.roupaAtual) || p.roupas[0]; return r.ajustesPecas && r.ajustesPecas.Body; }, null, { timeout: 15000 });
    const guardado = await ev(async () => { const l = await C.listarPersonagens(), p = await C.lerPersonagem(l[l.length - 1].id), r = p.roupas.find((x) => x.id === p.roupaAtual) || p.roupas[0]; return r.ajustesPecas.Body; });
    ok(Math.abs(guardado.escala - 1.1) < 1e-6 && Math.abs(guardado.y - 0.05) < 1e-6 && guardado.folga === 0, `Salvar guarda o ajuste da peça na personagem: ${JSON.stringify(guardado)}`);
    // voltar ao original (o painel foi redesenhado ao salvar: o resumo diz que a peça está ajustada)
    ok(/ajustada/.test(await pagina.innerText('.editor-ajustes:has(input[data-ajuste-peca="Body"]) summary')), "o resumo da peça diz que ela está ajustada");
    await pagina.click('.editor-ajustes:has(input[data-ajuste-peca="Body"]) summary');
    await pagina.click('.editor-ajustes:has(input[data-ajuste-peca="Body"]) button:text-is("Voltar ao original")');
    const volta = await medir();
    ok(volta.min.every((v, k) => Math.abs(v - antes.min[k]) < 1e-5) && volta.max.every((v, k) => Math.abs(v - antes.max[k]) < 1e-5), "\"Voltar ao original\" põe a peça como veio no arquivo");
    // a função direto: o ajuste limpo (nos limites) e uma peça por material (VRoid)
    const limpo = await ev(() => [C.limparAjustePeca({ escala: 9, folga: "x", y: -1 }), C.limparAjustePeca({ escala: 1, x: 0 })]);
    ok(limpo[0] && limpo[0].escala === 1.4 && limpo[0].folga === 0 && limpo[0].y === -0.2 && limpo[1] === null, `os ajustes ficam nos limites e um ajuste que não muda nada some: ${JSON.stringify(limpo)}`);
    const porMaterial = await ev(() => {
      const T = THREE, cena = new T.Group(), g = new T.BufferGeometry();
      // uma malha com dois materiais e os pontos divididos (como no VRoid): só os da roupa mudam
      g.setAttribute("position", new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1], 3));
      g.setAttribute("normal", new T.Float32BufferAttribute(new Array(18).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
      g.setIndex([0, 1, 2, 3, 4, 5]);
      g.addGroup(0, 3, 0); g.addGroup(3, 3, 1);
      const pele = new T.MeshBasicMaterial({ name: "Skin" }), roupa = new T.MeshBasicMaterial({ name: "Tops_01_CLOTH" });
      cena.add(new T.Mesh(g, [pele, roupa]));
      cena.updateMatrixWorld(true);
      const pc = { nome: "Tops_01_CLOTH", materiais: [roupa] };
      C.ajustarPecaEm(pc, { x: 0.1 }, cena);
      const p = cena.children[0].geometry.attributes.position;
      return { pele: [p.getX(0), p.getX(1)], roupa: [p.getX(3), p.getX(4)] };
    });
    ok(porMaterial.pele[0] === 0 && porMaterial.pele[1] === 1 && Math.abs(porMaterial.roupa[0] - 0.1) < 1e-6 && Math.abs(porMaterial.roupa[1] - 1.1) < 1e-6,
      `numa malha de vários materiais (VRoid), só os pontos da peça se mexem: ${JSON.stringify(porMaterial)}`);

    ok(consola.length === 0, "sem erros no console" + (consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log("  ✖ " + (e && e.stack || e));
    try { await pagina.screenshot({ path: path.join(FOTOS, "companhia-roupa-encaixe-erro.png") }); } catch (x) { /* nada */ }
  } finally {
    await navegador.close();
  }
  console.log(`\nCompanhia (roupas no corpo): ${passos} ok, ${erros.length} com problema.`);
  process.exit(erros.length ? 1 : 0);
})();
