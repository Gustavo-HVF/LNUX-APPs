// Teste do companheiro: o bot que anda no mapa com você (escolher, seguir, ficar, vir, ir, passear, pegar e trazer,
// jogar, animação, imitar, expressão, mandar embora). No Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_companheiro
//
// Não baixa nada: o mapa é o mundo do Unity montado aqui (companhia_arquivos.js: mundoUnityComFisica, com o chão de
// 20 × 20 m, uma parede, a caixa de pegar e a bola), o bot é o Y Bot e o movimento é um .bvh de teste.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { mundoUnityComFisica, bvhDeTeste } = require("./companhia_arquivos.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall|não tem esqueleto/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

(async () => {
  const { pacote } = mundoUnityComFisica();
  const navegador = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
  const contexto = await navegador.newContext({ viewport: { width: 1200, height: 800 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);
  const esperar = (ms) => pagina.waitForTimeout(ms);
  /** Espera uma condição sobre o companheiro (f recebe o bot e o mundo), até ms. Devolve se aconteceu. */
  const ate = (f, ms = 15000) => pagina.waitForFunction(`(${f})(window.Companhia.palco.mundo.companheiro, window.Companhia.palco.mundo)`, null, { timeout: ms, polling: 100 }).then(() => true, () => false);
  const onde = () => ev(() => { const m = window.Companhia.palco.mundo, b = m.companheiro, p = b.grupo.position, eu = m.palco.raiz.position;
    return { p: p.toArray().map((v) => +v.toFixed(2)), eu: eu.toArray().map((v) => +v.toFixed(2)), dist: +Math.hypot(p.x - eu.x, p.z - eu.z).toFixed(2), modo: b.modo, estado: b.estado, segurando: b.segurando }; });
  const porEu = (x, z, giro = 0) => ev(([x, z, giro]) => { const m = window.Companhia.palco.mundo; m.palco.raiz.position.set(x, 0, z); m.vel.set(0, 0, 0); m.cam.giro = giro; m.rumo = giro + Math.PI; }, [x, z, giro]);

  try {
    // ── entra numa sala e abre o mundo de teste ──
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}`);
    await pagina.waitForSelector(".tela-inicio #inicio-sem-conta", { timeout: 30000 });
    await pagina.click("#inicio-sem-conta");
    await pagina.fill("#inicio-nome", "Fabi");
    await pagina.click("#inicio-jogar");
    await pagina.waitForSelector('.webc-cartao[data-ir="sala"]', { timeout: 30000 });
    await ev(() => C.webc.ir("sala"));
    await pagina.waitForSelector(".salas #sala-criar", { timeout: 20000 });
    await pagina.click("#sala-criar");
    await pagina.waitForSelector('.lnux-dialogo input[aria-label="Nome da sala"]');
    await pagina.click('.lnux-dialogo footer button:text-is("Criar e entrar")');
    await pagina.waitForFunction(() => window.Companhia.sala && window.Companhia.sala.dentro && window.Companhia.palco.mundo.andando, null, { timeout: 90000 });
    await pagina.waitForSelector(".link-sala input");
    await pagina.click('.lnux-dialogo footer button:text-is("Fechar")');
    await esperar(600);
    await ev(async (b64) => {
      const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]);
      const arqs = await C.mapas.preparar(new Map([["mundo.unitypackage", blob]]));
      const r = await C.conversor.juntarGLB(arqs, { cena: C.unityCena.cenas(arqs)[0] });
      await window.Companhia.palco.mundo.abrirMapa(new Map([["mundo.glb", r.glb]]), { nome: "Mundo de teste" });
    }, pacote.toString("base64"));
    await porEu(0, 1, 0);
    await esperar(500);

    // ── chamar: N abre Opções › Companheiro; o Y Bot aparece do seu lado ──
    await pagina.keyboard.press("KeyN");
    await pagina.waitForSelector('.jogo-opcoes-lista[data-lista="companheiro"] #companheiro-chamar', { timeout: 10000 });
    await pagina.waitForFunction(() => { const s = document.querySelector("#companheiro-quem"); return s && [...s.options].some((o) => o.value === "ybot"); }, null, { timeout: 10000 });
    const vazio = await ev(() => ({ botao: !!document.querySelector("#jogo-companheiro"), ordens: !!document.querySelector("[data-ordem]") }));
    ok(vazio.botao && !vazio.ordens, "o botão do companheiro no canto; sem companheiro, as ordens não aparecem");
    await pagina.click("#companheiro-chamar");
    const chegou = await ate((b) => b.ativo && b.grupo.visible && !!b.av, 30000);
    await pagina.waitForSelector("[data-ordem=seguir]", { timeout: 10000 });
    let o = await onde();
    const info = await ev(() => { const b = window.Companhia.palco.mundo.companheiro; return { nome: b.cfg.nome, rotulo: !!(b.rotulo && b.rotulo.parent), altura: +b.altura.toFixed(2), salvo: JSON.parse(LNUX.preferencia.ler("companhia.companheiro", "{}")), outros: window.Companhia.palco.mundo.outros().some((x) => x.bot), estado: document.querySelector("#companheiro-estado").textContent }; });
    ok(chegou && o.dist < 2.5 && Math.abs(o.p[1]) < 0.06, `o Y Bot chega do seu lado, no chão (a ${o.dist} m, y ${o.p[1]})`);
    ok(info.nome === "Y Bot" && info.rotulo && info.altura > 1 && info.salvo.ligado && info.salvo.id === "ybot", `o nome em cima da cabeça, a altura (${info.altura} m) e a escolha guardada`);
    ok(info.outros && /seguindo você/.test(info.estado), `ele ocupa lugar (ninguém atravessa) e a janela diz o que ele faz: "${info.estado}"`);
    await pagina.keyboard.press("Escape");
    await esperar(300);

    // ── seguir: você anda, ele vem atrás ──
    const antes = o.p;
    // (o Chromium do teste desenha poucos quadros por segundo: você "anda" de uma vez, 4 m para trás)
    await porEu(0, -3, 0);
    const seguiu = await ate((b, m) => Math.hypot(b.grupo.position.x - m.palco.raiz.position.x, b.grupo.position.z - m.palco.raiz.position.z) < 2.6 && b.estado === "parado", 30000);
    o = await onde();
    ok(seguiu && Math.hypot(o.p[0] - antes[0], o.p[2] - antes[2]) > 2.5 && Math.abs(o.eu[2] - 1) > 3, `seguir: você andou (z ${o.eu[2]}), ele veio atrás e parou perto (a ${o.dist} m)`);
    const rosto = await ev(() => { const b = window.Companhia.palco.mundo.companheiro, eu = window.Companhia.palco.mundo.palco.raiz.position, p = b.grupo.position; const d = Math.atan2(eu.x - p.x, eu.z - p.z) - b.rumo; return Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); });
    ok(rosto < 0.6, `parado, ele vira para você (${rosto.toFixed(2)} rad de diferença)`);

    // ── ficar: você vai longe, ele fica ──
    await ev(() => window.Companhia.palco.mundo.companheiro.ordem("ficar"));
    const ficou = (await onde()).p;
    await porEu(5, -6, 0);
    await esperar(2000);
    o = await onde();
    ok(Math.hypot(o.p[0] - ficou[0], o.p[2] - ficou[2]) < 0.15 && o.modo === "ficar", `ficar aqui: você foi para longe e ele ficou (mexeu ${Math.hypot(o.p[0] - ficou[0], o.p[2] - ficou[2]).toFixed(2)} m)`);

    // ── vir até mim ──
    await ev(() => window.Companhia.palco.mundo.companheiro.ordem("vir"));
    const veio = await ate((b) => b.modo === "ficar", 40000);
    o = await onde();
    ok(veio && o.dist < 2.2, `vir até mim: chegou (a ${o.dist} m) e espera`);

    // ── ir até um lugar ──
    await ev(() => window.Companhia.palco.mundo.companheiro.ordem("ir", new THREE.Vector3(-4, 0, 3)));
    const foi = await ate((b) => b.modo === "ficar", 40000);
    o = await onde();
    ok(foi && Math.hypot(o.p[0] + 4, o.p[2] - 3) < 0.6, `ir até lá: chegou em ${JSON.stringify(o.p)} (pedido -4, 0, 3)`);
    // ir até o outro lado da parede: desvia (ou desiste), mas não atravessa
    const dentro = await ev(async () => {
      const b = window.Companhia.palco.mundo.companheiro;
      b.grupo.position.set(0, 0, 4.5); b.vel.set(0, 0, 0);
      b.ordem("ir", new THREE.Vector3(0, 0, 8));
      let atravessou = 0;
      for (let i = 0; i < 150; i++) { await new Promise((r) => setTimeout(r, 100)); const p = b.grupo.position; if (Math.abs(p.x) < 2.9 && p.z > 5.95 && p.z < 6.05) atravessou++; }
      return { atravessou, p: b.grupo.position.toArray().map((v) => +v.toFixed(2)), modo: b.modo };
    });
    ok(dentro.atravessou === 0, `não atravessa a parede: contorna ou desiste (terminou em ${JSON.stringify(dentro.p)}, ${dentro.modo})`);

    // ── passear ──
    await ev(() => { const b = window.Companhia.palco.mundo.companheiro; b.grupo.position.set(-3, 0, -2); b.vel.set(0, 0, 0); b.ordem("passear"); });
    const passeou = await ev(async () => {
      const b = window.Companhia.palco.mundo.companheiro, inicio = b.grupo.position.clone();
      let longe = 0;
      for (let i = 0; i < 120; i++) { await new Promise((r) => setTimeout(r, 100)); longe = Math.max(longe, b.grupo.position.distanceTo(inicio)); }
      return { longe: +longe.toFixed(2), casa: b.grupo.position.distanceTo(inicio) };
    });
    ok(passeou.longe > 1 && passeou.casa < 6, `passear: anda por perto (até ${passeou.longe} m da casa)`);

    // ── pegar e trazer a caixa ──
    await porEu(2, 3, 0);
    await ev(() => { const b = window.Companhia.palco.mundo.companheiro; b.grupo.position.set(1, 0, 1.5); b.vel.set(0, 0, 0); b.ordem("seguir"); });
    const caixa = await ev(() => { const f = window.Companhia.palco.mundo.fisica, c = f.corpos.find((x) => x.pegavel); window.__caixa = c; return c && c.id; });
    await ev(() => window.Companhia.palco.mundo.companheiro.ordem("pegar", window.__caixa));
    const pegou = await ate((b) => b.segurando && window.__caixa.dono === b, 30000);
    await esperar(1200); // (a caixa vai até a mão em alguns quadros)
    const naMao = await ev(() => { const b = window.Companhia.palco.mundo.companheiro, f = window.Companhia.palco.mundo.fisica, v = new THREE.Vector3(), m = new THREE.Vector3(); f.centroDe(window.__caixa, v); b.av.vrm.humanoid.getRawBoneNode("rightHand").getWorldPosition(m); return { mao: +v.distanceTo(m).toFixed(2), sala: (f.paraSala() || []).some((x) => x[0] === window.__caixa.id), pegavel: f.maisPerto() !== window.__caixa }; });
    ok(pegou && naMao.mao < 0.45, `pegar: foi até a caixa (${caixa}) e pegou (na mão dele, a ${naMao.mao} m)`);
    ok(naMao.sala && naMao.pegavel, "na mão dele, a sala vê a caixa ir junto e você não pega da mão dele");
    const trouxe = await ate((b) => !b.segurando && b.modo === "seguir", 30000);
    await pagina.waitForFunction(() => window.__caixa.dormindo || window.__caixa.vel.length() < 0.05, null, { timeout: 15000 }).catch(() => {});
    const entregue = await ev(() => { const f = window.Companhia.palco.mundo.fisica, v = new THREE.Vector3(); f.centroDe(window.__caixa, v); const eu = window.Companhia.palco.mundo.palco.raiz.position; return { dist: +Math.hypot(v.x - eu.x, v.z - eu.z).toFixed(2), y: +v.y.toFixed(2) }; });
    ok(trouxe && entregue.dist < 2.2 && entregue.y < 0.6, `trazer: entregou na sua frente (a caixa caiu a ${entregue.dist} m de você, no chão: y ${entregue.y})`);
    // buscar e jogar: de longe, ele joga para você
    await ev(() => { const f = window.Companhia.palco.mundo.fisica; f.porCentro(window.__caixa, new THREE.Vector3(-5, 0.2, -4)); window.__caixa.vel.set(0, 0, 0); window.__caixa.dormindo = true; });
    await ev(() => window.Companhia.palco.mundo.companheiro.ordem("jogar", window.__caixa));
    const jogou = await ate((b) => b.segurando, 40000) && await ate((b) => !b.segurando, 30000);
    const ondeJogou = await ev(() => { const b = window.Companhia.palco.mundo.companheiro, eu = window.Companhia.palco.mundo.palco.raiz.position, p = b.grupo.position; return { bot: +Math.hypot(p.x - eu.x, p.z - eu.z).toFixed(2), voando: window.__caixa.vel.length() }; });
    await pagina.waitForFunction(() => window.__caixa.dormindo || window.__caixa.vel.length() < 0.05, null, { timeout: 15000 }).catch(() => {});
    const caiu = await ev(() => { const f = window.Companhia.palco.mundo.fisica, v = new THREE.Vector3(); f.centroDe(window.__caixa, v); const eu = window.Companhia.palco.mundo.palco.raiz.position; return { dist: +Math.hypot(v.x - eu.x, v.z - eu.z).toFixed(2), naMao: f.segurando === window.__caixa }; });
    ok(jogou && ondeJogou.bot > 1.8 && caiu.naMao, `jogar para mim: buscou, jogou de ${ondeJogou.bot} m e você pegou no ar (na sua mão: ${caiu.naMao}, a ${caiu.dist} m)`);
    await ev(() => window.Companhia.palco.mundo.fisica.soltar(0));

    // ── animação: um movimento dos seus pacotes ──
    const id = await ev(async (bvh) => { const r = await C.movimentos.importar(new Map([["Levantar o braço.bvh", new Blob([bvh])]])); return r.novos[0].id; }, bvhDeTeste());
    await ev(() => window.Companhia.palco.mundo.companheiro.ordem("ficar"));
    await pagina.keyboard.press("KeyN");
    await pagina.waitForFunction((id) => { const s = document.querySelector("#companheiro-animacao"); return s && [...s.options].some((o) => o.value === id); }, id, { timeout: 10000 });
    const bracoAntes = await ev(() => window.Companhia.palco.mundo.companheiro.av.nos.leftUpperArm.quaternion.toArray());
    await pagina.selectOption("#companheiro-animacao", id);
    await pagina.click("#companheiro-tocar");
    await ate((b) => b.anim && b.anim.peso > 0.95, 10000);
    await esperar(300);
    const anim = await ev(() => { const b = window.Companhia.palco.mundo.companheiro; return { info: b.animacao, peso: b.anim.peso, braco: b.av.nos.leftUpperArm.quaternion.toArray(), nota: (document.querySelector('[data-lista="companheiro"]') || {}).textContent || "" }; });
    const mexeu = anim.braco.reduce((s, v, i) => s + Math.abs(v - bracoAntes[i]), 0);
    ok(anim.info && anim.info.id === id && anim.peso > 0.5 && mexeu > 0.05 && /Tocando: Levantar o braço/.test(anim.nota), `a animação: "${anim.info && anim.info.nome}" toca no corpo dele (o braço mexeu ${mexeu.toFixed(2)}; peso ${anim.peso.toFixed(2)}; ${/Tocando: [^.]*/.exec(anim.nota) || "sem nota"})`);
    await pagina.click('[data-ordem="seguir"]');
    await pagina.keyboard.press("Escape");
    await porEu(-3, -6, 0);
    const parou = !(await ate((b) => !b.animacao, 15000));
    ok(!parou, "andar tira a animação dele (como a sua)");
    // imitar: você toca uma ação, ele toca junto
    const imitou = await ev(async (id) => {
      const p = window.Companhia.palco, b = p.mundo.companheiro;
      b.cfg.imitar = true; b.ordem("ficar");
      p.mundo.palco.raiz.position.copy(b.grupo.position).x += 1.5;
      const clip = await C.movimentos.clip(id);
      p.tocarMovimento(clip, { repetir: true, info: { tipo: "acao", id, nome: "x" } });
      p.definirEmocao ? p.definirEmocao("feliz") : (p.emocao = "feliz");
      for (let i = 0; i < 50 && !(b.animacao && b.animacao.id === id); i++) await new Promise((r) => setTimeout(r, 100));
      const junto = { anim: b.animacao && b.animacao.id, emocao: b.emocao };
      p.pararMovimento(0.2);
      for (let i = 0; i < 50 && b.animacao; i++) await new Promise((r) => setTimeout(r, 100));
      const depois = b.animacao;
      b.cfg.imitar = false;
      return { ...junto, depois: !!depois };
    }, id);
    ok(imitou.anim === id && imitou.emocao === "feliz" && !imitou.depois, `imitar: a mesma ação e a mesma expressão que você (e para quando você para)`);
    // expressão
    const expr = await ev(() => { const b = window.Companhia.palco.mundo.companheiro; b.emocao = "neutra"; b.expressar("brava"); return b.emocao; });
    ok(expr === "brava", "a expressão dele (brava)");

    // ── pelos botões da janela: ficar e passear; mandar embora ──
    await pagina.keyboard.press("KeyN");
    await pagina.waitForSelector('[data-ordem="ficar"]');
    await pagina.click('[data-ordem="passear"]');
    await esperar(300);
    const peloBotao = await ev(() => ({ modo: window.Companhia.palco.mundo.companheiro.modo, marcado: document.querySelector('[data-ordem="passear"]').getAttribute("aria-pressed") }));
    ok(peloBotao.modo === "passear" && peloBotao.marcado === "true", "os botões da janela dão as ordens (Passear fica marcado)");
    await pagina.screenshot({ path: path.join(PASTA, "companhia-companheiro.png") });
    await pagina.click("#companheiro-embora");
    await esperar(300);
    const foiEmbora = await ev(() => { const m = window.Companhia.palco.mundo, b = m.companheiro; return { ativo: b.ativo, visivel: b.grupo.visible, outros: m.outros().some((x) => x.bot), salvo: JSON.parse(LNUX.preferencia.ler("companhia.companheiro", "{}")).ligado, chamar: !!document.querySelector("#companheiro-chamar") }; });
    ok(!foiEmbora.ativo && !foiEmbora.visivel && !foiEmbora.outros && foiEmbora.salvo === false && foiEmbora.chamar, "mandar embora: ele some (e não ocupa mais lugar)");
    ok(consola.length === 0, "sem erros no console" + (consola.length ? ": " + consola.slice(0, 3).join(" | ") : ""));
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log("  ✖ " + (e && e.stack || e));
    try { await pagina.screenshot({ path: path.join(PASTA, "companhia-companheiro-erro.png") }); } catch (x) { /* nada */ }
  } finally {
    await navegador.close();
  }
  console.log(`\nCompanhia (companheiro): ${passos} ok, ${erros.length} com problema.`);
  process.exit(erros.length ? 1 : 0);
})();
