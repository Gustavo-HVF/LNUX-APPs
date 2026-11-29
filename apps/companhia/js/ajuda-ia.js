/*
 * WEBC — a ajuda da IA no conversor (Gemini, ou a IA que a pessoa configurou em IA › Provedores).
 *
 * Quando o arquivo não diz uma coisa e as regras do conversor não acham, a IA dá um palpite. Só vão NOMES (dos ossos,
 * dos materiais e das imagens) — nunca o modelo, as texturas ou a imagem do mapa — e a resposta é conferida antes de
 * ser usada (só valem nomes que existem no arquivo). A pessoa liga ou desliga na página Conversão.
 *   - ossos: qual osso do arquivo é cada osso de pessoa (quadril, coluna, braços...), quando o esqueleto não foi
 *     reconhecido. O palpite preenche a janela "Escolher os ossos", que a pessoa confere antes de converter;
 *   - texturas: qual imagem do pacote é a cor de cada material que ficou sem textura (avatares e mapas).
 * A chave: a mesma da conversa (com a ponte, fica no aparelho e a ponte faz o pedido; sem ela, no navegador).
 *
 * C.ajudaIA = { disponivel(), qual(), ossos(lista, palpite), texturas(materiais, imagens) }
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const OSSOS = ["hips", "spine", "chest", "upperChest", "neck", "head", "leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand", "rightShoulder", "rightUpperArm", "rightLowerArm", "rightHand",
    "leftUpperLeg", "leftLowerLeg", "leftFoot", "leftToes", "rightUpperLeg", "rightLowerLeg", "rightFoot", "rightToes", "leftEye", "rightEye"];

  /** O provedor a usar: o Gemini, se tiver chave; senão a rota "pensar" (ou a padrão) da conversa. null se não há IA. */
  function rota() {
    if (!C.ia) return null;
    C.ia.carregar();
    try { if (C.ia.temChave("gemini")) return { provedor: "gemini", modelo: C.ia.provedor("gemini").modelo || "" }; } catch (e) { /* sem chave */ }
    if (!C.ia.configurada()) return null;
    const r = C.ia.rotear("pensar", 0, "x".repeat(400));
    return r && r.provedor ? { provedor: r.provedor, modelo: r.modelo || "" } : null;
  }
  /** Pergunta e devolve o JSON da resposta (o primeiro {...} do texto). */
  async function perguntarJSON(sistema, pedido, maxTokens = 1500) {
    const r = rota();
    if (!r) throw new Error(C.t("Nenhuma IA configurada (IA › Provedores: o Gemini ou outra)."));
    const resp = await C.ia.conversar({ provedor: r.provedor, modelo: r.modelo, sistema, mensagens: [{ papel: "eu", texto: pedido }], maxTokens, temperatura: 0 });
    const t = String(resp.texto || ""), i = t.indexOf("{"), f = t.lastIndexOf("}");
    if (i < 0 || f <= i) throw new Error(C.t("A IA não respondeu no formato esperado."));
    return JSON.parse(t.slice(i, f + 1));
  }

  C.ajudaIA = {
    disponivel: () => !!rota(),
    /** O nome do provedor que vai ser usado (para mostrar na tela). */
    qual() { const r = rota(); return r ? C.ia.provedor(r.provedor).nome : null; },
    /**
     * Os ossos de pessoa. lista: [{nome, pai}] (os ossos do arquivo); palpite: {ossoVRM: nome} (o que já foi
     * reconhecido). Devolve {ossoVRM: nome} só com nomes que existem na lista.
     */
    async ossos(lista, palpite = {}) {
      const nomes = new Set(lista.map((o) => o.nome));
      const arvore = lista.slice(0, 400).map((o) => `${o.nome}${o.pai ? " <- " + o.pai : ""}`).join("\n");
      const j = await perguntarJSON(
        "Você mapeia esqueletos de personagens 3D para os ossos humanoides do VRM. Responda SÓ um objeto JSON {\"ossoVRM\": \"nome exato do osso do arquivo\"}, " +
        "usando apenas nomes que aparecem na lista. Ossos VRM possíveis: " + OSSOS.join(", ") + ". Esquerda (left) é a esquerda da personagem. Omita o que não tiver certeza.",
        `Ossos do arquivo (osso <- pai):\n${arvore}\n\nJá reconhecidos: ${JSON.stringify(palpite)}\nComplete e corrija o mapeamento.`);
      const saida = {};
      for (const [k, v] of Object.entries(j || {})) if (OSSOS.includes(k) && typeof v === "string" && nomes.has(v)) saida[k] = v;
      return saida;
    },
    /**
     * A textura de cor de cada material sem textura. materiais: [nome]; imagens: [caminho]. Devolve {material: caminho}
     * só com materiais e imagens que existem.
     */
    async texturas(materiais, imagens) {
      if (!materiais.length || !imagens.length) return {};
      const porNome = new Map(imagens.map((c) => [c.split("/").pop(), c]));
      const j = await perguntarJSON(
        "Você liga materiais de modelos 3D às imagens de textura de cor (albedo/base color/diffuse) de um pacote. Responda SÓ um objeto JSON " +
        "{\"nome do material\": \"nome do arquivo de imagem\"}. Não use imagens de relevo (normal), máscara, rugosidade, metal, emissão ou matcap. Omita o que não tiver certeza.",
        `Materiais sem textura:\n${materiais.slice(0, 200).join("\n")}\n\nImagens do pacote:\n${[...porNome.keys()].slice(0, 600).join("\n")}`);
      const saida = {};
      for (const [m, img] of Object.entries(j || {})) if (materiais.includes(m) && typeof img === "string" && porNome.has(img.split("/").pop())) saida[m] = porNome.get(img.split("/").pop());
      return saida;
    },
  };
})();
