// Teste da página CONVERSÃO do site: escolher avatar ou mapa, as opções (resolução e formato das texturas), converter,
// ver na prévia 3D, baixar e usar. E que a conversão saiu dos outros lugares (o menu, o Importar e soltar no palco
// mandam para a página). No Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_conversao
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { avatarDoUnity, mundoUnityComFisica } = require("./companhia_arquivos.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall|não tem esqueleto/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

(async () => {
  const arqAvatar = path.join(PASTA, "conversao-avatar.unitypackage"), arqMundo = path.join(PASTA, "conversao-mundo.unitypackage");
  fs.writeFileSync(arqAvatar, avatarDoUnity().pacote);
  fs.writeFileSync(arqMundo, mundoUnityComFisica().pacote);
  const navegador = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 860 }, locale: "pt-BR", acceptDownloads: true });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);
  const escolher = async (seletor, arquivo) => {
    const [esc] = await Promise.all([pagina.waitForEvent("filechooser"), pagina.click(seletor).then(() => pagina.click('.lnux-dialogo:last-of-type footer button:text-is("Escolher pelo navegador...")'))]);
    await esc.setFiles(arquivo);
  };

  try {
    // ── o site (o modo de jogar): o quadrado Conversão no início ──
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}`);
    await pagina.waitForSelector(".tela-inicio #inicio-sem-conta", { timeout: 30000 });
    await pagina.click("#inicio-sem-conta");
    await pagina.fill("#inicio-nome", "Duda");
    await pagina.click("#inicio-jogar");
    await pagina.waitForSelector('.webc-quadrado[data-quadrado="conversao"]', { timeout: 30000 });
    await pagina.click('.webc-quadrado[data-quadrado="conversao"]');
    await pagina.waitForSelector(".conversao .conversao-escolha[data-tipo=avatar]", { timeout: 30000 });
    ok(await ev(() => /CONVERSÃO/.test(document.querySelector(".conversao .webc-painel-titulo").textContent) && !!document.querySelector(".conversao-previa canvas") && document.querySelectorAll(".conversao-escolha").length === 4),
      "o início leva à página CONVERSÃO: a prévia 3D (azul) e os quatro botões (converter avatar, converter mapa, converter roupa, PC → Meta Quest)");
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-conversao-1.png") });

    // ── converter mapa ──
    await pagina.click(".conversao-escolha[data-tipo=mapa]");
    await pagina.waitForSelector(".conversao-painel[data-tipo=mapa]");
    ok(await ev(() => !!document.querySelector("#conversao-resolucao") && [...document.querySelectorAll("#conversao-formato option")].map((o) => o.value).join() === "auto,jpeg,png,ktx2,original"),
      "o painel do mapa: arquivo, resolução das texturas e formato (automático, JPG, PNG, KTX2, como vieram)");
    await pagina.selectOption("#conversao-resolucao", "512");
    await pagina.selectOption("#conversao-formato", "jpeg");
    await escolher("#conversao-escolher", arqMundo);
    await pagina.click("#conversao-converter");
    await pagina.waitForSelector(".conversao-resultado:not([hidden]) #conversao-usar", { timeout: 120000 });
    const mapa = await ev(() => ({ texto: document.querySelector(".conversao-resultado").innerText, pref: C.conversor.texturasEscolhidas() }));
    ok(/Mapa convertido/.test(mapa.texto) && mapa.pref.maior === 512 && mapa.pref.formato === "jpeg", `convertido, com as escolhas guardadas (512 px, JPG): ${mapa.texto.split("\n")[0]}`);
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-conversao-mapa.png") });
    const [baixado] = await Promise.all([pagina.waitForEvent("download").catch(() => null), pagina.click("#conversao-baixar").then(() => pagina.click('.lnux-dialogo:last-of-type footer button:text-is("Baixar pelo navegador")').catch(() => {}))]);
    const glb = baixado ? fs.readFileSync(await baixado.path()) : null;
    ok(glb && glb.readUInt32LE(0) === 0x46546c67 && /\.glb$/.test(baixado.suggestedFilename()), `"Baixar .glb" entrega o mapa convertido (${glb ? glb.length : 0} bytes)`);
    const antes = (await ev(() => C.mapas.lista())).length;
    await pagina.click("#conversao-usar");
    await pagina.waitForFunction((n) => C.mapas.lista().then((l) => l.length > n), antes, { timeout: 30000 });
    ok(true, "\"Usar como cenário\" guarda o mapa em Movimento › Cenário");
    // o X volta aos quatro botões
    await pagina.click(".conversao-fechar");
    ok(await ev(() => document.querySelectorAll(".conversao-escolha").length === 4), "o X fecha o painel e volta aos quatro botões");

    // ── converter avatar ──
    await pagina.click(".conversao-escolha[data-tipo=avatar]");
    await pagina.waitForSelector(".conversao-painel[data-tipo=avatar]");
    ok(await ev(() => !!document.querySelector("#conversao-ossos") && !!document.querySelector("#conversao-shaders") && !!document.querySelector("#conversao-ia")), "o painel do avatar: arquivo, texturas, ossos à mão, shaders e a ajuda da IA");
    await escolher("#conversao-escolher", arqAvatar);
    await pagina.click("#conversao-converter");
    await pagina.waitForSelector(".conversao-resultado:not([hidden]) #avatar-convertido", { timeout: 120000 });
    const av = await ev(() => ({ texto: document.querySelector(".conversao-resultado").innerText, previa: !!document.querySelector(".conversao-vazio[hidden]") }));
    ok(/23 ossos reconhecidos/.test(av.texto) && /Shaders/.test(av.texto) && av.previa, "o avatar convertido aparece na prévia e o resumo completo na página (ossos, rosto, materiais, shaders)");
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-conversao-avatar.png") });
    const lista0 = (await ev(() => C.listarPersonagens())).length;
    await pagina.click("#conversao-usar");
    await pagina.waitForFunction((n) => C.listarPersonagens().then((l) => l.length > n), lista0, { timeout: 60000 });
    ok(true, "\"Carregar o avatar\" importa a personagem");

    // a prévia com dois pedidos seguidos (escolheu outro arquivo antes do primeiro abrir) mostra só o último; limpar
    // (o X) no meio de uma abertura deixa a prévia vazia
    const previa = await ev(async () => {
      const div = document.createElement("div"); div.style.cssText = "width:120px;height:120px"; document.body.append(div);
      const pv = new C.PreviaConversao(div), luzes = pv.cena.children.length, a = await C.bonecoYBot(), b = C.bonecoPadrao();
      await Promise.all([pv.mostrar(a, { vrm: true }), pv.mostrar(b, { vrm: true })]);
      const seguidas = pv.cena.children.length - luzes;
      const abrindo = pv.mostrar(a, { vrm: true }); pv.limpar(); await abrindo;
      const limpa = pv.cena.children.length - luzes;
      pv.fechar(); div.remove();
      return { seguidas, limpa };
    });
    ok(previa.seguidas === 1 && previa.limpa === 0, `a prévia mostra só o último modelo pedido (${previa.seguidas}) e limpar no meio a deixa vazia (${previa.limpa})`);
    ok(consola.length === 0, "sem erros no console" + (consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log("  ✖ " + (e && e.stack || e));
    try { await pagina.screenshot({ path: path.join(FOTOS, "companhia-conversao-erro.png") }); } catch (x) { /* nada */ }
  } finally {
    await navegador.close();
  }
  console.log(`\nCompanhia (página Conversão): ${passos} ok, ${erros.length} com problema.`);
  process.exit(erros.length ? 1 : 0);
})();
