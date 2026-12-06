// Teste das salas da Companhia (jogar com outras pessoas), com a ponte local, no Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_sala
//
// Não baixa nada. Dois navegadores separados, como duas pessoas: a "Ana" abre pelo LNUX (com a chave da ponte) e
// cria a sala com um cenário; a "Bia" chega só pelo endereço (sem a chave). Cobre: a tela de início (entrar na
// conta, jogar sem conta ou conversar com o chat bot), o modo de jogar sem nenhuma opção de IA, a lista de salas, criar a
// sala com as opções (pública, senha, quantas pessoas, bate-papo, cenário com prévia), a Bia achando a sala na
// lista e entrando com a senha, o cenário e o avatar chegando para a outra pessoa, as posições de quem anda, o
// bate-papo com balão, o aceno, as opções mudadas depois (sala privada some da lista), entrar pelo link, sair e
// fechar a sala — e que o link da sala não dá acesso à ponte.
const { chromium } = require("playwright");
const { menus, nomeGuardado } = require("./companhia_menus.js");
const fs = require("fs");
const path = require("path");
const { mapaDeTeste } = require("./companhia_arquivos.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

(async () => {
  // um navegador para cada pessoa, como na vida real (cada uma no seu aparelho): sem placa de vídeo, num navegador só, o
  // desenho de uma trava o da outra (o processo de vídeo é um só) e o servidor tira da sala quem some por 45 s
  const navegadores = [];
  const abrir = async () => { const n = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] }); navegadores.push(n); return n; };
  const consola = [];
  const pessoa = async (nome) => {
    const contexto = await (await abrir()).newContext({ viewport: { width: 1100, height: 760 }, locale: "pt-BR" });
    await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
    const pagina = await contexto.newPage();
    pagina.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|voz do navegador/.test(m.text())) consola.push(`[${nome}] ${m.text()}`); });
    pagina.on("pageerror", (e) => consola.push(`[${nome}] [pageerror] ${e.message}`));
    if (nome === "Bia") await nomeGuardado(contexto, nome); // a Bia já passou pela tela de entrar antes (chega pelo link)
    // a luz realista fica desligada aqui: sem placa de vídeo, os shaders dela travam a página por dezenas de segundos (e o
    // servidor tira da sala quem some por 45 s). A luz tem o teste dela (companhia_luzes).
    await contexto.addInitScript(() => { try { localStorage.setItem("companhia.luz", JSON.stringify({ realista: false, sombras: false })); } catch (e) { /* sem armazenamento */ } });
    return { pagina, ev: (f, a) => pagina.evaluate(f, a), ...menus(pagina), menus: () => pagina.locator(".lnux-menubar > button").allTextContents() };
  };
  const ana = await pessoa("Ana"), bia = await pessoa("Bia");
  try {
    // ── a tela de entrar do WEBC ──
    await ana.pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}`);
    await ana.pagina.waitForSelector(".tela-inicio #inicio-sem-conta");
    const inicio = await ana.ev(() => {
      const t = document.querySelector(".tela-inicio"), q = (s) => t.querySelector(s);
      return { modo: window.Companhia.modo, marca: q(".webc-login-nome").textContent, logo: !!q(".webc-login-marca svg"), email: !!q('input[type="email"]'), senha: !!q('input[type="password"]'), entrar: !!q("#conta-entrar"),
        esqueci: /Esqueci a senha/.test(t.textContent), criar: /Criar uma conta/.test(t.textContent), idiomas: [...t.querySelectorAll(".webc-login-idiomas [data-idioma]")].map((b) => b.dataset.idioma).join(),
        menus: !!document.querySelector(".lnux-menubar > button"), lnux: /LNUX|Companhia|celular|aparelho/i.test(t.textContent), titulo: document.title,
        cobre: getComputedStyle(t).position === "fixed" && t.getBoundingClientRect().width >= innerWidth - 1 };
    });
    ok(inicio.modo === null && inicio.marca === "web chat" && inicio.logo && inicio.email && inicio.senha && inicio.entrar && inicio.esqueci && inicio.criar && inicio.cobre && !inicio.menus,
      "ao abrir, a tela de entrar do WEBC ocupa a página: o logo, o cartão de entrar (e-mail, senha, esqueci a senha, criar conta) e jogar sem conta");
    ok(inicio.idiomas === "pt,en,ja" && !inicio.lnux && inicio.titulo === "WEBC", "embaixo, os três idiomas (português, inglês e japonês); nada do LNUX nem do aparelho; a aba se chama WEBC");
    await ana.pagina.click(".tela-inicio .conta-link:text-is(\"Criar uma conta\")");
    await ana.pagina.waitForSelector(".tela-inicio h3:text-is(\"Criar conta\"), .tela-inicio h3:text-is(\"Criar uma conta\")");
    ok(!(await ana.ev(() => !!document.querySelector(".lnux-dialogo"))), "\"Criar uma conta\" abre no próprio cartão (sem janela por cima)");
    await ana.pagina.click('.tela-inicio .conta-link:text-is("Voltar"), .tela-inicio .conta-link:text-is("Entrar")');

    // ── jogar sem conta: o nome no próprio cartão; depois, o início do site ──
    await ana.pagina.click("#inicio-sem-conta");
    await ana.pagina.waitForSelector("#inicio-nome");
    await ana.pagina.click("#inicio-jogar");
    await ana.pagina.waitForSelector('.tela-inicio .conta-msg.erro:has-text("pelo menos 2 letras")');
    ok(await ana.ev(() => !!document.querySelector(".tela-inicio") && !document.querySelector(".lnux-dialogo")), "\"Jogar sem conta\" pede o nome no próprio cartão, e sem nome não entra");
    await ana.pagina.fill("#inicio-nome", "Ana");
    await ana.pagina.click("#inicio-jogar");
    await ana.pagina.waitForFunction(() => !document.querySelector(".tela-inicio"));
    await ana.pagina.waitForSelector('.webc-cartao[data-ir="sala"]', { timeout: 30000 });
    const site = await ana.ev(() => ({ cartoes: [...document.querySelectorAll(".webc-cartao")].map((c) => c.dataset.ir).join(), nav: [...document.querySelectorAll(".webc-nav [data-ir]")].map((b) => b.dataset.ir).join(),
      paleta: !!document.querySelector("#webc-tema svg"), idioma: !!document.querySelector("#webc-idioma"), eu: !!document.querySelector("#webc-eu") }));
    ok(site.cartoes === "loja,sala,perfil" && site.nav === "loja,sala,criar,perfil,ia" && site.paleta && site.idioma && site.eu, "jogar sem conta abre o início: os cartões Loja, Sala e Perfil, e no alto a paleta de temas, o idioma e a conta");
    ok(await ana.ev(() => [...document.querySelectorAll(".webc-quadrado")].map((q) => q.dataset.quadrado).join() === "chatbot,criar,editor,conversao,novidades,widgets" && /Ana/.test(document.querySelector("#webc-eu").textContent)),
      "embaixo dos cartões, os quadrados menores: Chat bot, Criar, Editor, Conversão, Novidades e Widgets; no alto, o nome dito na tela de entrar");

    // ── conversar com a personagem: pelo menu da conta ──
    await ana.pagina.click('.webc-quadrado[data-quadrado="chatbot"]');
    await ana.pagina.waitForFunction(() => window.Companhia && window.Companhia.live2d !== undefined, null, { timeout: 20000 });
    let m = await ana.menus();
    ok(["Conversa", "IA", "Voz"].every((x) => m.includes(x)) && !m.includes("Sala") && (await ana.ev(() => window.Companhia.modo === "conversa" && document.documentElement.dataset.modo === "conversa" && document.querySelector("#chip-sala").hidden)),
      "o quadrado Chat bot abre o chat bot de sempre (menus Conversa, IA e Voz; sem o menu Sala)");
    await ana.pagina.click('.lnux-menubar > button:text-is("Ajuda")');
    await ana.pagina.click('.lnux-menu button:has(.rotulo:text-is("Trocar de modo (jogar com outras pessoas)..."))');
    await ana.pagina.waitForSelector(".tela-inicio #inicio-sem-conta");
    ok(true, "Ajuda › Trocar de modo volta à tela de entrar");
    await ana.pagina.click("#inicio-sem-conta");
    ok((await ana.pagina.inputValue("#inicio-nome")) === "Ana", "o nome fica guardado para a próxima vez");

    // ── jogar: sem as funções de IA; a página Sala lista as salas ──
    await ana.pagina.click("#inicio-jogar");
    await ana.pagina.waitForSelector('.webc-cartao[data-ir="sala"]', { timeout: 30000 });
    await ana.pagina.click('.webc-cartao[data-ir="sala"]');
    await ana.pagina.waitForSelector(".salas #sala-criar");
    ok(await ana.ev(() => document.querySelector(".webc-painel-titulo").textContent === "SALA" && !!document.querySelector(".salas .webc-busca-campo") && !!document.querySelector(".salas .webc-filtro")),
      "a página Sala: o título SALA, a pesquisa e o filtro (no molde da loja)");
    ok(await ana.ev(() => !document.querySelector('.salas input[aria-label="Seu nome"]') && !document.querySelector("#sala-loja-personagem") && !!document.querySelector('.salas select[aria-label="Sua personagem"]')),
      "na página Sala não há mais o nome nem \"Personagens da loja\": só a personagem com que se entra");
    await ana.ev(() => C.webc.esconder());
    m = await ana.topo();
    await ana.ev(() => C.webc.ir("sala"));
    const semIA = await ana.ev(() => {
      const some = (s) => { const e = document.querySelector(s); return !e || getComputedStyle(e).display === "none"; };
      return { modo: window.Companhia.modo, selo: some("#selo-ia"), gasto: some("#gasto"), mic: some("#botao-mic"), rodape: some(".conversa-rodape"), afeto: some("#chip-afeto"), nucleo: some("#nucleo-aviso"), chip: !document.querySelector("#chip-sala").hidden };
    });
    ok(m.join() === "personagem,itens,sala,batepapo,conta,aparencia,acessibilidade,grafico,som,camera,controle,teclado,ajuda" && (await ana.ev(() => getComputedStyle(document.querySelector(".lnux-menubar")).display === "none")),
      `jogar: no lugar dos menus, o ☰ abre a janela Opções (${m.join(", ")}); sem IA, Conversa nem Voz`);
    ok(semIA.modo === "jogar" && semIA.selo && semIA.gasto && semIA.mic && semIA.rodape && semIA.afeto && semIA.nucleo && semIA.chip, "jogar: somem o selo da IA, os tokens, o microfone, \"Falar\", o afeto e o aviso do Live2D; aparece o botão da sala");
    await ana.pagina.waitForSelector(".salas .loja-vazio:not([hidden])");
    ok(await ana.ev(() => /Nenhuma sala pública aberta/.test(document.querySelector(".salas .loja-vazio").textContent) && !document.querySelector(".salas .loja-dono").hidden),
      "jogar: a página Sala lista as salas deste servidor (vazia), com \"Criar sala\"; o dono do servidor vê a opção de deixar os outros criarem");
    await ana.ev(() => C.webc.esconder());
    // o Esc abre as Opções do jogo (em grupos de categorias) e fecha de novo
    await ana.pagina.keyboard.press("Escape");
    const abriuEsc = await ana.ev(() => document.querySelector(".jogo-opcoes") ? [...document.querySelectorAll(".jogo-opcoes-grupo > h3")].map((h) => h.textContent).join() : "");
    await ana.pagina.keyboard.press("Escape");
    const fechouEsc = await ana.ev(() => !document.querySelector(".jogo-opcoes"));
    ok(abriuEsc === "Jogo,Você,Ajustes,Ajuda" && fechouEsc, `o Esc abre as Opções do jogo (grupos: ${abriuEsc}) e fecha de novo`);
    await ana.pagina.click("#jogo-menu");
    await ana.pagina.click('.jogo-opcoes [data-secao="personagem"]');
    const itens = await ana.pagina.locator(".jogo-opcoes-lista .rotulo").allTextContents();
    await ana.fecharOpcoes();
    ok(!itens.some((i) => /Perfil e personalidade|Voz desta personagem|Áreas de toque|^Loja/.test(i)) && itens.some((i) => /Roupas/.test(i)) && itens.some((i) => /Captura de movimento/.test(i)),
      "jogar: Opções › Personagem tem roupas e captura de movimento, mas não perfil, voz, áreas de toque (coisas do chat bot) nem a loja");

    // ── a Ana cria a sala, com as opções e um cenário ──
    await ana.ev(async (b64) => { await C.mapas.guardar("Praça", new Map([["praca.glb", new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))])]]), "praca.glb"); window.Companhia.janelaSala(); }, mapaDeTeste().toString("base64"));
    await ana.pagina.waitForSelector(".salas #sala-criar");
    await ana.pagina.click("#sala-criar");
    await ana.pagina.waitForSelector('.lnux-dialogo input[aria-label="Nome da sala"]');
    ok(await ana.ev(() => document.querySelector('.lnux-dialogo input[aria-label="Nome da sala"]').value === "Sala de Ana" && document.querySelector('.form-sala [data-publica="true"]').classList.contains("ativa")),
      "criar uma sala: as opções (nome, descrição, pública ou privada, senha, pessoas, bate-papo e o cenário)");
    await ana.pagina.fill('.lnux-dialogo input[aria-label="Nome da sala"]', "Praça da Ana");
    await ana.pagina.fill('.lnux-dialogo textarea[aria-label="Descrição da sala"]', "Venha passear na praça.");
    await ana.pagina.fill('.lnux-dialogo input[aria-label="Senha da sala"]', "1234");
    await ana.pagina.fill('.lnux-dialogo input[aria-label="Quantas pessoas cabem"]', "4");
    await ana.pagina.selectOption('.lnux-dialogo select[aria-label="Cenário da sala"]', { label: "Praça" });
    await ana.pagina.waitForSelector(".vitrine-cenario[data-pronta]", { timeout: 60000 });
    ok(true, "o cenário escolhido aparece em 3D antes de criar");
    await ana.pagina.click('.lnux-dialogo footer button:text-is("Criar e entrar")');
    await ana.pagina.waitForFunction(() => window.Companhia.sala && window.Companhia.sala.dentro, null, { timeout: 90000 });
    await ana.pagina.waitForSelector(".link-sala input");
    const link = await ana.pagina.inputValue(".link-sala input");
    const codigo = (link.match(/#sala=([a-z0-9]+)$/) || [])[1];
    const naSala = await ana.ev(() => { const p = window.Companhia.palco, s = window.Companhia.sala; return { andando: p.mundo.andando, mapa: !!p.mundo.colisor, y: p.raiz.position.y, pessoas: s.pessoas, dono: !!s.chave, avatar: window.Companhia.atual.perfil.nome, chip: document.querySelector("#chip-sala").textContent, hash: location.hash }; });
    ok(!!codigo && codigo.length === 8 && naSala.hash === "#sala=" + codigo, `a sala é criada e o link aparece para copiar (…#sala=${codigo})`);
    const opcoes = await ana.ev(() => { const i = window.Companhia.sala.info; return { senha: i.senha, max: i.max, publica: i.publica, descricao: i.descricao, criador: i.criador, miniatura: i.miniatura }; });
    ok(opcoes.senha && opcoes.max === 4 && opcoes.publica && opcoes.descricao === "Venha passear na praça." && opcoes.criador === "Ana",
      "a sala nasce com as opções escolhidas (pública, com senha, para 4 pessoas, com a descrição e quem criou)");
    ok(naSala.andando && naSala.mapa && Math.abs(naSala.y - 1) < 0.05 && naSala.pessoas === 1 && naSala.dono && /Praça da Ana · 1 pessoa/.test(naSala.chip), `a Ana entra andando no cenário da sala, com o boneco padrão (${naSala.avatar}); o botão mostra "${naSala.chip}"`);
    await ana.pagina.click('.lnux-dialogo footer button:text-is("Fechar")');

    // ── a Bia chega pelo endereço (sem a chave da ponte) e acha a sala na lista ──
    await bia.pagina.goto(`${BASE}/apps/companhia/#modo=jogar`);
    await bia.pagina.waitForSelector('.webc-cartao[data-ir="sala"]', { timeout: 30000 });
    await bia.pagina.click('.webc-cartao[data-ir="sala"]');
    await bia.pagina.waitForSelector(`.salas .cartao-sala[data-codigo="${codigo}"]`, { timeout: 30000 });
    const naLista = await bia.ev((c) => { const k = document.querySelector(`.cartao-sala[data-codigo="${c}"]`); return { texto: k.textContent + " " + k.title, cadeado: !!k.querySelector(".selo-cadeado"), img: !!k.querySelector(".capa img"),
      criar: !!document.querySelector("#sala-criar") && !document.querySelector("#sala-criar").hidden, ponte: LNUX.ponte.disponivel, dono: !document.querySelector(".salas .loja-dono").hidden }; }, codigo);
    ok(/Praça da Ana/.test(naLista.texto) && /Venha passear/.test(naLista.texto) && /1\/4/.test(naLista.texto) && /por Ana/.test(naLista.texto) && naLista.cadeado && naLista.img,
      "a Bia vê a sala na lista: nome, descrição, quem criou, 1/4 pessoas, o cadeado da senha e a miniatura do cenário");
    ok(naLista.criar && !naLista.ponte && !naLista.dono, "mesmo sem a ponte, quem chega pode criar a sua sala (o dono deixou); só não vê a opção do dono");
    await bia.pagina.click(`.cartao-sala[data-codigo="${codigo}"] .entrar`);
    await bia.pagina.waitForSelector('.lnux-dialogo input[aria-label="Senha"]', { timeout: 30000 });
    await bia.pagina.fill('.lnux-dialogo input[aria-label="Senha"]', "errada");
    await bia.pagina.click('.lnux-dialogo footer button:text-is("Entrar na sala")');
    await bia.pagina.waitForSelector('.lnux-dialogo:has-text("Senha errada")', { timeout: 30000 });
    ok(await bia.ev(() => !window.Companhia.sala || !window.Companhia.sala.dentro), "a senha errada não entra (pede de novo)");
    await bia.pagina.fill('.lnux-dialogo input[aria-label="Senha"]', "1234");
    await bia.pagina.click('.lnux-dialogo footer button:text-is("Entrar na sala")');
    await bia.pagina.waitForFunction(() => window.Companhia.sala && window.Companhia.sala.dentro && window.Companhia.sala.remotos.size === 1, null, { timeout: 90000 });
    ok(await bia.ev(() => !C.webc.visivel && location.hash.startsWith("#sala=")), "com a senha certa, a Bia entra (com a tela de carregamento) e o site some: fica o jogo");
    const bianaSala = await bia.ev(() => { const p = window.Companhia.palco, s = window.Companhia.sala, r = [...s.remotos.values()][0]; let tri = 0; p.mundo.mapa.traverse((o) => { if (o.isMesh) tri += o.geometry.index.count / 3; });
      return { mapa: p.mundo.info.nome, tri, y: p.raiz.position.y, remoto: r.nome, pessoas: s.pessoas, dono: !!s.chave, titulo: document.querySelector("#conversa-titulo").textContent }; });
    ok(bianaSala.mapa === "Praça" && bianaSala.tri === 36 && Math.abs(bianaSala.y - 1) < 0.05, `a Bia recebe o cenário da sala ("${bianaSala.mapa}", ${bianaSala.tri} triângulos) e pisa no piso`);
    ok(bianaSala.remoto === "Ana" && bianaSala.pessoas === 2 && !bianaSala.dono && bianaSala.titulo === "Sala: Praça da Ana", "a Bia vê a Ana na sala (2 pessoas)");
    await ana.pagina.waitForFunction(() => window.Companhia.sala.remotos.size === 1, null, { timeout: 20000 });
    ok(await ana.ev(() => [...window.Companhia.sala.remotos.values()][0].nome === "Bia" && /Bia entrou/.test(document.querySelector("#mensagens").textContent) && /2 pessoas/.test(document.querySelector("#chip-sala").textContent)), "a Ana vê a Bia chegar (\"Bia entrou.\", 2 pessoas)");
    // os avatares chegam: cada uma vê o boneco (VRM) da outra
    await ana.pagina.waitForFunction(() => [...window.Companhia.sala.remotos.values()][0].avatar, null, { timeout: 60000 });
    await bia.pagina.waitForFunction(() => [...window.Companhia.sala.remotos.values()][0].avatar, null, { timeout: 60000 });
    ok(await bia.ev(() => { const r = [...window.Companhia.sala.remotos.values()][0]; return !!r.avatar.vrm && !r.boneco.visible && r.altura > 1.3; }), "o avatar (.vrm) de cada uma chega para a outra pelo servidor da sala");

    // ── andar: a outra pessoa vê ──
    const antes = await bia.ev(() => [...window.Companhia.sala.remotos.values()][0].grupo.position.toArray());
    await ana.pagina.mouse.click(250, 420);
    await ana.pagina.keyboard.down("KeyW");
    await bia.pagina.waitForFunction(() => [...window.Companhia.sala.remotos.values()][0].estado === "andando", null, { timeout: 20000 });
    await ana.pagina.waitForTimeout(2500);
    await ana.pagina.keyboard.up("KeyW");
    await ana.pagina.waitForFunction(() => window.Companhia.palco.mundo.estado === "parado", null, { timeout: 20000 });
    const fim = await ana.ev(() => window.Companhia.palco.raiz.position.toArray());
    await bia.pagina.waitForFunction((f) => { const r = [...window.Companhia.sala.remotos.values()][0], p = r.grupo.position; return r.estado === "parado" && Math.hypot(p.x - f[0], p.y - f[1], p.z - f[2]) < 0.3; }, fim, { timeout: 30000 }).catch(() => {});
    const pos = await Promise.all([ana.ev(() => window.Companhia.palco.raiz.position.toArray()), bia.ev(() => { const r = [...window.Companhia.sala.remotos.values()][0]; return { p: r.grupo.position.toArray(), estado: r.estado }; })]);
    const dist = Math.hypot(...pos[0].map((v, i) => v - pos[1].p[i]));
    ok(pos[1].p[2] > antes[2] + 0.5 && dist < 0.4 && pos[1].estado === "parado", `a Ana anda (W) e a Bia vê a personagem dela andar e parar no mesmo lugar (diferença de ${dist.toFixed(2)} m)`);

    // ── bate-papo e expressões ──
    ok(await bia.ev(() => getComputedStyle(document.querySelector("#conversa")).display === "none" && !!document.querySelector(".jogo-canto #jogo-chat") && !!document.querySelector(".jogo-canto #botao-video")),
      "no jogo, o bate-papo fica fechado; no canto, os botões do bate-papo e do vídeo");
    await bia.pagina.click("#jogo-chat");
    await bia.pagina.waitForSelector("#texto:visible");
    await bia.pagina.fill("#texto", "oi, Ana! <b>tudo bem?</b>");
    await bia.pagina.press("#texto", "Enter");
    await ana.pagina.waitForFunction(() => /oi, Ana!/.test(document.querySelector("#mensagens").textContent), null, { timeout: 20000 });
    await bia.pagina.waitForFunction(() => /oi, Ana!/.test(document.querySelector("#mensagens").textContent), null, { timeout: 20000 });
    const papo = await Promise.all([ana.ev(() => { const msg = [...document.querySelectorAll("#mensagens .msg.ela")].pop(), r = [...window.Companhia.sala.remotos.values()][0]; return { texto: msg.textContent, html: msg.querySelector(".t").innerHTML, balao: !!r.balao }; }),
      bia.ev(() => { const msg = [...document.querySelectorAll("#mensagens .msg.eu")].pop(); return { meu: !!msg && /oi, Ana!/.test(msg.textContent), campo: document.querySelector("#texto").value, ia: window.Companhia.ia.gasto.pedidos + window.Companhia.ia.gasto.locais }; })]);
    ok(/^Bia: oi, Ana!/.test(papo[0].texto) && papo[0].balao && papo[1].meu && papo[1].campo === "", "o que a Bia escreve chega para a Ana com o nome dela e um balão em cima da personagem");
    ok(await ana.ev(() => { const n = document.querySelector("#jogo-chat .jogo-nao-lidas"); return !n.hidden && +n.textContent >= 1; }), "com o bate-papo fechado, a Ana vê o número de mensagens novas no botão");
    await ana.pagina.click("#jogo-chat");
    ok(await ana.ev(() => document.querySelector("#jogo-chat .jogo-nao-lidas").hidden && getComputedStyle(document.querySelector("#conversa")).display !== "none"), "abrindo o bate-papo, o número some");
    await ana.pagina.click("#jogo-chat");
    await bia.pagina.click("#jogo-chat"); // fecha o bate-papo da Bia
    ok(/&lt;b&gt;/.test(papo[0].html) && papo[1].ia === 0 && (await bia.ev(() => document.querySelectorAll("#mensagens .msg.ela").length)) === 0, "a mensagem é só texto (nada de HTML) e nenhum chat bot responde: quem fala são as pessoas");
    await ana.pagina.click('#gestos button[aria-label="Acenar"]');
    await bia.pagina.waitForFunction(() => { const r = [...window.Companhia.sala.remotos.values()][0]; return r.acenar > 0; }, null, { timeout: 15000 });
    await ana.pagina.click('#gestos button[aria-label="Feliz"]');
    await bia.pagina.waitForFunction(() => [...window.Companhia.sala.remotos.values()][0].emocao === "feliz", null, { timeout: 15000 });
    ok(await ana.ev(() => document.querySelectorAll("#gestos.jogo-expressoes [data-expressao]").length === 9),
      "o aceno e a expressão (feliz) da Ana aparecem para a Bia; a barra tem as 9 expressões");
    await ana.pagina.mouse.click(300, 300);
    await ana.pagina.keyboard.press("9");
    await bia.pagina.waitForFunction(() => [...window.Companhia.sala.remotos.values()][0].emocao === "pensativa", null, { timeout: 15000 });
    ok(true, "a tecla 9 liga a expressão 9 (pensativa), e a Bia vê");

    // ── a aparência vai junto: tamanho, proporções, braços, peças escondidas e texturas trocadas ──
    const antesDoAjuste = await bia.ev(() => { const r = [...window.Companhia.sala.remotos.values()][0]; return { escala: r.avatar.vrm.scene.scale.x, altura: r.altura }; });
    // (a peça é o objeto com o material das juntas: num avatar convertido, cada objeto é uma peça)
    const juntas = await ana.ev(async () => {
      const p = window.Companhia.palco, a = window.Companhia.atual;
      const juntas = p.pecas.find((x) => x.materiais.some((m) => C.nomePeca(m.name) === "Alpha_Joints_MAT")).nome;
      p.definirAjuste({ bracos: 30, escala: { geral: 1.5, pernas: 1.2, cabeca: 1.3 }, ossos: { head: [0, 0, 20] } });
      p.mostrarPeca(juntas, false);
      // uma textura trocada (como em Personagem › Roupas): 8×8 vermelha
      const c = document.createElement("canvas"); c.width = c.height = 8; const g = c.getContext("2d"); g.fillStyle = "#e33"; g.fillRect(0, 0, 8, 8);
      const png = await new Promise((ok) => c.toBlob(ok, "image/png"));
      const r = a.roupas.find((x) => x.id === a.roupaAtual) || a.roupas[0];
      r.texturas = { ...(r.texturas || {}), Alpha_Body_MAT: png };
      await p.trocarTextura("Alpha_Body_MAT", png);
      return juntas;
    });
    await bia.pagina.waitForFunction((juntas) => { const r = [...window.Companhia.sala.remotos.values()][0]; if (!(r.avatar && Math.abs(r.avatar.vrm.scene.scale.x - 1.5) < 0.01 && r.aparencia && r.aparencia.ocultas.includes(juntas))) return false;
      const calca = r.avatar.texturaveis.get("Alpha_Body_MAT").materiais[0].map; return !!(calca && calca.image && calca.image.width === 8); }, juntas, { timeout: 30000 }).catch(() => {});
    await bia.pagina.waitForTimeout(500);
    const visto = await bia.ev((juntas) => {
      const r = [...window.Companhia.sala.remotos.values()][0], av = r.avatar, peca = (n) => av.pecas.find((x) => x.nome === n);
      const cabeca = av.vrm.humanoid.getRawBoneNode("head").scale.x / av.brutos.head.x, perna = av.vrm.humanoid.getRawBoneNode("leftUpperLeg").scale.x / av.brutos.leftUpperLeg.x;
      const calca = av.texturaveis.get("Alpha_Body_MAT").materiais[0].map;
      const giro = av.ajusteQ.get("head"), mao = av.vrm.humanoid.getRawBoneNode("leftHand").getWorldPosition(new THREE.Vector3()), ombro = av.vrm.humanoid.getRawBoneNode("leftUpperArm").getWorldPosition(new THREE.Vector3());
      return { cabeca, perna, erguer: av.erguer, altura: r.altura, roupa: peca(juntas).malhas.every((m) => !m.visible), calca: !!(calca && calca.image && calca.image.width === 8), giro: !!giro, braco: ombro.y - mao.y };
    }, juntas);
    ok(Math.abs(visto.cabeca - 1.3) < 0.01 && Math.abs(visto.perna - 1.2) < 0.01 && visto.erguer > 0.05 && visto.altura > antesDoAjuste.altura * 1.4,
      `o tamanho (1,5×) e as proporções da Ana (cabeça 1,3×, pernas 1,2×, o quadril sobe) aparecem igual para a Bia (altura ${antesDoAjuste.altura.toFixed(2)} → ${visto.altura.toFixed(2)} m)`);
    ok(visto.roupa && visto.calca && visto.giro, "a peça que a Ana escondeu some, a textura que ela trocou aparece e a correção do osso da cabeça vale também para a Bia" + (visto.roupa && visto.calca && visto.giro ? "" : ` (${JSON.stringify(visto)})`));
    ok(visto.braco > 0.2 && visto.braco < 0.75, `os braços em descanso no ângulo que a Ana escolheu (mão ${visto.braco.toFixed(2)} m abaixo do ombro)`);
    await ana.ev((juntas) => { const p = window.Companhia.palco; p.definirAjuste(null); p.mostrarPeca(juntas, true); }, juntas);
    await bia.pagina.waitForFunction(() => { const r = [...window.Companhia.sala.remotos.values()][0]; return Math.abs(r.avatar.vrm.scene.scale.x - 1) < 0.01 && !r.aparencia.ocultas.length; }, null, { timeout: 30000 });
    ok(true, "e quando a Ana volta ao normal, a Bia vê voltar também");
    await ana.pagina.screenshot({ path: path.join(PASTA, "companhia-sala-ana.png") });
    await bia.pagina.screenshot({ path: path.join(PASTA, "companhia-sala-bia.png") });

    // ── o link só dá acesso à sala ──
    // (lendo o corpo de cada resposta: uma resposta não lida segura a conexão, e o Chrome só abre 6 por servidor —
    //  com várias presas, os pedidos da sala da Bia ficavam esperando e ela não via a Ana ao voltar)
    const acesso = await bia.ev(async (c) => {
      const st = async (u, o) => { const r = await fetch(u, o); await r.text().catch(() => ""); return r.status; };
      return { pastas: await st("/api/pastas?caminho=~"), estado: await st("/api/estado"), fechar: await st("/api/sala/" + c, { method: "DELETE" }), mapa: await st("/api/sala/" + c + "/mapa", { method: "PUT", body: "x" }) };
    }, codigo);
    ok(acesso.pastas === 401 && acesso.estado === 401 && acesso.fechar === 403 && acesso.mapa === 403, "com o link, a Bia não lê as pastas do aparelho, não troca o cenário nem fecha a sala da Ana");

    // ── a Ana muda as opções: privada, sem senha e sem bate-papo ──
    await ana.menu("Sala", "Opções da sala (pública, senha, pessoas, bate-papo)...");
    await ana.pagina.waitForSelector('.form-sala [data-publica="false"]');
    await ana.pagina.click('.form-sala [data-publica="false"]');
    await ana.pagina.check('.form-sala input[aria-label="Tirar a senha"]');
    await ana.pagina.uncheck('.form-sala input[aria-label="Bate-papo por texto"]');
    await ana.pagina.click('.lnux-dialogo footer button:text-is("Salvar")');
    await bia.pagina.waitForFunction(() => document.querySelector("#texto").disabled, null, { timeout: 20000 });
    const privada = await bia.ev(async (c) => {
      const falar = await fetch("/api/sala/" + c + "/falar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: window.Companhia.sala.eu.id, segredo: window.Companhia.sala.eu.segredo, texto: "oi" }) });
      await falar.text().catch(() => "");
      return { lista: (await (await fetch("/api/salas")).json()).salas.map((s) => s.codigo), falar: falar.status };
    }, codigo);
    ok(!privada.lista.includes(codigo) && privada.falar === 403 && (await ana.ev(() => !window.Companhia.sala.info.senha)),
      "a Ana deixa a sala privada (some da lista), tira a senha e desliga o bate-papo (a caixa de texto da Bia trava)");

    // ── sair e fechar ──
    // uma troca de estado que fica sem resposta (rede ruim) não trava a sala: sair cancela o que estava a caminho (antes,
    // ela segurava a sala "ocupada" e, ao entrar de novo, a Bia não via mais ninguém)
    const segurados = [];
    let segurar = 0; // quantas das próximas trocas ficam sem resposta (nunca respondem; as outras passam)
    await bia.pagina.route("**/api/sala/*/estado", (rota) => { if (segurar > 0) { segurar--; segurados.push(rota); return; } rota.continue().catch(() => {}); });
    const esperarSegurar = async (n) => { for (let i = 0; i < 1200 && segurados.length < n; i++) await bia.pagina.waitForTimeout(100); return segurados.length >= n; };
    segurar = 1;
    ok(await esperarSegurar(1), "uma troca de estado da Bia fica sem resposta (como numa rede ruim)");
    await bia.menu("Sala", "Sair da sala");
    // (sem placa de vídeo, como aqui nos testes, o quadro depois que um avatar sai da cena pode levar dezenas de segundos)
    await ana.pagina.waitForFunction(() => window.Companhia.sala.remotos.size === 0 && /Bia saiu/.test(document.querySelector("#mensagens").textContent), null, { timeout: 120000 });
    ok(await bia.ev(() => !window.Companhia.sala.dentro && location.hash === "#modo=jogar"), "a Bia sai da sala e a Ana é avisada (\"Bia saiu.\")");
    // pelo link (a sala agora é privada): ela aparece em destaque em cima da lista
    await bia.ev((c) => { window.Companhia.janelaSala(c); }, codigo); // (sem esperar a lista fechar)
    await bia.pagina.waitForSelector(`.salas-convite .cartao-sala[data-codigo="${codigo}"]`, { timeout: 30000 });
    ok(await bia.ev((c) => !document.querySelector(`#salas-lista .cartao-sala[data-codigo="${c}"]`), codigo), "pelo link, a sala privada aparece em destaque (\"A sala do seu link\"), fora da lista pública");
    // e logo ao entrar de novo, a primeira troca também fica sem resposta: a sala desiste dela e continua
    segurar = 1;
    await bia.pagina.click(`.salas-convite .cartao-sala[data-codigo="${codigo}"] .entrar`);
    const segurouNaVolta = await esperarSegurar(2);
    await bia.pagina.waitForFunction(() => window.Companhia.sala.dentro && window.Companhia.sala.remotos.size === 1, null, { timeout: 120000 });
    ok(segurouNaVolta, "a Bia entra de novo na sala e vê a Ana, mesmo com a troca da saída e a primeira da volta sem resposta (sair cancela; a sala desiste e tenta de novo)");
    await bia.pagina.unroute("**/api/sala/*/estado");
    // quem fecha a aba sai da sala na hora (o aviso de saída vai com keepalive; antes o navegador o cancelava e os outros
    // viam a personagem parada até o servidor desistir dela, aqui nos testes 240 s)
    const caio = await pessoa("Caio");
    await caio.pagina.goto(`${BASE}/apps/companhia/`);
    await caio.pagina.waitForSelector(".tela-inicio #inicio-sem-conta");
    await caio.pagina.click("#inicio-sem-conta");
    await caio.pagina.fill("#inicio-nome", "Caio");
    await caio.pagina.click("#inicio-jogar");
    await caio.pagina.waitForSelector('.webc-cartao[data-ir="sala"]', { timeout: 30000 });
    await caio.ev((c) => window.Companhia.salas.entrar(c, { nome: "Caio", personagem: "" }, ""), codigo);
    await ana.pagina.waitForFunction(() => window.Companhia.sala.remotos.size === 2, null, { timeout: 120000 });
    await caio.pagina.close({ runBeforeUnload: true });
    const caioSaiu = await ana.pagina.waitForFunction(() => window.Companhia.sala.remotos.size === 1 && /Caio saiu/.test(document.querySelector("#mensagens").textContent), null, { timeout: 60000 }).then(() => true, () => false);
    ok(caioSaiu, "o Caio entra e fecha a aba: a Ana vê que ele saiu logo (sem esperar o servidor desistir dele)");
    await ana.menu("Sala", "Fechar a sala para todos");
    await bia.pagina.waitForFunction(() => !window.Companhia.sala.dentro && /A sala foi fechada/.test(document.querySelector("#mensagens").textContent), null, { timeout: 120000 });
    ok((await bia.ev(async (c) => { const r = await fetch("/api/sala/" + c); await r.text().catch(() => ""); return r.status; }, codigo)) === 404, "a Ana fecha a sala: a Bia é avisada e o link deixa de valer");
    ok(consola.length === 0, "sem erros no console" + (consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    erros.push("exceção: " + e.message);
    console.log(e);
    for (const [n, x] of [["Ana", ana], ["Bia", bia]]) console.log(`  [${n}]`, await x.ev(() => ({ dentro: !!(window.Companhia.sala && window.Companhia.sala.dentro), ocupado: window.Companhia.sala && window.Companhia.sala.ocupado, falhas: window.Companhia.sala && window.Companhia.sala.falhas, hash: location.hash, msgs: document.querySelector("#mensagens").textContent.slice(-300), avisos: [...document.querySelectorAll(".lnux-aviso")].map((x) => x.textContent).join(" | "), dialogo: !!document.querySelector(".lnux-dialogo"), carregando: !!document.querySelector(".webc-carregando"), webc: C.webc.visivel })).catch((er) => er.message));
    console.log("  console:", consola.slice(0, 5));
    try { await ana.pagina.screenshot({ path: path.join(PASTA, "companhia-sala-erro-ana.png") }); await bia.pagina.screenshot({ path: path.join(PASTA, "companhia-sala-erro-bia.png") }); } catch (x) { /* nada */ }
  } finally {
    for (const n of navegadores) await n.close();
  }
  console.log(`\nCompanhia (salas): ${passos} ok, ${erros.length} com problema.`);
  if (erros.length) { console.log(erros.map((x) => "  - " + x).join("\n")); process.exit(1); }
})();
