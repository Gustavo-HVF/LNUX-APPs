/*
 * WEBC — os EFEITOS de shader aplicados numa personagem já pronta (no Editor de personagem, peça por peça).
 *
 * Quando o código do shader do Unity não roda (js/shader-unity.js), o que dá para fazer é desenhar o mesmo jeito com o
 * que o three.js tem; "unity:chave|efeito" roda o código traduzido e, se ele não compilar, fica o efeito.
 * Cada efeito troca o material de um pedaço (as texturas e a cor de antes continuam) e pode ser desfeito:
 *   desenho     sombra em degraus, como os shaders de anime (lilToon, Poiyomi, UTS)
 *   contorno    desenho com a linha preta em volta (o "outline")
 *   realista    luz de verdade (como o Standard)
 *   semluz      a cor chapada, sem sombra (Unlit)
 *   latex       brilhante, com reflexo e verniz por cima (como o Instant Latex)
 *   cristal     transparente, com refração e o arco-íris na superfície (como o Crystal Shader)
 *   fantasma    transparente, desbotado, com a borda acesa (como o Ghost Shader)
 *   olhos       o brilho que pulsa e muda de cor (como os olhos Audiowave)
 *   brilho      acende sozinho (neon)
 * A escolha fica na roupa (roupa.shaders: {material ou peça: efeito}) e vai para a sala junto da aparência.
 *
 * C.efeitos = {LISTA, aplicar(cena, alvo, id), voltar(cena, alvo), efeitoDaBiblioteca(registro)}
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});

  const LISTA = [
    ["", "O do arquivo"], ["desenho", "Desenho (toon, como lilToon e Poiyomi)"], ["contorno", "Desenho com contorno"], ["realista", "Realista"],
    ["semluz", "Sem luz (cor chapada)"], ["latex", "Látex (brilhante)"], ["cristal", "Cristal (transparente, arco-íris)"], ["fantasma", "Fantasma (transparente, borda acesa)"],
    ["olhos", "Olhos que brilham (pulsando)"], ["brilho", "Brilho próprio (neon)"],
  ];
  /** O efeito de um shader da biblioteca (js/shaders.js): o efeito dele, ou pela família. */
  function efeitoDaBiblioteca(reg) {
    if (!reg) return "";
    if (reg.efeito) return reg.efeito;
    if (reg.familia === "toon") return /outline|_o\b|contorno/i.test(reg.nome + " " + (reg.arquivo || "")) ? "contorno" : "desenho";
    return { pbr: "realista", unlit: "semluz" }[reg.familia] || "";
  }

  // ── o que os efeitos usam ─────────────────────────────────────────────

  let degraus = null, ambiente = null;
  /** Os degraus da sombra de desenho (3 tons). */
  function texturaDeDegraus() {
    if (degraus) return degraus;
    const T = window.THREE;
    degraus = new T.DataTexture(new Uint8Array([90, 90, 90, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat);
    degraus.minFilter = degraus.magFilter = T.NearestFilter;
    degraus.needsUpdate = true;
    return degraus;
  }
  /** Um "estúdio" para os reflexos (látex e cristal): o céu claro, o chão escuro e duas luzes. */
  function ambienteDeReflexo() {
    if (ambiente) return ambiente;
    const T = window.THREE, cv = document.createElement("canvas");
    cv.width = 256; cv.height = 128;
    const g = cv.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, "#ffffff"); grad.addColorStop(0.45, "#c9d3e6"); grad.addColorStop(0.55, "#3a3f4a"); grad.addColorStop(1, "#101216");
    g.fillStyle = grad; g.fillRect(0, 0, 256, 128);
    g.fillStyle = "rgba(255,255,255,0.95)"; g.fillRect(40, 18, 46, 26); g.fillRect(170, 26, 30, 18); // as "janelas" que viram o brilho
    ambiente = new T.CanvasTexture(cv);
    ambiente.mapping = T.EquirectangularReflectionMapping;
    ambiente.colorSpace = T.SRGBColorSpace;
    return ambiente;
  }
  // os materiais que mudam com o tempo (olhos): um relógio só para todos
  const animados = new Set();
  let relogio = 0;
  function animar() {
    if (relogio) return;
    const passo = (agora) => {
      if (!animados.size) { relogio = 0; return; }
      const t = agora / 1000;
      for (const m of animados) {
        m.emissiveIntensity = 0.55 + 0.45 * Math.sin(t * 3.2);
        m.emissive.setHSL((t * 0.08) % 1, 0.85, 0.6);
      }
      relogio = requestAnimationFrame(passo);
    };
    relogio = requestAnimationFrame(passo);
  }

  /** O que o material de antes tinha: a textura, a cor, o relevo, a transparência e os lados. */
  function base(m) {
    const T = window.THREE;
    return { map: m.map || null, normalMap: m.normalMap || null, color: m.color ? m.color.clone() : new T.Color(1, 1, 1), alphaTest: m.alphaTest || 0,
      transparent: !!m.transparent, opacity: m.opacity ?? 1, side: m.side ?? T.FrontSide, name: (m.name || "Material") + " (efeito)" };
  }
  /** O material novo de um efeito, a partir do de antes. */
  function criar(id, m) {
    const T = window.THREE, b = base(m);
    // um shader da biblioteca com o código: roda de verdade (js/shader-unity.js); se não der, o efeito parecido
    if (String(id).startsWith("unity:")) {
      const [chave, reserva] = id.slice(6).split("|");
      const real = C.shaderUnity && C.shaderUnity.criar(chave, m);
      return real || (reserva ? criar(reserva, m) : null);
    }
    const comum = { map: b.map, color: b.color, alphaTest: b.alphaTest, side: b.side, name: b.name };
    switch (id) {
      case "desenho": case "contorno":
        return new T.MeshToonMaterial({ ...comum, normalMap: b.normalMap, gradientMap: texturaDeDegraus(), transparent: b.transparent, opacity: b.opacity });
      case "realista":
        return new T.MeshStandardMaterial({ ...comum, normalMap: b.normalMap, roughness: 0.55, metalness: 0, transparent: b.transparent, opacity: b.opacity });
      case "semluz":
        return new T.MeshBasicMaterial({ ...comum, transparent: b.transparent, opacity: b.opacity });
      case "latex":
        return new T.MeshPhysicalMaterial({ ...comum, normalMap: b.normalMap, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 1,
          envMap: ambienteDeReflexo(), envMapIntensity: 1.3, transparent: b.transparent, opacity: b.opacity });
      case "cristal":
        return new T.MeshPhysicalMaterial({ ...comum, normalMap: b.normalMap, roughness: 0.04, metalness: 0.05, transmission: 0.92, thickness: 0.4, ior: 1.55,
          iridescence: 1, iridescenceIOR: 1.3, iridescenceThicknessRange: [120, 480], envMap: ambienteDeReflexo(), envMapIntensity: 1.4, side: T.DoubleSide });
      case "fantasma": {
        const f = new T.MeshStandardMaterial({ ...comum, transparent: true, opacity: 0.38, depthWrite: false, roughness: 1, metalness: 0, emissive: new T.Color(0.55, 0.85, 1) });
        // a borda acesa (fresnel) e a cor desbotada, no próprio shader do three.js
        f.onBeforeCompile = (sh) => {
          sh.fragmentShader = sh.fragmentShader
            .replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114))), 0.6);")
            .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n  { float borda = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.2);\n    totalEmissiveRadiance *= borda * 1.6; diffuseColor.a = mix(diffuseColor.a, 1.0, borda * 0.85); }");
        };
        f.customProgramCacheKey = () => "webc-fantasma";
        return f;
      }
      case "olhos": {
        const o = new T.MeshStandardMaterial({ ...comum, normalMap: b.normalMap, roughness: 0.4, metalness: 0, emissiveMap: b.map, emissive: new T.Color(1, 1, 1), emissiveIntensity: 0.8,
          transparent: b.transparent, opacity: b.opacity });
        animados.add(o); animar();
        return o;
      }
      case "brilho":
        return new T.MeshStandardMaterial({ ...comum, roughness: 0.6, metalness: 0, emissiveMap: b.map, emissive: b.map ? new T.Color(1, 1, 1) : b.color.clone(), emissiveIntensity: 1.2,
          transparent: b.transparent, opacity: b.opacity });
      default: return null;
    }
  }
  /** O contorno (outline): uma cópia da malha, um pouco "inchada", só com as costas desenhadas, em preto. */
  function contornoDe(malha) {
    const T = window.THREE;
    const mat = new T.MeshBasicMaterial({ color: 0x15121a, side: T.BackSide });
    mat.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  transformed += normalize(normal) * 0.0022;");
    };
    mat.customProgramCacheKey = () => "webc-contorno";
    let c;
    if (malha.isSkinnedMesh) { c = new T.SkinnedMesh(malha.geometry, mat); c.bind(malha.skeleton, malha.bindMatrix); }
    else c = new T.Mesh(malha.geometry, mat);
    if (malha.morphTargetInfluences) { c.morphTargetInfluences = malha.morphTargetInfluences; c.morphTargetDictionary = malha.morphTargetDictionary; }
    c.name = "webc-contorno";
    c.frustumCulled = false;
    c.userData.webcContorno = true;
    c.raycast = () => {};
    return c;
  }

  // ── aplicar e voltar ────────────────────────────────────────────────────

  const ORIGINAL = "webcOriginal"; // (no userData da malha: os materiais de antes)
  /**
   * Aplica um efeito num alvo ({nome, materiais}: uma peça ou um material, como C.texturaveisDoModelo dá).
   * cena: onde procurar as malhas que usam esses materiais. id "" volta ao do arquivo.
   */
  function aplicar(cena, alvo, id) {
    if (!cena || !alvo) return false;
    voltar(cena, alvo);
    if (!id) return true;
    const alvos = new Set(alvo.materiais || []);
    let mudou = false;
    cena.traverse((o) => {
      if (!o.isMesh || o.userData.webcContorno) return;
      const lista = Array.isArray(o.material) ? o.material : [o.material];
      if (!lista.some((m) => alvos.has(m) || (m && m.userData && alvos.has(m.userData.webcDe)))) return;
      if (!o.userData[ORIGINAL]) o.userData[ORIGINAL] = Array.isArray(o.material) ? [...o.material] : o.material;
      const novos = lista.map((m) => {
        if (!alvos.has(m)) return m;
        if (m.isOutline || (m.userData && m.userData.isOutline)) return m; // (o contorno do MToon fica)
        const n = criar(id, m);
        if (!n) return m;
        n.userData.webcDe = m;
        n.userData.webcEfeito = id;
        return n;
      });
      o.material = Array.isArray(o.material) ? novos : novos[0];
      if (id === "contorno" && !o.children.some((c) => c.userData.webcContorno) && !lista.some((m) => m.transparent)) o.add(contornoDe(o));
      mudou = true;
    });
    return mudou;
  }
  /** Desfaz o efeito de um alvo (volta os materiais do arquivo). */
  function voltar(cena, alvo) {
    if (!cena || !alvo) return;
    const alvos = new Set(alvo.materiais || []);
    cena.traverse((o) => {
      if (!o.isMesh || !o.userData[ORIGINAL]) return;
      const orig = o.userData[ORIGINAL], lista = Array.isArray(orig) ? orig : [orig];
      if (!lista.some((m) => alvos.has(m))) return;
      const atual = Array.isArray(o.material) ? o.material : [o.material];
      const volta = atual.map((m, i) => (m && m.userData && alvos.has(m.userData.webcDe) ? (animados.delete(m), m.dispose(), lista[i]) : m));
      o.material = Array.isArray(o.material) ? volta : volta[0];
      if (volta.every((m, i) => m === lista[i])) delete o.userData[ORIGINAL];
      for (const c of [...o.children]) if (c.userData.webcContorno && !atual.some((m) => m && m.userData && m.userData.webcEfeito === "contorno" && !alvos.has(m.userData.webcDe))) { o.remove(c); c.material.dispose(); }
    });
  }
  /** Aplica a lista guardada ({alvo: efeito}) num modelo. texturaveis: Map nome → alvo. */
  /** Antes de aplicar: traduz os shaders da biblioteca que forem rodar de verdade. */
  async function preparar(escolhas) { if (C.shaderUnity) await C.shaderUnity.preparar(Object.values(escolhas || {})); }
  function aplicarTodos(cena, texturaveis, escolhas) {
    for (const [nome, id] of Object.entries(escolhas || {})) { const a = texturaveis && texturaveis.get(nome); if (a && id) aplicar(cena, a, id); }
  }

  C.efeitos = { LISTA, aplicar, voltar, aplicarTodos, preparar, efeitoDaBiblioteca };
})();
