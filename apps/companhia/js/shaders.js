/*
 * Companhia — os shaders do Unity nos avatares convertidos.
 *
 * Na conversão para VRM, o código do shader do Unity (HLSL/CG) não vai junto (no Editor, js/shader-unity.js roda ele
 * traduzido). O que dá para levar é o que ele quer dizer: cada material (.mat)
 * aponta para um shader (m_Shader, pelo guid) e guarda os valores dele (cores, números, texturas). Aqui:
 *   - o shader é reconhecido pelo nome ("Shader \"...\"" no .shader, que vem no pacote do avatar ou na biblioteca
 *     carregada pela pessoa) e ganha uma família:
 *       · desenho (toon): Poiyomi, lilToon, UTS (Unity-Chan), Sunao, Arktoon, MToon, VRChat Toon Lit, Rero com rampa...
 *       · realista (PBR): Standard, Rero Standard, URP/HDRP Lit, Autodesk Interactive...
 *       · sem luz (unlit): Unlit/*, VRChat Mobile Unlit...
 *   - os valores do material viram o material do WEBC:
 *       · desenho → MToon (o das personagens VRoid): a cor da sombra (_ShadowColor, _1st_ShadeColor...), o brilho na
 *         borda (rim: _RimLightColor/_RimColor e a largura), o contorno (outline: largura e cor), o relevo (normal map)
 *         e o brilho próprio (emissão);
 *       · realista → o material padrão do glTF: metal (_Metallic), rugosidade (1 − _Glossiness), relevo, emissão;
 *       · sem luz → MToon sem sombra (a cor fica igual com qualquer luz).
 *   - a biblioteca: a pessoa carrega shaders (.shader, ou o .unitypackage deles) em Personagem › Shaders do Unity. Eles
 *     ficam guardados no aparelho (só o nome, o guid, a família e a lista de propriedades: o código não é usado) e
 *     valem para os próximos avatares cujos materiais apontem para eles, mesmo quando o shader não vem no pacote.
 * O que não vem (não tem como no navegador): efeitos que dependem do código do shader (glitter, dissolve, AudioLink,
 * texturas de matcap e de rampa, decalques, parallax...).
 *
 * C.shaders = { familia(nome), lerShader(texto), carregar(arquivos), lista(), apagar(guid), perfil(guid, arquivos), traduzir(mat, perfil) }
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const CHAVE = "companhia-shaders";
  const GUID_EMBUTIDO = "0000000000000000f000000000000000";

  /** A família do shader pelo nome: "toon", "pbr", "unlit" ou "desconhecido". */
  function familia(nome) {
    const n = String(nome || "").toLowerCase();
    if (!n) return "desconhecido";
    if (/unlit|nolight|no lighting/.test(n)) return "unlit";
    if (/poiyomi|liltoon|lil toon|\buts\b|unitychantoon|unity-chan|toon|sunao|arktoon|mtoon|xstoon|xiexe|silent'?s? cel|celshad|cel shad|reflex shader|noenoe|orl|anime/.test(n)) return "toon";
    if (/standard|\blit\b|autodesk interactive|pbr|rero|specular|metallic|roughness|hdrp|urp|universal render/.test(n)) return "pbr";
    return "desconhecido";
  }
  /**
   * Os shaders de EFEITO (não só de luz): látex (brilhante, com reflexo), cristal (transparente, com arco-íris e
   * refração), fantasma (transparente, com a borda acesa) e olhos animados (Audiowave, Arc Eyes: brilho que pulsa).
   * Pelo nome ou pelas propriedades (do .shader ou do .mat). → "latex" | "cristal" | "fantasma" | "olhos" | null
   */
  function efeitoDe(nome, props = []) {
    const n = String(nome || "").toLowerCase(), p = new Set(props);
    if (/latex|l[áa]tex|rubber|vinyl|pvc|shiny|glossy/.test(n) || (p.has("_SeeThrough") && p.has("_Vector2"))) return "latex";
    if (/crystal|cristal|gem\b|jewel|glass|vidro|diamond|prism/.test(n) || (p.has("_ChromaticAberration") && p.has("_Distortion")) || p.has("_GemChromaticAberration")) return "cristal";
    if (/ghost|fantasma|hologra|spirit|phantom/.test(n) || (p.has("_FadeDistance") && p.has("_RimColor") && p.has("_Opacity"))) return "fantasma";
    if (/audiowave|eye ?shader|eyes\b|olho|iris|arc ?eyes/.test(n) || p.has("_BGGrayscale") || p.has("_BackgroundALTheme")) return "olhos";
    return null;
  }
  /** Um .shader: o nome e as propriedades (sem o código). */
  function lerShader(texto) {
    const nome = (/^\s*Shader\s+"([^"]+)"/m.exec(texto) || [])[1] || "";
    // (as propriedades vão até o primeiro SubShader/CGINCLUDE: o bloco tem chaves dentro, nos atributos)
    const ini = texto.search(/\bProperties\s*\{/), fim = texto.search(/\b(SubShader|CGINCLUDE|HLSLINCLUDE)\b/);
    const bloco = ini >= 0 ? texto.slice(ini, fim > ini ? fim : undefined) : "";
    const props = [...new Set([...bloco.matchAll(/^\s*(?:\[[^\]]*\]\s*)*(_\w+)\s*\(/gm)].map((m) => m[1]))].slice(0, 600);
    // um shader "Rero Standard" com as opções de rampa ligadas vira desenho; aqui só o nome conta
    let fam = familia(nome);
    if (fam === "desconhecido") fam = familiaPelasPropriedades(props);
    return { nome, familia: fam, efeito: efeitoDe(nome, props), props: props.slice(0, 400) };
  }
  /**
   * A família pelas propriedades (quando o nome não diz: "Shader Forge/...", ".Loli_Explorer.exe/..."). Os de desenho
   * têm a cor da sombra e a borda dela; os realistas, metal e lisura.
   */
  function familiaPelasPropriedades(props) {
    const p = new Set(props), tem = (...l) => l.some((x) => p.has(x));
    if (tem("_lilToonVersion", "_UseShadow", "_ShadowBorder", "_1st_ShadeColor", "_ShadeToony", "_ShadeColor", "_Shadow1stColor", "_ShadingEnabled", "_LightingMode", "_ShadowStrength", "_MatCapTex", "_ToonRamp", "_Ramp")) return "toon";
    if (tem("_Metallic", "_Glossiness", "_Smoothness", "_Gloss") && !tem("_ShadowColor")) return "pbr";
    return "desconhecido";
  }
  /**
   * Quando o shader não vem (nem no pacote, nem na biblioteca), o próprio material diz muito: os nomes dos valores que
   * ele guarda são os do shader (o lilToon guarda _lilToonVersion e _ShadowColor; o UTS, _1st_ShadeColor; o Poiyomi,
   * _ShadingEnabled e shader_master_label; o MToon, _ShadeToony...). → {nome, familia, efeito, origem: "material"} ou null
   */
  function perfilDoMaterial(mat) {
    if (!mat) return null;
    const props = [...Object.keys(mat.numeros || {}), ...Object.keys(mat.cores || {}), ...Object.keys(mat.texturas || {})];
    const p = new Set(props), tem = (...l) => l.some((x) => p.has(x));
    let nome = "";
    if (tem("_lilToonVersion") || (tem("_UseShadow") && tem("_ShadowBorder"))) nome = "lilToon";
    else if (tem("shader_master_label", "_ShadingEnabled", "_LightingMode", "_EnableOutlines") || props.some((x) => /^_Poi/i.test(x))) nome = "Poiyomi Toon";
    else if (tem("_1st_ShadeColor", "_BaseColor_Step", "_1st_ShadeMap")) nome = "UTS (Unity-Chan Toon)";
    else if (tem("_ShadeToony", "_ShadeShift") && tem("_ShadeColor")) nome = "MToon";
    else if (tem("_SunaoShaderVersion") || (tem("_ShadeColor") && tem("_ToonEnable"))) nome = "Sunao Shader";
    else if (tem("_ShadowboardTexture", "_ShadowStrengthMask") && tem("_ArktoonVersion", "_ShadowCapBlendMode")) nome = "Arktoon";
    const efeito = efeitoDe(nome, props) || efeitoDe((mat.nome || ""), props);
    let fam = nome ? "toon" : familiaPelasPropriedades(props);
    if (!nome && fam === "desconhecido" && !efeito) return null;
    return { nome: nome || (efeito ? "Efeito: " + efeito : fam === "pbr" ? "Standard (pelo material)" : "Toon (pelo material)"), familia: fam, efeito, origem: "material" };
  }
  /**
   * Abre o que a pessoa escolheu para a biblioteca: .shader soltos, .unitypackage e os compactados (ZIP, .7z, .rar) —
   * também um dentro do outro (o .unitypackage dentro do ZIP ou do .rar, como vêm do BOOTH e das lojas).
   * lista: [{nome, blob}] → Map(caminho → Blob) com .guids e .metas (os do Unity), .avisos
   */
  async function abrirArquivos(lista, nivel = 0) {
    const mapa = new Map();
    mapa.guids = new Map(); mapa.metas = new Map(); mapa.avisos = [];
    for (const { nome, blob } of lista) {
      try {
        if (/\.unitypackage$/i.test(nome)) {
          const p = await C.lerUnityPackage(blob);
          for (const [n, x] of p) mapa.set(n, x);
          for (const [g, c] of p.guids || []) mapa.guids.set(g, c);
          for (const [c, m] of p.metas || []) mapa.metas.set(c, m);
        } else if (C.ehPacote && C.ehPacote(nome) && nivel < 3) {
          const dentro = await C.pacoteDoZip(blob);
          mapa.avisos.push(...(dentro.avisos || []));
          const sub = await abrirArquivos([...dentro].map(([n, b]) => ({ nome: n, blob: b })), nivel + 1);
          for (const [n, x] of sub) mapa.set(n, x);
          for (const [g, c] of sub.guids) mapa.guids.set(g, c);
          for (const [c, m] of sub.metas) mapa.metas.set(c, m);
          mapa.avisos.push(...sub.avisos);
        } else mapa.set(nome, blob);
      } catch (e) { mapa.avisos.push(`${nome.split("/").pop()}: ${e.message}`); }
    }
    return mapa;
  }
  /** Coloca dentro do código os #include "..." que vêm no mesmo pacote (os .cginc/.hlsl do shader), até 4 níveis. */
  async function comIncludes(texto, caminho, arquivos, nivel = 0, vistos = new Set()) {
    if (nivel > 4) return texto;
    const pasta = caminho.includes("/") ? caminho.replace(/[^/]+$/, "") : "";
    const nomes = [...arquivos.keys()];
    const partes = [];
    let ultimo = 0;
    for (const m of texto.matchAll(/^\s*#\s*include\s+"([^"]+)"[^\n]*$/gm)) {
      const pedido = m[1].replace(/\\/g, "/");
      // relativo à pasta do shader, ou pelo caminho de "Assets/...", ou só pelo nome do arquivo
      const normal = (p) => { const r = []; for (const x of p.split("/")) { if (x === "..") r.pop(); else if (x && x !== ".") r.push(x); } return r.join("/"); };
      const achado = nomes.find((n) => n === normal(pasta + pedido)) || nomes.find((n) => n === normal(pedido)) || nomes.find((n) => n.endsWith("/" + pedido.split("/").pop()) && /\.(cginc|hlsl|glslinc)$/i.test(n));
      if (!achado || vistos.has(achado)) continue;
      vistos.add(achado);
      partes.push(texto.slice(ultimo, m.index), "\n// --- " + pedido + "\n", await comIncludes(await arquivos.get(achado).text(), achado, arquivos, nivel + 1, vistos), "\n");
      ultimo = m.index + m[0].length;
    }
    partes.push(texto.slice(ultimo));
    return partes.join("");
  }
  async function lista() { try { return (await LNUX.guardado.ler(CHAVE)) || []; } catch (e) { return []; } }
  /**
   * Carrega shaders para a biblioteca. arquivos: Map caminho → Blob (.shader soltos, ou de um .unitypackage, com
   * .guids e .metas). Devolve {novos, atualizados, ignorados, lista}.
   */
  async function carregar(arquivos) {
    const atual = await lista(), porGuid = new Map(atual.map((s) => [s.guid || "nome:" + s.nome, s]));
    let novos = 0, atualizados = 0, ignorados = 0;
    const guidDe = new Map();
    for (const [g, c] of arquivos.guids || []) guidDe.set(c, g);
    for (const [c, blob] of arquivos) {
      if (!/\.shader$/i.test(c)) continue;
      let s;
      try { s = lerShader(await blob.text()); } catch (e) { ignorados++; continue; }
      if (!s.nome) { ignorados++; continue; }
      let guid = guidDe.get(c) || null;
      const meta = arquivos.metas && arquivos.metas.get(c);
      if (!guid && meta) guid = (/guid:\s*([0-9a-f]{32})/.exec(meta) || [])[1] || null;
      const chave = guid || "nome:" + s.nome;
      // o código (com os #include que vêm no pacote colocados dentro), para rodar de verdade (js/shader-unity.js)
      let codigo = null;
      try { codigo = await comIncludes(await blob.text(), c, arquivos); } catch (e) { codigo = null; }
      const reg = { guid, nome: s.nome, familia: s.familia, efeito: s.efeito, props: s.props, arquivo: c.split("/").pop(), quando: Date.now(), ...(codigo && codigo.length <= 400000 ? { codigo } : {}) };
      if (porGuid.has(chave)) atualizados++; else novos++;
      porGuid.set(chave, reg);
    }
    const nova = [...porGuid.values()];
    await LNUX.guardado.gravar(CHAVE, nova);
    return { novos, atualizados, ignorados, lista: nova };
  }
  async function apagar(chave) { await LNUX.guardado.gravar(CHAVE, (await lista()).filter((s) => (s.guid || "nome:" + s.nome) !== chave)); }

  /**
   * O shader de um material: {nome, familia, origem: "pacote" | "biblioteca" | "embutido"} ou null.
   * ref: {id, guid} (o m_Shader do .mat); arquivos: o pacote do avatar (com .guids); biblioteca: a lista (opcional).
   */
  async function perfil(ref, arquivos, biblioteca = null) {
    if (!ref || !ref.guid) return null;
    if (ref.guid === GUID_EMBUTIDO) {
      const embutidos = { 46: "Standard", 45: "Standard (Specular setup)", 10750: "Unlit/Transparent", 10751: "Unlit/Transparent Cutout", 10752: "Unlit/Texture", 10755: "Unlit/Color" };
      const nome = embutidos[ref.id] || "";
      return nome ? { nome, familia: familia(nome), efeito: null, origem: "embutido" } : null;
    }
    const caminho = arquivos && arquivos.guids && arquivos.guids.get(ref.guid);
    if (caminho && /\.shader$/i.test(caminho) && arquivos.get(caminho)) {
      try { const s = lerShader(await arquivos.get(caminho).text()); if (s.nome) return { nome: s.nome, familia: s.familia, efeito: s.efeito, origem: "pacote" }; } catch (e) { /* ilegível */ }
    }
    const lib = biblioteca || (await lista());
    const achado = lib.find((s) => s.guid === ref.guid);
    return achado ? { nome: achado.nome, familia: achado.familia, efeito: achado.efeito || efeitoDe(achado.nome, achado.props), origem: "biblioteca" } : null;
  }

  const ligado = (v) => v !== undefined && v > 0.5;
  /**
   * Os valores do material traduzidos (sem as texturas, que o conversor liga pelos guids): {familia, sombra, rim,
   * contorno, metal, rugosidade, relevo (guid), relevoEscala, semSombra}.
   */
  function traduzir(mat, p) {
    const f = p ? p.familia : "desconhecido", n = mat.numeros, c = mat.cores, t = mat.texturas, nome = (p && p.nome || "").toLowerCase();
    const r = { familia: f, shader: p ? p.nome : null };
    // o relevo (normal map): qualquer família
    const relevo = t._BumpMap || t._NormalMap || t._NormalTex;
    if (relevo) { r.relevo = relevo; r.relevoEscala = n._BumpScale ?? n._NormalScale ?? 1; }
    if (f === "pbr") {
      r.metal = Math.min(1, Math.max(0, n._Metallic ?? 0));
      const liso = n._Glossiness ?? n._Smoothness ?? 0.5;
      r.rugosidade = Math.min(1, Math.max(0.04, 1 - liso));
      // o Rero Standard com a rampa ligada desenha como toon
      if (/rero/.test(nome) && ligado(n._StylizeRamp)) r.familia = "toon";
    }
    if (r.familia === "toon") {
      const lil = /liltoon|lil/.test(nome), poi = /poiyomi/.test(nome), uts = /uts|unity-?chan/.test(nome), mt = /mtoon/.test(nome);
      const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
      // a cor da sombra (no lilToon, misturada com o branco pela força dela; sem sombra ligada, quase sem sombra)
      const usaSombra = lil ? n._UseShadow === undefined || ligado(n._UseShadow) : poi ? n._ShadingEnabled !== 0 : true;
      const s = c._ShadowColor || c._1st_ShadeColor || c._ShadeColor || c._Shadow1stColor || c._ShadowColor1;
      if (!usaSombra) r.sombra = [0.95, 0.95, 0.95];
      else if (s) r.sombra = lil && n._ShadowStrength !== undefined ? s.slice(0, 3).map((v) => 1 - (1 - v) * limitar(n._ShadowStrength, 0, 1)) : s.slice(0, 3);
      // onde a sombra começa e o quanto ela é dura (o "degrau" do desenho)
      if (mt) { if (n._ShadeShift !== undefined) r.deslocamento = limitar(n._ShadeShift, -1, 1); if (n._ShadeToony !== undefined) r.duro = limitar(n._ShadeToony, 0, 1); }
      if (lil) { if (n._ShadowBorder !== undefined) r.deslocamento = limitar((0.5 - n._ShadowBorder) * 1.6, -1, 1); if (n._ShadowBlur !== undefined) r.duro = limitar(1 - n._ShadowBlur, 0, 1); }
      if (uts) { if (n._BaseColor_Step !== undefined) r.deslocamento = limitar((0.5 - n._BaseColor_Step) * 1.6, -1, 1); if (n._BaseShade_Feather !== undefined) r.duro = limitar(1 - n._BaseShade_Feather, 0, 1); }
      // o matcap (o brilho de "esfera" dos cabelos, olhos e metais)
      const usaMatcap = lil ? ligado(n._UseMatCap) : poi ? ligado(n._MatcapEnable) || ligado(n._Matcap1Enable) : uts ? ligado(n._MatCap) : true;
      const mcap = t._MatCapTex || t._Matcap || t._MatCap_Sampler || t._SphereAdd || t._MatCap;
      if (usaMatcap && mcap) r.matcap = { textura: mcap, cor: (c._MatCapColor || c._MatcapColor || c._MatCap_Color || [1, 1, 1, 1]).slice(0, 3).map((v) => limitar(v, 0, 1)) };
      // o brilho na borda
      const rimLigado = /poiyomi/.test(nome) ? ligado(n._EnableRimLighting) : /liltoon|lil/.test(nome) ? ligado(n._UseRim) : (c._RimColor || c._RimLightColor) !== undefined && (n._RimLight === undefined || ligado(n._RimLight));
      const rc = c._RimLightColor || c._RimColor;
      if (rimLigado && rc) {
        const largura = Math.min(1, Math.max(0.05, n._RimWidth ?? n._RimBorder ?? n._RimLight_Power ?? 0.5));
        r.rim = { cor: rc.slice(0, 3).map((v) => v * Math.min(1, rc[3] ?? 1)), potencia: +(1 + (1 - largura) * 8).toFixed(2) };
      }
      // o contorno (outline)
      const contornoLigado = /poiyomi/.test(nome) ? ligado(n._EnableOutlines) : /liltoon|lil/.test(nome) ? /outline/.test(nome) : ligado(n._OutlineEnabled) || n._Outline_Width !== undefined && n._Outline_Width > 0;
      const larg = n._LineWidth ?? n._OutlineWidth ?? n._Outline_Width ?? n._Outline ?? 0;
      // Poiyomi e lilToon em centímetros; UTS e Rero em "unidades do shader" (um pouco menor)
      const metros = /poiyomi|liltoon|lil/.test(nome) ? larg * 0.01 : larg * 0.001;
      if (contornoLigado && metros >= 0.0003) r.contorno = { largura: +Math.min(0.01, metros).toFixed(5), cor: (c._LineColor || c._OutlineColor || c._Outline_Color || [0, 0, 0, 1]).slice(0, 3) };
    }
    if (f === "unlit") r.semSombra = true;
    // os shaders de efeito: o que o material guarda deles
    const efeito = (p && p.efeito) || efeitoDe(p && p.nome, Object.keys({ ...n, ...c, ...t }));
    if (efeito) {
      r.efeito = efeito;
      const cor = (c._Color || c._BaseColor || c._BasaColor || [1, 1, 1, 1]).slice(0, 3).map((v) => Math.min(1, Math.max(0, v)));
      if (efeito === "fantasma") r.efeitoValores = { opacidade: Math.min(0.9, Math.max(0.1, n._Opacity ?? 0.4)), borda: (c._RimColor || [0.6, 0.9, 1, 1]).slice(0, 3).map((v) => Math.min(1, v)), cor };
      else if (efeito === "cristal") r.efeitoValores = { metal: Math.min(1, n._Metallic ?? 0.1), lisura: Math.min(1, n._Gloss ?? n._Glossiness ?? 0.9), arcoIris: Math.min(1, (n._ChromaticAberration ?? 0.3) * 3), cor };
      else r.efeitoValores = { cor };
    }
    return r;
  }

  /** O nome para mostrar: "Hidden/Locked/.poiyomi/Poiyomi Toon/794992ca..." → "Poiyomi Toon" (sem o código da versão travada). */
  function nomeCurto(nome) {
    const partes = String(nome || "").split("/").filter((p) => p && !/^[0-9a-f]{16,}$/i.test(p) && !/^(hidden|locked)$/i.test(p));
    return (partes.pop() || nome || "").replace(/^\./, "");
  }
  C.shaders = { familia, nomeCurto, lerShader, carregar, lista, apagar, perfil, perfilDoMaterial, efeitoDe, abrirArquivos, traduzir, GUID_EMBUTIDO };
})();
