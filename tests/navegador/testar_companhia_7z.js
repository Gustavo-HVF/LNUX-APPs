// Teste do .7z (js/sete-z.js): o leitor (LZMA2, LZMA, pastas, arquivo vazio, o aviso de método não aceito) e o .7z
// nos três lugares: importar uma personagem, converter um mapa e converter uma roupa. Os .7z são feitos aqui
// (tests/navegador/fazer_7z.py, só com a biblioteca padrão do Python). No Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_7z
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { bonecoVRM0, mapaDeTeste, png, pelaConversao } = require("./companhia_arquivos.js");
const { menus, nomeGuardado } = require("./companhia_menus.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall|TUNNEL/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };
/** Faz um .7z: itens = [[caminho no 7z, Buffer | null (pasta)]]. */
function seteZ(saida, itens, metodo = "lzma2") {
  const tmp = fs.mkdtempSync(path.join(PASTA, "7z-"));
  const args = [path.join(__dirname, "fazer_7z.py"), saida, "--metodo", metodo];
  itens.forEach(([n, d], i) => { if (d === null) args.push(n + "="); else { const f = path.join(tmp, "a" + i); fs.writeFileSync(f, d); args.push(n + "=" + f); } });
  execFileSync("python3", args);
  fs.rmSync(tmp, { recursive: true, force: true });
  return saida;
}

(async () => {
  const texto = Buffer.from("Olá, mundo! Ação é ótima. ".repeat(4000));
  const aleatorio = Buffer.from(Array.from({ length: 200000 }, (_, i) => (i * 2654435761 >>> 13) & 0xff));
  const conteudo = [["pacote/", null], ["pacote/texto.txt", texto], ["pacote/dados/aleatorio.bin", aleatorio], ["pacote/dados/vazio.txt", Buffer.alloc(0)]];
  const lz2 = seteZ(path.join(PASTA, "teste-lzma2.7z"), conteudo, "lzma2");
  const lz1 = seteZ(path.join(PASTA, "teste-lzma.7z"), conteudo, "lzma");
  const ppmd = seteZ(path.join(PASTA, "teste-ppmd.7z"), [["x.txt", Buffer.from("abc")]], "ppmd");
  const personagem = seteZ(path.join(PASTA, "personagem.7z"), [["Boneco/", null], ["Boneco/Boneco.vrm", bonecoVRM0()]]);
  const mapa = seteZ(path.join(PASTA, "mapa.7z"), [["Praca/praca.glb", mapaDeTeste()], ["Praca/LEIA-ME.txt", Buffer.from("mapa de teste")]]);
  const roupa = seteZ(path.join(PASTA, "roupa.7z"), [["Chapeu/Chapeu.glb", mapaDeTeste()], ["Chapeu/Azul.png", png(4, 4, () => [30, 60, 240])]]);

  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  await nomeGuardado(contexto, "Duda");
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);
  const { menu } = menus(pagina);
  const escolher = async (clicar, arquivo) => {
    const [esc] = await Promise.all([pagina.waitForEvent("filechooser"), clicar().then(() => pagina.click('.lnux-dialogo:last-of-type footer button:text-is("Escolher pelo navegador...")'))]);
    await esc.setFiles(arquivo);
  };

  try {
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=conversa`, { waitUntil: "commit" });
    await pagina.waitForFunction(() => window.C && C.ler7z && window.Companhia && document.querySelector(".lnux-menubar button"), null, { timeout: 90000, polling: 250 });

    // ── o leitor ──
    const ler = (arq) => ev(async (b64) => {
      const m = await C.ler7z(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
      const r = {};
      for (const [n, b] of m) r[n] = n.endsWith(".txt") ? (await b.text()).slice(0, 26) + "|" + b.size : b.size;
      return { r, avisos: m.avisos };
    }, fs.readFileSync(arq).toString("base64"));
    const a2 = await ler(lz2), a1 = await ler(lz1);
    const esperado = JSON.stringify({ "pacote/texto.txt": "Olá, mundo! Ação é ótima. |" + texto.length, "pacote/dados/aleatorio.bin": aleatorio.length, "pacote/dados/vazio.txt": "|0" });
    ok(JSON.stringify(Object.fromEntries(Object.entries(a2.r).sort())) === JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(esperado)).sort())), `LZMA2 (o padrão do 7-Zip): as pastas, os nomes com acento, o arquivo vazio e os tamanhos certos (${Object.keys(a2.r).length} arquivos)`);
    ok(JSON.stringify(Object.fromEntries(Object.entries(a1.r).sort())) === JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(esperado)).sort())), "LZMA (o antigo) também");
    const igual = await ev(async ([b64, n]) => {
      const m = await C.ler7z(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
      const u = new Uint8Array(await m.get("pacote/dados/aleatorio.bin").arrayBuffer());
      let soma = 0; for (let i = 0; i < u.length; i++) soma = (soma + u[i] * (i % 251 + 1)) >>> 0;
      let esperado = 0; for (let i = 0; i < n; i++) esperado = (esperado + ((i * 2654435761 >>> 13) & 0xff) * (i % 251 + 1)) >>> 0;
      return soma === esperado;
    }, [fs.readFileSync(lz2).toString("base64"), aleatorio.length]);
    ok(igual, "o conteúdo sai byte a byte igual ao original");
    const erroPpmd = await ev(async (b64) => { try { await C.ler7z(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))])); return ""; } catch (e) { return e.message; } }, fs.readFileSync(ppmd).toString("base64"));
    ok(/PPMd/.test(erroPpmd) && /não é aceito/.test(erroPpmd), `um método que não é aceito avisa qual é: "${erroPpmd}"`);
    ok(await ev(async () => { const z = new LNUX.Zip(); z.adicionar("a.txt", new Blob(["oi"])); const zip = await z.gerar(); const m = await C.pacoteDoZip(zip); return m.has("a.txt") && !(await C.eh7z(zip)); }), "o ZIP continua abrindo como antes (o tipo é pelo começo do arquivo, não pelo nome)");

    // ── a personagem num .7z ──
    await escolher(() => menu("Personagem", "Importar ZIP ou .vrm..."), personagem);
    await pagina.waitForFunction(() => window.Companhia.atual && window.Companhia.palco.modelo && window.Companhia.pronto, null, { timeout: 90000, polling: 250 });
    ok(await ev(() => window.Companhia.atual.tipo === "vrm"), "importar uma personagem em .7z (com o .vrm dentro): ela abre");

    // ── o mapa e a roupa num .7z, na Conversão ──
    await pagina.evaluate(() => { const b = [...document.querySelectorAll(".lnux-menubar > button")].find((x) => x.textContent === "Personagem"); b.click(); });
    await pagina.click('.lnux-menu button:has(.rotulo:text-is("Conversão: avatares e mapas de outros programas..."))');
    await pagina.waitForSelector(".conversao-escolha[data-tipo=mapa]", { timeout: 30000 });
    await pagina.click(".conversao-escolha[data-tipo=mapa]");
    const textoMapa = await pelaConversao(pagina, { arquivo: mapa, usar: false, fechar: false });
    ok(/Mapa convertido/.test(textoMapa), `converter um mapa em .7z: ${textoMapa.split("\n")[0]}`);
    await pagina.click(".conversao-painel .conversao-fechar");
    await pagina.click(".conversao-escolha[data-tipo=roupa]");
    await escolher(() => pagina.click("#roupa-escolher"), roupa);
    await pagina.waitForFunction(() => !document.querySelector("#roupa-converter").disabled, null, { timeout: 30000, polling: 250 });
    ok((await ev(() => [...document.querySelectorAll("#roupa-textura option")].map((o) => o.textContent).join())) === "A do arquivo,Azul", "a roupa em .7z: as cores que vieram dentro aparecem para escolher");
    await pagina.click("#roupa-converter");
    await pagina.waitForSelector("#roupa-vestir", { timeout: 120000 });
    ok(/Acessório/.test(await pagina.innerText(".conversao-resultado")), "converter uma roupa em .7z: vestida na personagem");
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-7z.png") });
    ok(consola.length === 0, "sem erros no console" + (consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log("  ✖ " + (e && e.stack || e));
    try { await pagina.screenshot({ path: path.join(FOTOS, "companhia-7z-erro.png") }); } catch (x) { /* nada */ }
  } finally {
    await navegador.close();
  }
  console.log(`\nCompanhia (.7z): ${passos} ok, ${erros.length} com problema.`);
  process.exit(erros.length ? 1 : 0);
})();
