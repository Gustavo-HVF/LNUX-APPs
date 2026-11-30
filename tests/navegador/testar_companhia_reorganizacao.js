// Teste da reorganização do WEBC: o chat bot só com a personagem (sem andar, cenário, loja e salas), a IA em
// destaque (a página IA, o alto e o aviso no chat bot) e o bug do cenário: trocar de personagem dentro de uma sala
// reabria o cenário da primeira sala. No Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_reorganizacao
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { bonecoVRM0, mapaDeTeste, casaDeTeste } = require("./companhia_arquivos.js");
const { menus, nomeGuardado } = require("./companhia_menus.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

(async () => {
  const navegador = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const contexto = await navegador.newContext({ viewport: { width: 1280, height: 860 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  await nomeGuardado(contexto, "Duda");
  let pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);
  let { menu, itemDoMenu } = menus(pagina);
  const b64 = (buf) => buf.toString("base64");

  try {
    // ════ o bug: trocar de personagem dentro da segunda sala reabria o cenário da primeira ════
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=jogar&pagina=sala`);
    await pagina.waitForSelector(".salas #sala-criar", { timeout: 30000 });
    const ids = await ev(async ([vrm, casa, praca]) => {
      const blob = (s) => new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]);
      const p1 = await C.importarPacote(new Map([["Primeira.vrm", blob(vrm)]]));
      const p2 = await C.importarPacote(new Map([["Segunda.vrm", blob(vrm)]]));
      const a = await C.mapas.guardar("Casa", new Map([["casa.glb", blob(casa)]]), "casa.glb");
      const b = await C.mapas.guardar("Praça", new Map([["praca.glb", blob(praca)]]), "praca.glb");
      localStorage.setItem("companhia.sala-avatar", p1.id);
      // como depois da primeira sala: a primeira personagem com o cenário Casa aberto (e guardado como o último)
      await window.Companhia.abrirPersonagem(p1.id, { saudar: false });
      await window.Companhia.estudio.abrirMapaGuardado(a.id, { avisar: false });
      return { p1: p1.id, p2: p2.id };
    }, [b64(bonecoVRM0()), b64(casaDeTeste()), b64(mapaDeTeste())]);
    await pagina.click("#sala-criar");
    await pagina.waitForSelector('.lnux-dialogo input[aria-label="Nome da sala"]');
    await pagina.fill('.lnux-dialogo input[aria-label="Nome da sala"]', "Praça da Duda");
    await pagina.selectOption('.lnux-dialogo select[aria-label="Cenário da sala"]', { label: "Praça" });
    await pagina.waitForSelector(".vitrine-cenario[data-pronta]", { timeout: 60000 });
    await pagina.click('.lnux-dialogo footer button:text-is("Criar e entrar")');
    await pagina.waitForFunction(() => window.Companhia.sala && window.Companhia.sala.dentro, null, { timeout: 90000 });
    if (await pagina.isVisible('.lnux-dialogo footer button:text-is("Fechar")')) await pagina.click('.lnux-dialogo footer button:text-is("Fechar")');
    const antes = await ev(() => window.Companhia.palco.mundo.info && window.Companhia.palco.mundo.info.nome);
    ok(antes === "Praça", `a segunda sala abre no cenário dela (${antes})`);
    // trocar de personagem dentro da sala
    await ev((id) => window.Companhia.abrirPersonagem(id, { saudar: false }), ids.p2);
    await pagina.waitForFunction((id) => window.Companhia.atual && window.Companhia.atual.id === id && window.Companhia.pronto, ids.p2, { timeout: 60000 });
    await pagina.waitForTimeout(1500);
    const depois = await ev(() => ({ nome: window.Companhia.palco.mundo.info && window.Companhia.palco.mundo.info.nome, mapa: !!window.Companhia.palco.mundo.mapa }));
    ok(depois.nome === "Praça" && depois.mapa, `trocar de personagem dentro da sala mantém o cenário da sala (antes voltava para a "Casa"): ${JSON.stringify(depois)}`);
    await ev(() => window.Companhia.sala.sair());

    // ════ a IA em destaque no site ════
    await ev(() => C.webc.ir("inicio", { semTransicao: true }));
    await pagina.waitForSelector(".webc-ia-faixa", { timeout: 15000 });
    ok(await ev(() => !!document.querySelector('.webc-nav .webc-nav-ia[data-ir="ia"]')), "o alto do site tem IA (com a estrela) ao lado das páginas, e o início tem a faixa da IA");
    await pagina.click(".webc-ia-faixa");
    await pagina.waitForSelector(".pagina-ia #ia-conectar", { timeout: 15000 });
    const chips = await ev(() => [...document.querySelectorAll(".ia-chips:first-of-type .ia-chip")].map((c) => c.dataset.provedor));
    ok(chips[0] === "gemini" && /grátis/.test((await pagina.innerText('.ia-chip[data-provedor="gemini"]'))) && (await pagina.getAttribute('.ia-chip[data-provedor="gemini"]', "aria-pressed")) === "true",
      `a página IA: o Gemini (grátis) vem primeiro e escolhido (${chips.join(", ")})`);
    ok(/aistudio\.google\.com/.test(await pagina.getAttribute(".ia-link", "href")), "o link para pegar a chave do Gemini");
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-ia.png") });
    // (a resposta da IA é simulada: o teste não sai para a internet)
    await ev(() => { C.ia.conversar = async () => ({ texto: "[feliz] Oi!", modelo: "gemini-teste" }); });
    await pagina.fill("#ia-chave", "chave-de-teste-123");
    await pagina.click("#ia-conectar");
    await pagina.waitForSelector(".ia-resultado.ok", { timeout: 15000 });
    const ligada = await ev(() => ({ texto: document.querySelector(".ia-resultado").textContent, titulo: document.querySelector(".ia-status-titulo").textContent, ponto: document.querySelector(".webc").classList.contains("ia-ligada"), rota: C.ia.config.rotas.padrao }));
    ok(/Funcionou/.test(ligada.texto) && /Gemini/.test(ligada.titulo) && ligada.ponto && ligada.rota.provedor === "gemini",
      `conectar e testar: a chave guardada, o Gemini vira a IA da conversa e a bolinha do alto fica verde (${ligada.titulo})`);
    await ev(() => C.webc.ir("inicio", { semTransicao: true }));
    await pagina.waitForFunction(() => document.querySelector(".webc-ia-faixa.ligada"), null, { timeout: 10000 });
    ok(/conectada/.test(await pagina.innerText(".webc-ia-faixa")), "no início, a faixa mostra a IA conectada");

    // ════ o chat bot: só a personagem ════
    // (sem IA de novo, para ver o aviso)
    await ev(() => { C.ia.config.motorLocal = "sempre"; C.ia.salvar(); localStorage.removeItem("companhia.aviso-ia-fechado"); });
    const conversa = await contexto.newPage();
    conversa.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
    conversa.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
    await pagina.close();
    pagina = conversa;
    ({ menu, itemDoMenu } = menus(pagina));
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=conversa`, { waitUntil: "commit" });

    await pagina.waitForFunction(() => window.Companhia && document.querySelector(".lnux-menubar button"), null, { timeout: 90000, polling: 250 }); // (sem internet, as fontes demoram a desistir)
    await pagina.evaluate((id) => window.Companhia.abrirPersonagem(id, { saudar: false }), ids.p1);
    await pagina.waitForFunction(() => window.Companhia.atual && window.Companhia.pronto, null, { timeout: 60000, polling: 250 });
    const andar = await itemDoMenu("Movimento", "Andar pelo cenário (W A S D)"), cenario = await itemDoMenu("Movimento", "Cenário (mapa)..."), voar = await itemDoMenu("Movimento", "Voar, atravessando as paredes (V)");
    const loja = await itemDoMenu("Personagem", "Loja: personagens, mapas e animações..."), luz = await itemDoMenu("Exibir", "Luz e sombras realistas (no cenário)");
    const captura = await itemDoMenu("Movimento", "Captura de movimento (câmera)..."), topo = await pagina.locator(".lnux-menubar > button").allTextContents();
    ok(!andar.existe && !cenario.existe && !voar.existe && !loja.existe && !luz.existe && captura.existe && !topo.includes("Sala"),
      "o chat bot não tem andar, voar, cenário, loja nem salas (isso é do jogo); a captura de movimento continua");
    ok(await ev(() => !window.Companhia.palco.mundo.mapa), "e nenhum cenário aberto: o último cenário guardado não volta no chat bot");
    const aviso = await ev(() => ({ visivel: !document.querySelector("#aviso-ia").hidden, selo: document.querySelector("#selo-ia").tagName }));
    ok(aviso.visivel && aviso.selo === "BUTTON", "sem IA, o chat bot mostra o aviso \"Conecte uma IA\"; o selo da IA é um botão");
    const conectar = await itemDoMenu("IA", "Conectar uma IA (Gemini, ChatGPT, Claude...)...");
    ok(conectar.existe, "o menu IA começa com \"Conectar uma IA\"");
    await pagina.click("#aviso-ia-conectar");
    await pagina.waitForSelector(".conversao-janela .pagina-ia #ia-conectar", { timeout: 15000 });
    ok(true, "o aviso abre a página IA numa janela (a mesma do site)");
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-chatbot-ia.png") });
    await pagina.click(".conversao-janela-fechar");
    ok(consola.length === 0, "sem erros no console" + (consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log("  ✖ " + (e && e.stack || e));
    try { await pagina.screenshot({ path: path.join(FOTOS, "companhia-reorganizacao-erro.png") }); } catch (x) { /* nada */ }
  } finally {
    await navegador.close();
  }
  console.log(`\nCompanhia (reorganização: chat bot, IA e o cenário da sala): ${passos} ok, ${erros.length} com problema.`);
  process.exit(erros.length ? 1 : 0);
})();
