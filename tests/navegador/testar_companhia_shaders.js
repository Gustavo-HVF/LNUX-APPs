// Teste dos SHADERS: a biblioteca abre pacotes dentro de pacotes (o .unitypackage num ZIP ou num .rar), o .rar sem
// compressão (RAR5 e RAR4), os shaders de efeito (cristal, fantasma, látex, olhos) reconhecidos, o decodificador
// que entende o shader pelo próprio material (um lilToon que não veio no pacote: a sombra, o degrau e o matcap; um
// cristal: transmissão e arco-íris) e os efeitos aplicados no Editor de personagem. No Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_shaders
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { rarArmazenado, unityPackage, zip, avatarDoUnity, pelaConversao } = require("./companhia_arquivos.js");
const { nomeGuardado } = require("./companhia_menus.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall|TUNNEL|não tem esqueleto/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };
const shader = (nome, props) => `Shader "${nome}"\n{\n\tProperties\n\t{\n${props.map((p) => `\t\t${p}("${p}", Float) = 0`).join("\n")}\n\t}\n\tSubShader\n\t{\n\t\tTags{ "Queue" = "Transparent" }\n\t}\n}\n`;

(async () => {
  // ── os pacotes de shader, como vêm das lojas ──
  const cristal = unityPackage([{ caminho: "Assets/Crystal/Crystal Shader.shader", dados: shader("Shader Forge/Crystal Shader", ["_BaseColortex", "_ChromaticAberration", "_Distortion", "_Metallic", "_Gloss"]), guid: "c".repeat(32) }]);
  const fantasma = unityPackage([{ caminho: "Assets/Ghost/Ghost Shader.shader", dados: shader(".Loli_Explorer.exe/Ghost Shader/2999", ["_Texture", "_Opacity", "_FadeDistance", "_RimColor", "_Color"]), guid: "f".repeat(32) }]);
  const latex = unityPackage([{ caminho: "Assets/Rollthered/InstantLatex.shader", dados: shader("Rollthered /InstantLatex", ["_SeeThrough", "_MainTex", "_Color", "_Vector2"]), guid: "1".repeat(32) }]);
  const arqZip = path.join(PASTA, "shader-cristal.zip"), arqRar5 = path.join(PASTA, "shader-fantasma.rar"), arqRar4 = path.join(PASTA, "shader-latex.rar"), arqRarComp = path.join(PASTA, "comprimido.rar");
  fs.writeFileSync(arqZip, zip([["CrystalShader/Crystal Shader.unitypackage", cristal], ["CrystalShader/LEIA-ME.txt", Buffer.from("teste")]]));
  fs.writeFileSync(arqRar5, rarArmazenado([["Ghost Shader.unitypackage", fantasma]], { versao: 5 }));
  fs.writeFileSync(arqRar4, rarArmazenado([["Latex/InstantLatex.unitypackage", latex]], { versao: 4 }));
  fs.writeFileSync(arqRarComp, rarArmazenado([["x.unitypackage", latex]], { versao: 5, comprimido: true }));
  // o avatar: o corpo com os valores de um lilToon (o shader não vem no pacote) e o cabelo com os de um cristal
  const arqAvatar = path.join(PASTA, "avatar-shaders.unitypackage");
  fs.writeFileSync(arqAvatar, avatarDoUnity({ materiais: {
    Corpo: { num: { _lilToonVersion: 34, _UseShadow: 1, _ShadowBorder: 0.3, _ShadowBlur: 0.1, _ShadowStrength: 1, _UseMatCap: 1 }, cor: { _ShadowColor: [0.5, 0.4, 0.6, 1], _MatCapColor: [1, 0.9, 0.8, 1] }, tex: { _MatCapTex: 6 } },
    Cabelo: { num: { _ChromaticAberration: 0.3, _Distortion: 4, _Gloss: 0.95, _Metallic: 0.2 } } } }).pacote);

  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  await nomeGuardado(contexto, "Duda");
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);
  const b64 = (f) => fs.readFileSync(f).toString("base64");

  try {
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=jogar`, { waitUntil: "commit" });
    await pagina.waitForSelector(".webc-quadrado", { timeout: 90000 });

    // ── o .rar ──
    const rar = await ev(async ([r5, r4, rc]) => {
      const blob = (s) => new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]);
      const a = await C.pacoteDoZip(blob(r5)), b = await C.pacoteDoZip(blob(r4));
      let erro = ""; try { await C.lerRar(blob(rc)); } catch (e) { erro = e.message; }
      return { r5: [...a.keys()], tam5: a.get("Ghost Shader.unitypackage").size, r4: [...b.keys()], erro };
    }, [b64(arqRar5), b64(arqRar4), b64(arqRarComp)]);
    ok(rar.r5.join() === "Ghost Shader.unitypackage" && rar.tam5 > 100 && rar.r4.join() === "Latex/InstantLatex.unitypackage", `o .rar sem compressão abre (RAR5 e RAR4): ${rar.r5.join()} / ${rar.r4.join()}`);
    ok(/comprimido/.test(rar.erro) && /ZIP ou \.7z/.test(rar.erro), `um .rar comprimido avisa o que fazer: "${rar.erro}"`);

    // ── a biblioteca: o .unitypackage dentro do ZIP e do .rar ──
    const lib = await ev(async (lista) => {
      const blob = (s) => new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]);
      const mapa = await C.shaders.abrirArquivos(lista.map(([nome, s]) => ({ nome, blob: blob(s) })));
      const r = await C.shaders.carregar(mapa);
      return { novos: r.novos, lista: r.lista.map((s) => [C.shaders.nomeCurto(s.nome), s.familia, s.efeito, s.guid]) };
    }, [["shader-cristal.zip", b64(arqZip)], ["shader-fantasma.rar", b64(arqRar5)], ["shader-latex.rar", b64(arqRar4)]]);
    const efeito = (n) => (lib.lista.find((x) => x[0] === n) || [])[2];
    ok(lib.novos === 3 && efeito("Crystal Shader") === "cristal" && efeito("2999") === "fantasma" && efeito("InstantLatex") === "latex",
      `a biblioteca abre o .unitypackage dentro do ZIP e do .rar e reconhece os efeitos: ${lib.lista.map((x) => x[0] + " → " + x[2]).join(", ")}`);
    ok(lib.lista.every((x) => x[3] && x[3].length === 32), "e guarda o guid de cada um (para os materiais que apontam para ele)");

    // ── o decodificador: o shader pelo próprio material ──
    const pelo = await ev(() => {
      const lil = C.shaders.perfilDoMaterial({ numeros: { _lilToonVersion: 34, _UseShadow: 1, _ShadowBorder: 0.5 }, cores: { _ShadowColor: [0.7, 0.6, 0.8, 1] }, texturas: {} });
      const uts = C.shaders.perfilDoMaterial({ numeros: { _BaseColor_Step: 0.5 }, cores: { _1st_ShadeColor: [0.8, 0.7, 0.7, 1] }, texturas: {} });
      const std = C.shaders.perfilDoMaterial({ numeros: { _Metallic: 0.5, _Glossiness: 0.7 }, cores: {}, texturas: {} });
      const nada = C.shaders.perfilDoMaterial({ numeros: { _Cull: 2 }, cores: { _Color: [1, 1, 1, 1] }, texturas: {} });
      return [lil && lil.nome + "/" + lil.familia, uts && uts.nome + "/" + uts.familia, std && std.familia, nada];
    });
    ok(pelo[0] === "lilToon/toon" && /UTS/.test(pelo[1]) && pelo[2] === "pbr" && pelo[3] === null, `sem o shader, o material diz qual é: ${pelo.slice(0, 3).join(", ")} (e um material sem pistas fica como está)`);

    // a conversão do avatar: o corpo (lilToon sem o shader) e o cabelo (valores de cristal)
    await ev(() => C.webc.ir("conversao", { semTransicao: true }));
    await pagina.waitForSelector(".conversao-escolha[data-tipo=avatar]", { timeout: 30000 });
    await pagina.click(".conversao-escolha[data-tipo=avatar]");
    await pelaConversao(pagina, { arquivo: arqAvatar, usar: false, fechar: false });
    const conv = await ev(async () => {
      const blob = await new Promise((ok) => { const orig = LNUX.arquivos.salvar; LNUX.arquivos.salvar = async (b) => { LNUX.arquivos.salvar = orig; ok(b); }; document.querySelector("#conversao-baixar").click(); });
      const buf = await blob.arrayBuffer(), dv = new DataView(buf), j = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, dv.getUint32(12, true))));
      const mat = (n) => j.materials.find((m) => m.name === n) || {};
      const corpo = mat("Corpo"), cabelo = mat("Cabelo"), mt = (corpo.extensions || {}).VRMC_materials_mtoon || {};
      return { toony: mt.shadingToonyFactor, shift: mt.shadingShiftFactor, matcap: !!mt.matcapTexture, matcapCor: mt.matcapFactor, oclusao: !!corpo.occlusionTexture, sombra: mt.shadeColorFactor,
        cabelo: Object.keys(cabelo.extensions || {}), usadas: j.extensionsUsed, nomes: j.materials.map((m) => m.name + ":" + Object.keys(m.extensions || {}).join("+")) };
    });
    ok(Math.abs(conv.toony - 0.9) < 0.01 && conv.shift > 0.2 && conv.sombra && conv.sombra[0] < 0.6, `o corpo (lilToon que não veio no pacote) sai em desenho com a sombra dele: a cor, o degrau duro (${conv.toony}) e onde começa (${conv.shift})`);
    ok(conv.matcap && !conv.oclusao && JSON.stringify(conv.matcapCor) === "[1,0.9,0.8]", "e com o matcap do lilToon (o brilho de esfera), no matcap do MToon");
    ok(conv.cabelo.includes("KHR_materials_transmission") && conv.cabelo.includes("KHR_materials_iridescence") && !conv.cabelo.includes("VRMC_materials_mtoon") && conv.usadas.includes("KHR_materials_transmission"),
      `o cabelo com os valores de um cristal sai transparente, com refração e arco-íris (${conv.cabelo.join(", ")})`);
    await pagina.click("#conversao-usar");
    for (let i = 0; i < 120 && !(await ev(async () => (await C.listarPersonagens()).length)); i++) await pagina.waitForTimeout(500); // (a personagem convertida é guardada)

    // ── o Editor de personagem: aplicar os efeitos ──
    await ev(() => C.webc.ir("editor", { semTransicao: true }));
    await pagina.waitForSelector('.editor-categoria[data-categoria="corpo"]', { timeout: 90000 });
    await pagina.click('.editor-categoria[data-categoria="corpo"]');
    await pagina.waitForSelector(".editor-peca .editor-shader", { state: "attached", timeout: 15000 });
    const opcoes = await ev(() => [...document.querySelector(".editor-shader").options].map((o) => o.value + "|" + o.textContent));
    ok(opcoes.some((o) => o.startsWith("cristal|")) && opcoes.some((o) => /Da biblioteca: Crystal Shader \(Cristal/.test(o)) && opcoes.some((o) => /Da biblioteca: InstantLatex \(Látex/.test(o)),
      `cada material da peça tem o Shader: os efeitos e os da biblioteca (${opcoes.length} opções)`);
    await ev(() => document.querySelectorAll(".editor-texturas").forEach((d) => { d.open = true; })); // ("Textura e shader" começa fechado)
    const alvo = await ev(() => document.querySelector(".editor-shader").dataset.alvo);
    // o material na prévia: o do alvo escolhido (o efeito guarda o de antes em userData.webcDe)
    const material = () => ev((alvo) => {
      const e = document.querySelector(".editor-personagem").editor;
      let r = null;
      e.cena().traverse((o) => {
        if (!o.isMesh || r || o.userData.webcContorno) return;
        for (const m of [].concat(o.material)) {
          const de = (m.userData && m.userData.webcDe) || m;
          if (C.nomePeca(de.name) !== alvo) continue;
          r = { tipo: m.type, transmissao: m.transmission || 0, efeito: m.userData.webcEfeito || "", contorno: o.children.some((c) => c.userData.webcContorno), opacidade: m.opacity };
          break;
        }
      });
      return r;
    }, alvo);

    await pagina.selectOption(`.editor-shader[data-alvo="${alvo}"]`, "cristal");
    const cr = await material();
    ok(cr.tipo === "MeshPhysicalMaterial" && cr.transmissao > 0.8 && cr.efeito === "cristal", `escolher "Cristal" troca o material na prévia na hora (transmissão ${cr.transmissao})`);
    await pagina.selectOption(`.editor-shader[data-alvo="${alvo}"]`, "contorno");
    const ct = await material();
    ok(ct.tipo === "MeshToonMaterial" && ct.contorno, "\"Desenho com contorno\": sombra em degraus e a linha em volta");
    await pagina.selectOption(`.editor-shader[data-alvo="${alvo}"]`, "fantasma");
    const fa = await material();
    ok(fa.efeito === "fantasma" && fa.opacidade < 0.5 && !fa.contorno, `"Fantasma": transparente (a linha do contorno sai) (opacidade ${fa.opacidade})`);
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-shaders.png") });
    await pagina.selectOption(`.editor-shader[data-alvo="${alvo}"]`, "");
    const volta = await material();
    ok(!volta.efeito, `"O do arquivo" volta o material de antes (${volta.tipo})`);
    // um da biblioteca, salvar e guardar na personagem
    const latexLib = (opcoes.find((o) => /InstantLatex/.test(o)) || "").split("|")[0];
    await pagina.selectOption(`.editor-shader[data-alvo="${alvo}"]`, latexLib);
    ok((await material()).efeito === "latex", "um shader da biblioteca (o InstantLatex) aplica o efeito dele (látex)");
    await pagina.click('.conversao-painel button.primario:text-is("Salvar")');
    let guardou = false;
    for (let i = 0; i < 40 && !guardou; i++) { guardou = await ev(async (a) => { const l = await C.listarPersonagens(); const p = await C.lerPersonagem(l[l.length - 1].id); const r = p.roupas.find((x) => x.id === p.roupaAtual) || p.roupas[0]; return !!(r.shaders && r.shaders[a] === "latex"); }, alvo); if (!guardou) await pagina.waitForTimeout(400); }
    ok(guardou, "Salvar guarda o shader escolhido na personagem (roupa.shaders), para o palco e para a sala");
    // o mesmo em todas as peças da parte
    await pagina.selectOption("#editor-shader-todas", "desenho");
    const todas = await ev(() => document.querySelector(".editor-personagem").editor.shaders());
    ok(Object.values(todas).length >= 1 && Object.values(todas).every((v) => v === "desenho"), `"Shader em todas as peças" aplica o mesmo efeito em toda a parte (${JSON.stringify(todas)})`);
    ok(consola.length === 0, "sem erros no console" + (consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log("  ✖ " + (e && e.stack || e));
    try { await pagina.screenshot({ path: path.join(FOTOS, "companhia-shaders-erro.png") }); } catch (x) { /* nada */ }
  } finally {
    await navegador.close();
  }
  console.log(`\nCompanhia (shaders): ${passos} ok, ${erros.length} com problema.`);
  process.exit(erros.length ? 1 : 0);
})();
