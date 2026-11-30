/*
 * WEBC — a página IA do site: ver se há uma IA ligada e ligar uma (o Gemini tem chave grátis), no mesmo jeito das
 * páginas Conversão e Editor.
 *
 *   ┌ IA ─────────────────────────────────────────────────────────────┐
 *   │ ┌──────── a IA agora ──────────┐  ┌ conectar uma IA ─────────┐ │
 *   │ │ ✦ Google (Gemini) conectada  │  │ [Gemini] [OpenAI] [...]   │ │
 *   │ │   gemini-2.5-flash           │  │ 1. pegue a chave (grátis) │ │
 *   │ │ onde ela ajuda: chat bot,    │  │ 2. cole aqui [••••••]     │ │
 *   │ │ conversão (ossos, texturas)  │  │ [Conectar e testar]       │ │
 *   │ └──────────────────────────────┘  └───────────────────────────┘ │
 *   └──────────────────────────────────────────────────────────────────┘
 * Quem guarda a chave e faz os pedidos: js/ia.js (pelo ctx do app: estado, conectar, desligar, avancado, conversar).
 * Com a ponte local, a chave fica no servidor; sem ela, neste navegador.
 *
 * C.abrirPaginaIA(lugar, ctx) → {fechar}
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const { el } = LNUX;
  const t = (s, v) => C.t(s, v);

  /** O desenho da IA: uma estrela de quatro pontas (com duas menores), que brilha. */
  C.iconeIA = function (tam = 64) {
    const s = el("span", { class: "ia-estrela", "aria-hidden": "true" });
    s.innerHTML = `<svg viewBox="0 0 64 64" width="${tam}" height="${tam}" fill="currentColor"><path class="ia-estrela-grande" d="M28 6c2 12 6 18 20 22-14 4-18 10-20 22-2-12-6-18-20-22 14-4 18-10 20-22Z"/><path class="ia-estrela-p1" d="M50 4c.8 4.6 2.4 6.4 7 7.4-4.6 1-6.2 2.8-7 7.4-.8-4.6-2.4-6.4-7-7.4 4.6-1 6.2-2.8 7-7.4Z"/><path class="ia-estrela-p2" d="M50 40c.7 3.8 2 5.3 5.8 6.1-3.8.8-5.1 2.3-5.8 6.1-.7-3.8-2-5.3-5.8-6.1 3.8-.8 5.1-2.3 5.8-6.1Z"/></svg>`;
    return s;
  };
  // os que aparecem primeiro (o Gemini tem chave grátis); os outros ficam em "Outros provedores"
  const PRINCIPAIS = ["gemini", "openai", "anthropic", "groq", "openrouter", "ollama"];
  const CURTOS = { gemini: "Gemini", openai: "ChatGPT", anthropic: "Claude", groq: "Groq", openrouter: "OpenRouter", ollama: "Ollama (no aparelho)" };
  const curto = (p) => CURTOS[p.id] || p.nome.replace(/\s*\(.*\)$/, "");

  C.abrirPaginaIA = function (lugar, ctx) {
    const status = el("div", { class: "conversao-previa ia-status", "aria-live": "polite" });
    const lado = el("div", { class: "conversao-lado" });
    const caixa = el("section", { class: "webc-painel webc-loja conversao pagina-ia", "aria-label": t("IA") },
      el("header", { class: "webc-painel-topo" }, el("h1", { class: "webc-painel-titulo" }, t("IA"))),
      el("div", { class: "conversao-corpo" }, status, lado));
    lugar.append(caixa);
    let fechado = false, escolhido = "gemini";

    async function desenhar() {
      const e = await ctx.estado();
      if (fechado) return;
      if (e.ligado && e.provedor) escolhido = e.provedor;
      // ── a IA agora (o quadro colorido) ──
      status.classList.toggle("ligada", !!e.ligado);
      status.replaceChildren(el("div", { class: "ia-status-corpo" },
        C.iconeIA(clampTam()),
        el("b", { class: "ia-status-titulo" }, e.ligado ? t("{nome} conectada", { nome: e.nome }) : t("Nenhuma IA conectada")),
        el("span", { class: "ia-status-sub" }, e.ligado ? (e.modelo || t("modelo padrão do provedor")) : t("Sem IA, a personagem responde pelo motor local (frases prontas, 0 tokens).")),
        el("ul", { class: "ia-onde" },
          el("li", {}, el("b", {}, t("Chat bot")), " ", t("conversa com a personagem, lembra de você e reage aos toques.")),
          el("li", {}, el("b", {}, t("Conversão")), " ", t("descobre os ossos e as texturas quando o arquivo do avatar ou do mapa não diz."))),
        el("div", { class: "conversao-acoes" },
          ctx.conversar ? el("button", { type: "button", class: "lnux-botao ia-conversar", id: "ia-conversar", onclick: () => ctx.conversar() }, t("Conversar com a personagem")) : null,
          e.ligado ? el("button", { type: "button", class: "lnux-botao", id: "ia-desligar", onclick: async () => { await ctx.desligar(); desenhar(); } }, t("Desligar a IA")) : null)));
      // ── conectar (o painel preto) ──
      const info = e.provedores.find((p) => p.id === escolhido) || e.provedores[0];
      const chips = (lista) => lista.map((p) => el("button", { type: "button", class: "ia-chip" + (p.id === escolhido ? " escolhido" : "") + (p.tem ? " com-chave" : ""), "data-provedor": p.id,
        "aria-pressed": String(p.id === escolhido), onclick: () => { escolhido = p.id; desenhar(); } }, curto(p), p.id === "gemini" ? el("small", {}, t("grátis")) : null));
      const principais = PRINCIPAIS.map((id) => e.provedores.find((p) => p.id === id)).filter(Boolean), outros = e.provedores.filter((p) => !PRINCIPAIS.includes(p.id));
      const chave = el("input", { class: "lnux-entrada", id: "ia-chave", type: "password", autocomplete: "off", spellcheck: "false",
        placeholder: info.tem ? t("•••••• (guardada — deixe vazio para manter)") : info.chave === "nao" ? t("não precisa") : t("cole a chave aqui"), disabled: info.chave === "nao" });
      const resultado = el("p", { class: "ia-resultado", id: "ia-resultado", role: "status" });
      const conectar = el("button", { type: "button", class: "lnux-botao primario conversao-converter", id: "ia-conectar", onclick: async () => {
        conectar.disabled = true;
        resultado.className = "ia-resultado testando";
        resultado.textContent = t("Conectando e testando...");
        try {
          const r = await ctx.conectar(info.id, chave.value.trim());
          chave.value = "";
          await desenhar();
          const res = lado.querySelector("#ia-resultado");
          if (res) { res.className = "ia-resultado ok"; res.textContent = t("Funcionou ({modelo}): \"{texto}\"", { modelo: r.modelo || info.nome, texto: r.texto || "Oi!" }); }
        } catch (err) {
          resultado.className = "ia-resultado erro";
          resultado.textContent = t("Não funcionou: {erro}", { erro: (err && err.message) || String(err) });
          conectar.disabled = false;
        }
      } }, info.tem || info.chave === "nao" ? t("Usar e testar") : t("Conectar e testar"));
      lado.replaceChildren(el("div", { class: "conversao-painel ia-painel" },
        el("header", { class: "conversao-painel-topo" }, C.iconeIA(40), el("h2", {}, t("conectar uma IA"))),
        el("div", { class: "ia-chips", role: "group", "aria-label": t("Provedor") }, ...chips(principais)),
        outros.length ? el("details", { class: "ia-outros" }, el("summary", {}, t("Outros provedores")), el("div", { class: "ia-chips" }, ...chips(outros))) : null,
        el("div", { class: "conversao-linhas" },
          info.chave !== "nao" ? el("div", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, t("1. Pegue a chave")),
            info.site ? el("a", { class: "ia-link", href: info.site, target: "_blank", rel: "noopener noreferrer" }, t("Abrir a página de chaves do {nome} ↗", { nome: curto(info) }))
              : el("span", { class: "fraco" }, t("No site do provedor."))) : el("div", { class: "conversao-linha" }, el("span", {}, t("Roda no próprio aparelho: nada sai para a internet e não gasta créditos."))),
          el("label", { class: "conversao-linha" }, el("span", { class: "conversao-rotulo" }, info.chave !== "nao" ? t("2. Cole a chave") : t("Chave")), chave),
          el("div", { class: "conversao-linha ia-onde-fica" }, el("small", {}, e.ponte ? t("A chave fica guardada no servidor (a ponte faz os pedidos); ela não passa pelo navegador.") : t("A chave fica guardada só neste navegador e o pedido vai direto ao provedor.")))),
        conectar, resultado,
        el("button", { type: "button", class: "ia-avancado", onclick: () => ctx.avancado() }, t("Mais opções: modelo, endereço e rotas..."))));
    }
    const clampTam = () => (window.innerWidth < 700 ? 64 : 96);

    desenhar().catch(LNUX.erro);
    return { fechar() { fechado = true; } };
  };
})();
