// Teste do EDITOR DE PERSONAGEM (o mesmo jeito da página Conversão): um avatar do Unity com duas peças (o corpo e o
// cabelo), com o cabelo desligado pelo autor no prefab. Ele começa escondido; as partes aparecem como botões; ligar,
// salvar e restaurar o padrão; o menu tem a opção. No Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_editor
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { avatarDoUnity, pelaConversao } = require("./companhia_arquivos.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall|não tem esqueleto/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

(async () => {
  const arqAvatar = path.join(PASTA, "editor-avatar.unitypackage");
  fs.writeFileSync(arqAvatar, avatarDoUnity({ desligar: ["Hair"] }).pacote);
  const navegador = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 860 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);
  const editor = (f) => ev(`(() => { const e = document.querySelector(".editor-personagem").editor; return (${f})(e); })()`);

  try {
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}`);
    await pagina.waitForSelector(".tela-inicio #inicio-sem-conta", { timeout: 30000 });
    await pagina.click("#inicio-sem-conta");
    await pagina.fill("#inicio-nome", "Duda");
    await pagina.click("#inicio-jogar");
    // o avatar entra pela Conversão
    await pagina.waitForSelector('.webc-quadrado[data-quadrado="conversao"]', { timeout: 30000 });
    await pagina.click('.webc-quadrado[data-quadrado="conversao"]');
    await pagina.waitForSelector(".conversao-escolha[data-tipo=avatar]", { timeout: 30000 });
    await pagina.click(".conversao-escolha[data-tipo=avatar]");
    await pelaConversao(pagina, { arquivo: arqAvatar });
    await pagina.waitForFunction(() => C.listarPersonagens().then((l) => l.length > 0), null, { timeout: 60000 });

    // ── o Editor, pelo início do site ──
    await ev(() => C.webc.ir("inicio", { semTransicao: true }));
    await pagina.waitForSelector('.webc-quadrado[data-quadrado="editor"]', { timeout: 15000 });
    await pagina.click('.webc-quadrado[data-quadrado="editor"]');
    await pagina.waitForSelector(".editor-categoria", { timeout: 60000 });
    const inicio = await ev(() => ({ titulo: document.querySelector(".editor-personagem .webc-painel-titulo").textContent, canvas: !!document.querySelector(".editor-personagem .conversao-previa canvas"),
      categorias: [...document.querySelectorAll(".editor-categoria")].map((b) => b.dataset.categoria + ":" + b.querySelector(".editor-contagem").textContent),
      personagem: document.querySelector("#editor-personagem option:checked").textContent }));
    ok(/EDITOR DE PERSONAGEM/.test(inicio.titulo) && inicio.canvas, "a página EDITOR DE PERSONAGEM: a prévia 3D e as partes à direita (o mesmo jeito da Conversão)");
    ok(inicio.categorias.includes("cabelo:0 de 1") && inicio.categorias.some((c) => /^corpo:1 de 1/.test(c)), `as peças por objeto do avatar, em partes; o cabelo desligado pelo autor começa escondido (${inicio.categorias.join(", ")})`);
    const pecas = await editor((e) => e.pecas().map((p) => ({ nome: p.nome, cat: p.categoria, vis: p.malhas.every((m) => m.visible), padrao: !!p.padraoOculta })));
    ok(pecas.find((p) => p.nome === "Hair" && !p.vis && p.padrao) && pecas.find((p) => p.nome === "Body" && p.vis), `na prévia: ${JSON.stringify(pecas)}`);
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-editor-1.png") });

    // ── o cabelo: ligar e salvar ──
    await pagina.click('.editor-categoria[data-categoria="cabelo"]');
    await pagina.waitForSelector('.conversao-painel[data-categoria="cabelo"] .editor-peca');
    ok(/desligada pelo autor/.test(await pagina.innerText(".editor-peca")), "o painel do cabelo mostra a peça (\"desligada pelo autor\")");
    await pagina.check('.editor-peca input[data-peca="Hair"]');
    ok(await editor((e) => e.pecas().find((p) => p.nome === "Hair").malhas.every((m) => m.visible)), "ligar a peça mostra na prévia na hora");
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-editor-cabelo.png") });
    await pagina.click('.conversao-painel button.primario:text-is("Salvar")');
    await pagina.waitForFunction(async () => { const l = await C.listarPersonagens(), p = await C.lerPersonagem(l[l.length - 1].id), r = p.roupas.find((x) => x.id === p.roupaAtual) || p.roupas[0]; return r.pecasEscolhidas && r.ocultas.length === 0; }, null, { timeout: 15000 });
    ok(true, "Salvar guarda a escolha na personagem (o cabelo agora aparece)");

    // ── restaurar o padrão do autor ──
    await pagina.click(".conversao-painel .conversao-fechar");
    await pagina.waitForSelector("#editor-restaurar");
    await pagina.click("#editor-restaurar");
    await pagina.waitForFunction(() => document.querySelector('.editor-categoria[data-categoria="cabelo"] .editor-contagem').textContent === "0 de 1");
    await pagina.click("#editor-salvar");
    await pagina.waitForFunction(async () => { const l = await C.listarPersonagens(), p = await C.lerPersonagem(l[l.length - 1].id), r = p.roupas.find((x) => x.id === p.roupaAtual) || p.roupas[0]; return r.ocultas.join() === "Hair"; }, null, { timeout: 15000 });
    ok(true, "\"Restaurar o padrão\" volta ao que o autor deixou (o cabelo escondido) e salva");

    // ── o corpo: uma textura por material ──
    await pagina.click('.editor-categoria[data-categoria="corpo"]');
    await pagina.waitForSelector('.editor-peca input[data-peca="Body"]');
    const selects = await pagina.locator('.editor-peca:has(input[data-peca="Body"]) select:not(.editor-shader)').count();
    const shaders = await pagina.locator('.editor-peca:has(input[data-peca="Body"]) select.editor-shader').count();
    ok(selects === 2 && shaders === 2, `o corpo tem dois materiais (corpo e roupa): uma textura e um shader para cada (${selects} + ${shaders})`);

    ok(consola.length === 0, "sem erros no console" + (consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log("  ✖ " + (e && e.stack || e));
    try { await pagina.screenshot({ path: path.join(FOTOS, "companhia-editor-erro.png") }); } catch (x) { /* nada */ }
  } finally {
    await navegador.close();
  }
  console.log(`\nCompanhia (Editor de personagem): ${passos} ok, ${erros.length} com problema.`);
  process.exit(erros.length ? 1 : 0);
})();
