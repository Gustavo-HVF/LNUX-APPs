/*
 * Companhia — avatares de outros formatos viram personagens VRM.
 *
 * O que entra: uma personagem do Blender (.blend, com a armadura ou só com os grupos de vértices: o esqueleto é refeito,
 * js/blend-personagem.js), o avatar de um .unitypackage (como os do VRChat e os vendidos no BOOTH: um .fbx com o esqueleto, as
 * texturas e os materiais .mat do Unity), um .fbx solto (com as texturas ao lado, num ZIP) ou um .glb/.gltf com
 * esqueleto de pessoa. O que sai: um .vrm (VRM 1.0) montado no aparelho, que a Companhia guarda e abre como
 * qualquer personagem VRoid — com roupas, captura de movimento, pacotes de movimento, andar e salas.
 *
 * O que a conversão faz:
 *   - acha os ossos de pessoa: pela ficha que o Unity guarda ao lado do .fbx (.meta, "humanDescription") ou, sem
 *     ela, pelos nomes dos ossos (mixamo, Unity, VRoid, Blender, Biped...);
 *   - põe o avatar de pé, olhando para a frente, com os pés no chão e na medida certa (os .fbx vêm em
 *     centímetros), sem escalas escondidas no esqueleto, e deixa os braços e as pernas na pose em T;
 *   - liga os materiais do Unity (.mat) às texturas do pacote (cor, textura principal, recorte/transparência,
 *     dois lados, brilho próprio) e grava no estilo de desenho das personagens VRoid (MToon). As texturas PNG e
 *     JPEG entram como vieram; TGA, PSD, BMP e WebP são convertidas;
 *   - transforma as formas do rosto em expressões do VRM: boca (vrc.v_aa, あ, A...), piscar, alegre, brava,
 *     triste, surpresa... e guarda só as formas usadas (um avatar pode ter centenas);
 *   - dá balanço a cabelo, saia, rabo, orelhas e fitas (os ossos soltos com esses nomes).
 *
 * O que não vem: os efeitos dos shaders do Unity (lilToon, Poiyomi: contornos, brilhos, matcaps), as físicas do
 * VRChat (PhysBones, que ficam no .prefab, não no modelo), animações, menus e objetos ligados/desligados pelo
 * prefab (dá para esconder peças em Personagem › Editor de personagem). Tudo acontece no aparelho; nada é enviado.
 *
 * Atenção à licença: um pacote do Unity não diz o que o autor deixa fazer. O .vrm convertido fica marcado como
 * "não redistribuir" e a Companhia avisa antes de mandar a personagem para outras pessoas.
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const ext = (n) => (String(n).match(/\.([^./\\]+)$/) || [, ""])[1].toLowerCase();
  const base = (n) => String(n).replace(/\\/g, "/").split("/").pop();
  const semExt = (n) => base(n).replace(/\.[^.]+$/, "");
  /** Só letras e números (e kana/kanji), para comparar nomes escritos de jeitos diferentes. */
  const liso = (n) => semExt(n).toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]/g, "");
  const MODELO = /\.(fbx|glb|gltf|blend)$/i;
  const IMAGEM = /\.(png|jpe?g|webp|bmp|gif|tga|psd)$/i;
  const OBRIGATORIOS = ["hips", "spine", "head", "leftUpperArm", "leftLowerArm", "leftHand", "rightUpperArm", "rightLowerArm", "rightHand",
    "leftUpperLeg", "leftLowerLeg", "leftFoot", "rightUpperLeg", "rightLowerLeg", "rightFoot"];
  const NOME_PT = { hips: "quadril", spine: "coluna", head: "cabeça", chest: "peito", upperChest: "peito de cima", neck: "pescoço", UpperArm: "braço", LowerArm: "antebraço", Hand: "mão", UpperLeg: "coxa", LowerLeg: "canela", Foot: "pé",
    Shoulder: "ombro", Toes: "dedos do pé", Eye: "olho" };
  /** Os ossos que a janela de escolher mostra (os obrigatórios e os que ajudam). */
  const OSSOS_DA_JANELA = [...OBRIGATORIOS.slice(0, 3), "chest", "upperChest", "neck", "leftShoulder", "rightShoulder", ...OBRIGATORIOS.slice(3), "leftToes", "rightToes", "leftEye", "rightEye"];
  const FEMININOS = new Set(["mão", "coxa", "canela"]);
  const nomeDoOsso = (n) => {
    if (NOME_PT[n]) return NOME_PT[n];
    const parte = NOME_PT[n.replace(/^(left|right)/, "")] || n, fem = FEMININOS.has(parte);
    return parte + (n.startsWith("left") ? (fem ? " esquerda" : " esquerdo") : (fem ? " direita" : " direito"));
  };

  /**
   * Os materiais que a cena (ou o prefab) do Unity põe em cada malha do modelo: Map nome da malha → [caminho do .mat
   * ou null, um por submalha]. É o que o autor escolheu: o nome sozinho erra quando o pacote traz várias versões do
   * mesmo material (peles de tons diferentes, "Sweet1", "Sweet1 1", "Sweet1 7"...).
   */
  async function materiaisDaCena(arquivos, principal) {
    const guids = arquivos.guids || new Map(), metas = arquivos.metas || new Map();
    let guidModelo = null;
    for (const [g, c] of guids) if (c === principal) { guidModelo = g; break; }
    if (!guidModelo) return new Map();
    // o nome de cada malha do modelo pelo fileID (a ficha .meta do modelo)
    const nomes = new Map(), ficha = metas.get(principal) || "";
    for (const m of ficha.matchAll(/-\s*first:\s*\r?\n\s*(\d+):\s*(-?\d+)\s*\r?\n\s*second:[ \t]*(.*)/g)) if (m[1] === "43") nomes.set(m[2], semAspas(m[3]));
    for (const m of ficha.matchAll(/^\s*(43\d{5}):[ \t]*(\S.*)$/gm)) if (!nomes.has(m[1])) nomes.set(m[1], semAspas(m[2]));
    const saida = new Map(), ativosAntes = new Set();
    // as peças que o autor deixou desligadas (outros cabelos, outras roupas): o nome de cada objeto, ligado ou não
    const ligados = new Set(), desligados = new Set(), chave = (n) => String(n).toLowerCase().replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]/g, "");
    saida.desligadas = (nomes) => nomes.filter((n) => desligados.has(chave(n)) && !ligados.has(chave(n)));
    const cenas = [...arquivos.keys()].filter((n) => /\.(unity|prefab)$/i.test(n)).sort((a, b) => (/\.unity$/i.test(b) - /\.unity$/i.test(a)) || arquivos.get(b).size - arquivos.get(a).size);
    for (const c of cenas) {
      let texto;
      try { texto = await arquivos.get(c).text(); } catch (e) { continue; }
      if (!texto.includes(guidModelo)) continue;
      const docs = texto.split(/\r?\n--- !u!/).slice(1).map((d) => { const cab = /^(\d+) &(-?\d+)/.exec(d); return cab ? { classe: +cab[1], id: cab[2], corpo: d } : null; }).filter(Boolean);
      const ativo = new Map(), nomeDoObjeto = new Map(), malhaDe = new Map(), matsDe = new Map();
      const go = (d) => (/m_GameObject:\s*\{fileID:\s*(-?\d+)/.exec(d.corpo) || [])[1];
      const lerMats = (d) => { const b = /m_Materials:\s*\r?\n((?:\s*-\s*\{[^}]*\}\s*\r?\n?)+)/.exec(d.corpo); return b ? [...b[1].matchAll(/\{[^}]*\}/g)].map((x) => { const g = (/guid:\s*([0-9a-f]{32})/.exec(x[0]) || [])[1]; return g && guids.has(g) && /\.mat$/i.test(guids.get(g)) ? guids.get(g) : null; }) : []; };
      for (const d of docs) {
        if (d.classe === 1) {
          const on = !/m_IsActive:\s*0/.test(d.corpo), n = semAspas((/^\s*m_Name:[ \t]*(.*)$/m.exec(d.corpo) || [, ""])[1]);
          ativo.set(d.id, on); nomeDoObjeto.set(d.id, n);
          if (n) (on ? ligados : desligados).add(chave(n));
        }
        else if (d.classe === 33 || d.classe === 137) {
          const m = /m_Mesh:\s*\{fileID:\s*(-?\d+)(?:,\s*guid:\s*([0-9a-f]{32}))?/.exec(d.corpo);
          // a malha do modelo: pelo nome da ficha (versões antigas do Unity) ou pelo nome do objeto na cena (o objeto
          // de um modelo arrastado para a cena tem o nome do nó do .fbx, que é o nome da malha)
          if (m && m[2] === guidModelo) malhaDe.set(go(d), nomes.get(m[1]) || null);
          if (d.classe === 137) matsDe.set(go(d), lerMats(d));
        } else if (d.classe === 23) matsDe.set(go(d), lerMats(d));
      }
      for (const [g, nomeFicha] of malhaDe) {
        const nome = nomeFicha || nomeDoObjeto.get(g);
        if (!nome) continue;
        const lista = matsDe.get(g);
        if (!lista || !lista.some(Boolean)) continue;
        const ligado = ativo.get(g) !== false;
        // a primeira cena que diz vale; uma peça ligada vale mais que uma desligada (outra roupa, outra versão)
        if (saida.has(nome) && (ativosAntes.has(nome) || !ligado)) continue;
        saida.set(nome, lista);
        if (ligado) ativosAntes.add(nome);
      }
    }
    return saida;
  }
  /** O nome da "família" de um material ("Sweet1 7" → "sweet1", "Skin (2)" → "skin", "Body_B" fica): para achar as versões. */
  const familiaDoMaterial = (n) => String(n || "").toLowerCase().replace(/[\s_.-]*(\(\d+\)|\d+)$/, "").trim();

  // ── As fichas do Unity (YAML), lidas só no que interessa ────────────

  const semAspas = (s) => {
    s = String(s).trim();
    if (/^".*"$/.test(s)) { try { return JSON.parse(s); } catch (e) { return s.slice(1, -1); } }
    if (/^'.*'$/.test(s)) return s.slice(1, -1).replace(/''/g, "'");
    return s;
  };
  /** O .meta de um modelo: os ossos de pessoa que o Unity reconheceu e os materiais ligados a ele. */
  function lerMetaDoModelo(texto) {
    const humano = [], materiais = {};
    for (const m of texto.matchAll(/-\s*boneName:[ \t]*(.*)\r?\n\s*humanName:[ \t]*(.*)/g)) if (m[1].trim() && m[2].trim()) humano.push({ osso: semAspas(m[1]), humano: semAspas(m[2]) });
    for (const m of texto.matchAll(/type:\s*UnityEngine:Material\s*\r?\n\s*assembly:[^\n]*\n\s*name:[ \t]*(.*)\r?\n\s*second:\s*\{[^}]*guid:\s*([0-9a-f]{32})/g)) materiais[semAspas(m[1])] = m[2];
    return { humano, materiais, pessoa: /animationType:\s*3\b/.test(texto) };
  }
  /** Um material do Unity (.mat): texturas (pelo guid), números, cores e o jeito de desenhar. */
  function lerMat(texto) {
    const texturas = {}, numeros = {}, cores = {};
    const guid = (s) => (s.match(/guid:\s*([0-9a-f]{32})/) || [])[1];
    // "- _MainTex:" (o comum), "_MainTex:" sem o tracinho (exportações mais novas) e "name: _MainTex / second:" (o antigo)
    for (const m of texto.matchAll(/^[ \t]*(?:-\s*)?(\w+):\s*\r?\n\s*m_Texture:\s*\{([^}]*)\}/gm)) if (guid(m[2])) texturas[m[1]] = guid(m[2]);
    for (const m of texto.matchAll(/name:\s*(_\w+)\s*\r?\n\s*second:\s*\r?\n\s*m_Texture:\s*\{([^}]*)\}/g)) if (guid(m[2])) texturas[m[1]] = guid(m[2]); // formato antigo
    for (const m of texto.matchAll(/^[ \t]*(?:-\s*)?(_\w+):[ \t]*(-?\d[\d.eE+-]*)[ \t]*$/gm)) numeros[m[1]] = +m[2];
    for (const m of texto.matchAll(/name:\s*(_\w+)\s*\r?\n\s*second:\s*(-?\d[\d.eE+-]*)\s*$/gm)) numeros[m[1]] = +m[2];
    const COR = "\\{r:\\s*([-\\d.eE+]+),\\s*g:\\s*([-\\d.eE+]+),\\s*b:\\s*([-\\d.eE+]+),\\s*a:\\s*([-\\d.eE+]+)\\}";
    for (const m of texto.matchAll(new RegExp("^[ \\t]*(?:-\\s*)?(_\\w+):[ \\t]*" + COR, "gm"))) cores[m[1]] = [+m[2], +m[3], +m[4], +m[5]];
    for (const m of texto.matchAll(new RegExp("name:\\s*(_\\w+)\\s*\\r?\\n\\s*second:\\s*" + COR, "g"))) cores[m[1]] = [+m[2], +m[3], +m[4], +m[5]];
    const sh = /^\s*m_Shader:\s*\{([^}]*)\}/m.exec(texto);
    const shader = sh ? { id: (/fileID:\s*(-?\d+)/.exec(sh[1]) || [])[1] || "0", guid: (/guid:\s*([0-9a-f]{32})/.exec(sh[1]) || [])[1] || null } : null;
    return { nome: semAspas((texto.match(/^\s*m_Name:[ \t]*(.*)$/m) || [, ""])[1]), texturas, numeros, cores, shader,
      tipo: (texto.match(/RenderType:\s*(\w+)/) || [])[1] || "", fila: +((texto.match(/m_CustomRenderQueue:\s*(-?\d+)/) || [])[1] || -1),
      palavras: texto.match(/_ALPHATEST_ON|_ALPHABLEND_ON|_ALPHAPREMULTIPLY_ON|_EMISSION\b/g) || [] };
  }
  /** OPAQUE (sem transparência), MASK (recortado) ou BLEND (transparente), como o glTF chama. */
  function modoAlfa(mat) {
    const n = mat.numeros;
    if (/Cutout/i.test(mat.tipo)) return "MASK";
    if (/Transparent|Fade/i.test(mat.tipo) || mat.fila >= 3000) return "BLEND";
    if (mat.fila >= 2450 || mat.palavras.includes("_ALPHATEST_ON")) return "MASK";
    if (mat.palavras.includes("_ALPHABLEND_ON") || mat.palavras.includes("_ALPHAPREMULTIPLY_ON")) return "BLEND";
    if (mat.tipo) return "OPAQUE";
    const modo = n._TransparentMode !== undefined ? n._TransparentMode : n._Mode !== undefined ? n._Mode : n._BlendMode;
    return modo === 1 ? "MASK" : modo >= 2 ? "BLEND" : "OPAQUE";
  }

  // ── Imagens que o navegador não abre sozinho ────────────────────────

  /** TGA (cores de verdade ou cinza, com ou sem compactação RLE) → ImageData. */
  function lerTGA(d) {
    const tipo = d[2], larg = d[12] | (d[13] << 8), alt = d[14] | (d[15] << 8), bits = d[16], bytes = bits >> 3;
    if (d[1] || ![2, 3, 10, 11].includes(tipo) || ![8, 24, 32].includes(bits) || !larg || !alt) throw new Error("TGA de um tipo que não sei ler");
    const n = larg * alt, px = new Uint8ClampedArray(n * 4);
    let p = 18 + d[0], temAlfa = false;
    const por = (i, o) => {
      if (bytes === 1) { px[i] = px[i + 1] = px[i + 2] = d[o]; px[i + 3] = 255; return; }
      px[i] = d[o + 2]; px[i + 1] = d[o + 1]; px[i + 2] = d[o]; px[i + 3] = bytes === 4 ? d[o + 3] : 255;
      if (bytes === 4 && d[o + 3]) temAlfa = true;
    };
    if (tipo < 8) for (let i = 0; i < n; i++, p += bytes) por(i * 4, p);
    else for (let i = 0; i < n;) {
      const c = d[p++], q = (c & 127) + 1;
      if (c & 128) { for (let k = 0; k < q && i < n; k++, i++) por(i * 4, p); p += bytes; } else for (let k = 0; k < q && i < n; k++, i++, p += bytes) por(i * 4, p);
    }
    if (bytes === 4 && !temAlfa) for (let i = 3; i < px.length; i += 4) px[i] = 255; // canal alfa vazio: é uma imagem sem transparência
    if (!(d[17] & 0x20)) { // começa por baixo (o comum): vira
      const linha = larg * 4, tmp = new Uint8ClampedArray(linha);
      for (let y = 0; y < alt >> 1; y++) { const a = y * linha, b = (alt - 1 - y) * linha; tmp.set(px.subarray(a, a + linha)); px.copyWithin(a, b, b + linha); px.set(tmp, b); }
    }
    return new ImageData(px, larg, alt);
  }
  /** PSD (Photoshop, 8 bits, RGB): a imagem juntada que o arquivo guarda no fim → ImageData. */
  function lerPSD(d) {
    const v = new DataView(d.buffer, d.byteOffset, d.byteLength);
    if (v.getUint32(0) !== 0x38425053 || v.getUint16(4) !== 1) throw new Error("não é um PSD comum");
    const canais = v.getUint16(12), alt = v.getUint32(14), larg = v.getUint32(18);
    if (v.getUint16(22) !== 8 || v.getUint16(24) !== 3 || canais < 3) throw new Error("PSD que não é RGB de 8 bits");
    let p = 26;
    for (let k = 0; k < 3; k++) p += 4 + v.getUint32(p); // modo de cor, recursos e camadas: pulados
    const compactado = v.getUint16(p);
    p += 2;
    const n = larg * alt, px = new Uint8ClampedArray(n * 4).fill(255), usar = Math.min(canais, 4);
    if (compactado === 0) { for (let c = 0; c < usar; c++) for (let i = 0; i < n; i++) px[i * 4 + c] = d[p + c * n + i]; }
    else if (compactado === 1) {
      let q = p + canais * alt * 2;
      for (let c = 0; c < canais; c++) for (let y = 0; y < alt; y++) {
        const fim = q + v.getUint16(p + (c * alt + y) * 2);
        if (c < usar) {
          const linha = y * larg;
          let x = 0;
          while (q < fim) {
            const b = d[q++];
            if (b < 128) for (let k = 0; k <= b; k++, q++, x++) { if (x < larg) px[(linha + x) * 4 + c] = d[q]; }
            else if (b > 128) { const valor = d[q++]; for (let k = 0; k < 257 - b; k++, x++) if (x < larg) px[(linha + x) * 4 + c] = valor; }
          }
        }
        q = fim;
      }
    } else throw new Error("PSD compactado de um jeito que não sei ler");
    return new ImageData(px, larg, alt);
  }
  const telaDe = (dados) => { const t = document.createElement("canvas"); t.width = dados.width; t.height = dados.height; t.getContext("2d").putImageData(dados, 0, 0); return t; };
  /**
   * Um arquivo de imagem → {direto: {dados, mime}} (PNG e JPEG entram no .vrm como vieram, sem regravar) ou
   * {tela} (os outros formatos, desenhados num canvas para o exportador gravar em PNG). null se não der para ler.
   */
  async function abrirImagem(blob, nome) {
    const d = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
    if (d[0] === 0x89 && d[1] === 0x50 && d[2] === 0x4e && d[3] === 0x47) return { direto: { blob, mime: "image/png" } };
    if (d[0] === 0xff && d[1] === 0xd8) return { direto: { blob, mime: "image/jpeg" } };
    const tudo = async () => new Uint8Array(await blob.arrayBuffer());
    try {
      if (d[0] === 0x38 && d[1] === 0x42 && d[2] === 0x50 && d[3] === 0x53) return { tela: telaDe(lerPSD(await tudo())) };
      if (ext(nome) === "tga") return { tela: telaDe(lerTGA(await tudo())) };
      const bmp = await createImageBitmap(blob), t = document.createElement("canvas");
      t.width = bmp.width; t.height = bmp.height;
      t.getContext("2d").drawImage(bmp, 0, 0);
      bmp.close();
      return { tela: t };
    } catch (e) {
      // sem nome (uma textura embutida no .fbx) o TGA não tem marca no começo: tenta como TGA por último
      try { return { tela: telaDe(lerTGA(await tudo())) }; } catch (e2) { return null; }
    }
  }

  // ── Expressões: das formas do rosto (blendshapes) para os nomes do VRM ─────

  // Cada expressão: padrões em ordem de preferência, testados no nome em minúsculas.
  const fim = (s) => new RegExp("(^|[._\\s-])(" + s + ")$");
  const EXPRESSOES = {
    aa: [/vrc\.v_aa$/, fim("v_aa|viseme_aa|mth_a|mouth_a|kuchi_a"), /^(a|aa|あ|口_あ)$/, /fcl_mth_a$/, /^(jawopen|mouthopen|mouth_open)$/],
    ih: [/vrc\.v_ih$/, fim("v_ih|viseme_ih?|mth_i|mouth_i|kuchi_i"), /^(i|ih|い|口_い)$/, /fcl_mth_i$/],
    ou: [/vrc\.v_ou$/, fim("v_ou|viseme_ou?|viseme_u|mth_u|mouth_u|kuchi_u"), /^(u|ou|う|口_う)$/, /fcl_mth_u$/],
    ee: [/vrc\.v_e$/, fim("v_ee?|viseme_ee?|mth_e|mouth_e|kuchi_e"), /^(e|ee|え|口_え)$/, /fcl_mth_e$/],
    oh: [/vrc\.v_oh$/, fim("v_oh?|viseme_oh?|mth_o|mouth_o|kuchi_o"), /^(o|oh|お|口_お)$/, /fcl_mth_o$/],
    blink: [/vrc\.blink$/, /^(blink|まばたき|目閉じ|eyes?_?closed?|eye_?close|close_?eyes?|blink_both)$/, /fcl_eye_close$/, fim("blink|eye_close")],
    blinkLeft: [/vrc\.blink_left$/, /^(ウィンク|ウィンク左|eyeblinkleft|eyeblink_l|wink_?l(eft)?|blink_?l(eft)?|eye_close_l)$/, /fcl_eye_close_l$/, fim("blink_l(eft)?|wink_l(eft)?")],
    blinkRight: [/vrc\.blink_right$/, /^(ウィンク右|ウィンク２|ウィンク2|eyeblinkright|eyeblink_r|wink_?r(ight)?|blink_?r(ight)?|eye_close_r)$/, /fcl_eye_close_r$/, fim("blink_r(ight)?|wink_r(ight)?")],
    happy: [/fcl_all_joy$/, /^(joy|happy|smile|笑い|笑顔|にこり|にっこり|喜び)$/, fim("joy|happy|smile"), /^(mouthsmile|mouth_smile)$/],
    angry: [/fcl_all_angry$/, /^(angry|anger|怒り|怒)$/, fim("angry|anger")],
    sad: [/fcl_all_sorrow$/, /^(sad|sorrow|悲しい|悲しみ|困る|泣き)$/, fim("sad|sorrow")],
    relaxed: [/fcl_all_fun$/, /^(relaxed|fun|なごみ|穏やか)$/, fim("relaxed|fun")],
    surprised: [/fcl_all_surprised$/, /^(surprised?|びっくり|驚き|おどろき)$/, fim("surprised?")],
  };
  /** Outras formas que valem como atalhos de expressão (rubor, lágrima, língua...). */
  const EXTRAS = /照れ|頬染|blush|cheek|涙|tear|ハート|heart|星目|star|舌|べー|tongue|じと目|ジト目|jito|smug|ドヤ|はぅ|> ?<|shy|ぷく|puff|pout|汗|sweat|青ざめ|pale|ω|cat_?mouth|キス|kiss|てへ|tehe/i;

  /** nomes: as formas de todas as malhas. Devolve {expressao: nomeDaForma} e a lista dos atalhos extras. */
  function acharExpressoes(nomes) {
    const lista = [...new Set(nomes)], achadas = {};
    for (const [expr, padroes] of Object.entries(EXPRESSOES)) {
      for (const p of padroes) {
        const n = lista.find((x) => p.test(x.toLowerCase().trim()));
        if (n) { achadas[expr] = n; break; }
      }
    }
    const usadas = new Set(Object.values(achadas));
    const extras = lista.filter((n) => !usadas.has(n) && EXTRAS.test(n) && !/vrc\.|^v_|viseme/i.test(n)).slice(0, 12);
    return { achadas, extras };
  }

  // ── Esqueleto ────────────────────────────────────────────────────────

  /** "Left Thumb Proximal" (Unity) → "leftThumbMetacarpal" (VRM 1.0); "UpperChest" → "upperChest". */
  function ossoDoUnity(h) {
    const n = String(h).replace(/\s+/g, "");
    const dedo = n.match(/^(Left|Right)(Thumb|Index|Middle|Ring|Little)(Proximal|Intermediate|Distal)$/);
    if (dedo) return dedo[1].toLowerCase() + dedo[2] + (dedo[2] === "Thumb" ? { Proximal: "Metacarpal", Intermediate: "Proximal", Distal: "Distal" }[dedo[3]] : dedo[3]);
    return n ? n[0].toLowerCase() + n.slice(1) : "";
  }
  const BALANCO = [
    [/hair|kami|髪|ahoge|アホ毛|bang|前髪|ponytail|twintail|ツインテ|braid|三つ編|おさげ|もみあげ|side_?hair|back_?hair/i, { stiffness: 1.1, gravityPower: 0.06, dragForce: 0.5 }, "cabelo"],
    [/skirt|スカート|dress|ワンピ|coat_?tail|cape|マント|cloak|裾|frill|フリル/i, { stiffness: 0.7, gravityPower: 0.12, dragForce: 0.5 }, "saia"],
    [/tail|しっぽ|尻尾|シッポ/i, { stiffness: 1.3, gravityPower: 0.05, dragForce: 0.45 }, "rabo"],
    [/(^|[^a-zA-Z])ears?([^a-z]|$)|[a-z]Ears?([^a-z]|$)|耳|みみ|mimi([^a-z]|$)/, { stiffness: 2.2, gravityPower: 0, dragForce: 0.4 }, "orelhas"],
    [/ribbon|リボン|necktie|(^|[^a-z])tie([^a-z]|$)|ネクタイ|scarf|マフラー|sleeve|袖|ひも|紐|tassel|strap|hood|フード|wing|羽/i, { stiffness: 1, gravityPower: 0.1, dragForce: 0.5 }, "fitas"],
    [/breast|bust|胸|おっぱい|oppai|boob/i, { stiffness: 3, gravityPower: 0, dragForce: 0.35 }, "busto"],
  ];
  // nomes que nunca balançam: ajudantes, pontas e partes do corpo (um "LeftForeArm" não é uma orelha, "ear")
  const SEM_BALANCO = /twist|roll|(^|[_.\s-])ik([_.\s-]|$)|helper|collider|col_|eye|目|brow|lid|lash|tooth|teeth|tongue|舌|jaw|finger|thumb|index|pinky|toe|(fore|upper|lower)?arm|leg|hand|foot|shoulder|spine|chest|hips|pelvis|neck|knee|elbow|wrist|ankle/i;

  /** Junta os vértices iguais de uma malha sem índices (como as do .fbx), levando as formas junto. */
  function indexar(g) {
    const T = window.THREE;
    if (g.index || !g.attributes.position) return g;
    const nomes = Object.keys(g.attributes), atributos = nomes.map((n) => g.attributes[n]), n = g.attributes.position.count;
    if (atributos.some((a) => a.isInterleavedBufferAttribute)) return g;
    const visto = new Map(), indice = new Uint32Array(n), fonte = [];
    for (let i = 0; i < n; i++) {
      let chave = "";
      for (const a of atributos) { const d = a.array, t = a.itemSize, o = i * t; for (let k = 0; k < t; k++) chave += d[o + k] + ","; }
      let j = visto.get(chave);
      if (j === undefined) { j = fonte.length; visto.set(chave, j); fonte.push(i); }
      indice[i] = j;
    }
    const copiar = (a) => {
      const t = a.itemSize, d = new a.array.constructor(fonte.length * t);
      for (let j = 0; j < fonte.length; j++) { const o = fonte[j] * t; for (let k = 0; k < t; k++) d[j * t + k] = a.array[o + k]; }
      const novo = new T.BufferAttribute(d, t, a.normalized);
      novo.name = a.name;
      return novo;
    };
    const novo = new T.BufferGeometry();
    nomes.forEach((nome, i) => novo.setAttribute(nome, copiar(atributos[i])));
    for (const [nome, lista] of Object.entries(g.morphAttributes || {})) novo.morphAttributes[nome] = lista.map(copiar);
    novo.morphTargetsRelative = g.morphTargetsRelative;
    novo.setIndex(new T.BufferAttribute(fonte.length > 65535 ? indice : new Uint16Array(indice), 1));
    for (const gr of g.groups) novo.addGroup(gr.start, gr.count, gr.materialIndex);
    novo.name = g.name;
    return novo;
  }

  /**
   * Junta os pedaços de uma malha que usam o mesmo material. Um .fbx pode vir com centenas de pedaços alternando dois
   * materiais (o cabelo do Creme: ~300); cada pedaço vira um desenho separado na placa de vídeo. Depois: um por material.
   */
  function juntarGrupos(g) {
    if (!g.index || g.groups.length < 2) return;
    const porMat = new Map();
    for (const gr of g.groups) { if (!porMat.has(gr.materialIndex)) porMat.set(gr.materialIndex, []); porMat.get(gr.materialIndex).push(gr); }
    if (porMat.size === g.groups.length) return;
    const velho = g.index.array, novo = new velho.constructor(velho.length);
    let pos = 0;
    g.clearGroups();
    for (const [mi, lista] of porMat) {
      const ini = pos;
      for (const gr of lista) { const fim = Math.min(velho.length, gr.start + gr.count); novo.set(velho.subarray(gr.start, fim), pos); pos += fim - gr.start; }
      g.addGroup(ini, pos - ini, mi);
    }
    g.setIndex(new window.THREE.BufferAttribute(novo.slice(0, pos), 1));
  }

  // ── O arquivo .glb por dentro ────────────────────────────────────────

  function abrirGLB(buffer) {
    const v = new DataView(buffer), tj = v.getUint32(12, true), ib = 20 + tj;
    return { json: JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, tj))), bin: new Uint8Array(buffer, ib + 8, v.getUint32(ib, true)) };
  }
  /** Monta o .glb de novo. trocas: Map(índice da bufferView → Blob ou Uint8Array com o conteúdo novo). */
  function fecharGLB(json, bin, trocas) {
    const partes = [];
    let pos = 0;
    const encher = () => { const s = (4 - (pos % 4)) % 4; if (s) { partes.push(new Uint8Array(s)); pos += s; } };
    json.bufferViews.forEach((bv, i) => {
      const dados = trocas.get(i) || bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength);
      encher();
      bv.byteOffset = pos;
      bv.byteLength = dados.size !== undefined ? dados.size : dados.length;
      partes.push(dados);
      pos += bv.byteLength;
    });
    encher();
    json.buffers = [{ byteLength: pos }];
    const texto = new TextEncoder().encode(JSON.stringify(json)), sobra = (4 - (texto.length % 4)) % 4;
    const cab = new DataView(new ArrayBuffer(20)), cabBin = new DataView(new ArrayBuffer(8));
    cab.setUint32(0, 0x46546c67, true); cab.setUint32(4, 2, true); cab.setUint32(8, 20 + texto.length + sobra + 8 + pos, true);
    cab.setUint32(12, texto.length + sobra, true); cab.setUint32(16, 0x4e4f534a, true);
    cabBin.setUint32(0, pos, true); cabBin.setUint32(4, 0x004e4942, true);
    return new Blob([cab, texto, new Uint8Array(sobra).fill(0x20), cabBin, ...partes], { type: "model/gltf-binary" });
  }

  // ── As roupas de outros arquivos, vestidas no corpo ───────────────────
  // Uma roupa do pacote (outro .fbx, feito para este corpo) tem um esqueleto com os mesmos nomes, mas pode vir em outra
  // escala (outra unidade, a armadura com outra escala no Blender), em outro lugar ou em outra pose (A em vez de T).
  // Presa nos ossos da personagem com as matrizes do arquivo dela, ela encolhia ou ficava dentro do corpo. Aqui a roupa
  // é medida pelos ossos: o tamanho e o lugar pelos ossos que batem (o melhor ajuste), e cada ponto segue o osso dele
  // até o osso da personagem (o lugar e a direção do osso). Depois, os pontos que ainda ficam dentro do corpo saem.

  /** Os pontos de uma malha com pele, no mundo, como o Unity desenha (os ossos × a pose de ligação): {pos, nor, K}. */
  function pontosComPele(m) {
    const T = window.THREE, g = m.geometry, pos = g.attributes.position, nor = g.attributes.normal;
    const idx = g.attributes.skinIndex, peso = g.attributes.skinWeight, ossos = m.skeleton.bones, inv = m.skeleton.boneInverses;
    if (!idx || !peso) {
      const p = new Float32Array(pos.count * 3), n = nor ? new Float32Array(pos.count * 3) : null, v = new T.Vector3(), N = new T.Matrix3().getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).toArray(p, i * 3); if (n) v.fromBufferAttribute(nor, i).applyMatrix3(N).normalize().toArray(n, i * 3); }
      return { pos: p, nor: n, K: ossos.map(() => m.matrixWorld.clone()) };
    }
    const K = ossos.map((b, j) => new T.Matrix4().multiplyMatrices(b.matrixWorld, inv[j]).multiply(m.bindMatrix));
    const N = K.map((k) => new T.Matrix3().getNormalMatrix(k));
    const p = new Float32Array(pos.count * 3), n = nor ? new Float32Array(pos.count * 3) : null;
    const v = new T.Vector3(), a = new T.Vector3(), w = new T.Vector3(), s = new T.Vector3(), sn = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i); if (n) w.fromBufferAttribute(nor, i);
      s.set(0, 0, 0); sn.set(0, 0, 0);
      let total = 0;
      for (let c = 0; c < 4; c++) {
        const k = peso.getComponent(i, c);
        if (!(k > 0)) continue;
        const j = idx.getComponent(i, c);
        if (!K[j]) continue;
        s.addScaledVector(a.copy(v).applyMatrix4(K[j]), k);
        if (n) sn.addScaledVector(a.copy(w).applyMatrix3(N[j]), k);
        total += k;
      }
      if (total > 0) { s.multiplyScalar(1 / total); } else s.copy(v).applyMatrix4(m.matrixWorld);
      s.toArray(p, i * 3);
      if (n) sn.normalize().toArray(n, i * 3);
    }
    return { pos: p, nor: n, K };
  }

  /**
   * Veste uma malha com pele (de outro arquivo) nos ossos da personagem: encaixe = {s, t (o tamanho e o lugar), girar:
   * Map osso da roupa → {de, para, giro}}. A malha fica filha de `objeto`, presa em `novos` (os ossos da personagem, na
   * mesma ordem dos dela), com os pontos já no lugar.
   */
  function vestirMalha(m, novos, objeto, encaixe) {
    const T = window.THREE, g = m.geometry.clone(), ossos = m.skeleton.bones;
    const { pos: p, nor: n, K } = pontosComPele(m);
    const idx = g.attributes.skinIndex, peso = g.attributes.skinWeight;
    const local = new T.Matrix4().copy(objeto.matrixWorld).invert(), localN = new T.Matrix3().getNormalMatrix(local);
    const pos = g.attributes.position, nor = g.attributes.normal;
    const v = new T.Vector3(), v1 = new T.Vector3(), r = new T.Vector3(), a = new T.Vector3(), w = new T.Vector3(), rn = new T.Vector3(), nr = new T.Vector3();
    const giros = ossos.map((b) => encaixe.girar.get(b) || null);
    // um ponto da roupa (no mundo dela) → no corpo: tamanho e lugar, e depois cada osso leva o ponto ao osso da personagem
    const levar = (i, ponto, normal, saidaP, saidaN) => {
      v1.copy(ponto).applyQuaternion(encaixe.R).multiplyScalar(encaixe.s).add(encaixe.t);
      saidaP.set(0, 0, 0); if (saidaN) { saidaN.set(0, 0, 0); nr.copy(normal).applyQuaternion(encaixe.R); }
      let total = 0;
      for (let c = 0; c < 4; c++) {
        const k = peso.getComponent(i, c);
        if (!(k > 0)) continue;
        const gj = giros[idx.getComponent(i, c)];
        if (!gj) { saidaP.addScaledVector(v1, k); if (saidaN) saidaN.addScaledVector(nr, k); total += k; continue; }
        saidaP.addScaledVector(a.copy(v1).sub(gj.de).applyQuaternion(gj.giro).add(gj.para), k);
        if (saidaN) saidaN.addScaledVector(a.copy(nr).applyQuaternion(gj.giro), k);
        total += k;
      }
      if (total > 0) saidaP.multiplyScalar(1 / total); else saidaP.copy(v1);
      if (saidaN) { if (total > 0) saidaN.normalize(); else saidaN.copy(nr); }
    };
    for (let i = 0; i < pos.count; i++) {
      v.fromArray(p, i * 3);
      if (n) w.fromArray(n, i * 3);
      levar(i, v, w, r, n ? rn : null);
      r.applyMatrix4(local);
      pos.setXYZ(i, r.x, r.y, r.z);
      if (n && nor) { rn.applyMatrix3(localN).normalize(); nor.setXYZ(i, rn.x, rn.y, rn.z); }
    }
    // as formas (shape keys): pelo mesmo caminho (relativas: só a parte linear; absolutas: como os pontos)
    const formas = g.morphAttributes.position || [];
    if (formas.length) {
      const L = K.map((k) => new T.Matrix3().setFromMatrix4(k)), b = new T.Vector3(), d = new T.Vector3(), localL = new T.Matrix3().setFromMatrix4(local);
      g.morphAttributes.position = formas.map((f) => {
        const nova = f.clone();
        for (let i = 0; i < f.count; i++) {
          // a forma no mundo da roupa (a mesma mistura de ossos do ponto)
          d.set(0, 0, 0); let total = 0;
          b.fromBufferAttribute(f, i);
          for (let c = 0; c < 4; c++) {
            const k = peso.getComponent(i, c), j = idx.getComponent(i, c);
            if (!(k > 0) || !K[j]) continue;
            d.addScaledVector(a.copy(b).applyMatrix3(L[j]), k); total += k;
          }
          if (total > 0) d.multiplyScalar(1 / total);
          if (g.morphTargetsRelative) {
            // a diferença: no tamanho da roupa, girada como os ossos do ponto
            r.set(0, 0, 0); let tt = 0;
            d.applyQuaternion(encaixe.R);
            for (let c = 0; c < 4; c++) {
              const k = peso.getComponent(i, c);
              if (!(k > 0)) continue;
              const gj = giros[idx.getComponent(i, c)];
              r.addScaledVector(gj ? rn.copy(d).applyQuaternion(gj.giro) : d, k); tt += k;
            }
            if (tt > 0) r.multiplyScalar(encaixe.s / tt); else r.copy(d).multiplyScalar(encaixe.s);
            a.copy(r).applyMatrix3(localL);
          } else {
            v.fromBufferAttribute(f, i);
            let tt = 0; r.set(0, 0, 0);
            for (let c = 0; c < 4; c++) { const k = peso.getComponent(i, c), j = idx.getComponent(i, c); if (!(k > 0) || !K[j]) continue; r.addScaledVector(a.copy(v).applyMatrix4(K[j]), k); tt += k; }
            if (tt > 0) r.multiplyScalar(1 / tt);
            levar(i, r, w, b, null);
            a.copy(b).applyMatrix4(local);
          }
          nova.setXYZ(i, a.x, a.y, a.z);
        }
        return nova;
      });
      delete g.morphAttributes.normal;
    }
    if (g.attributes.tangent) g.deleteAttribute("tangent");
    g.computeBoundingBox(); g.computeBoundingSphere();
    if (m.parent) m.parent.remove(m);
    objeto.add(m);
    m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1);
    m.updateMatrixWorld(true);
    m.geometry = g;
    m.bind(new T.Skeleton(novos), m.matrixWorld.clone()); // (as inversas: os ossos da personagem como estão agora)
  }

  /**
   * O encaixe de uma roupa nos ossos da personagem, pelos ossos com o mesmo nome: {s, t, girar, erro}. s e t: o melhor
   * tamanho e lugar (mínimos quadrados); girar: para cada osso, de onde ele está (depois do tamanho) para onde fica, e o
   * giro que leva a direção dele (até os filhos) à direção do osso da personagem.
   */
  function medirEncaixe(ossosDaRoupa, ossosBase) {
    const T = window.THREE, pares = [];
    const lugar = (o) => new T.Vector3().setFromMatrixPosition(o.matrixWorld);
    for (const b of ossosDaRoupa) { const a = ossosBase.get(b.name); if (a) pares.push([b, a, lugar(b), lugar(a)]); }
    const mb = new T.Vector3(), ma = new T.Vector3();
    for (const [, , pb, pa] of pares) { mb.add(pb); ma.add(pa); }
    if (pares.length) { mb.divideScalar(pares.length); ma.divideScalar(pares.length); }
    // o giro (método de Horn: o quatérnio do maior autovalor), depois o tamanho e o lugar
    const R = new T.Quaternion();
    if (pares.length >= 3) {
      const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (const [, , pb, pa] of pares) {
        const b = [pb.x - mb.x, pb.y - mb.y, pb.z - mb.z], a = [pa.x - ma.x, pa.y - ma.y, pa.z - ma.z];
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) S[i][j] += b[i] * a[j];
      }
      const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = S;
      const N = [[xx + yy + zz, yz - zy, zx - xz, xy - yx], [yz - zy, xx - yy - zz, xy + yx, zx + xz], [zx - xz, xy + yx, -xx + yy - zz, yz + zy], [xy - yx, zx + xz, yz + zy, -xx - yy + zz]];
      const desloc = N.flat().reduce((x, y) => x + Math.abs(y), 0) || 1;
      let q = [1, 0.01, 0.02, 0.03];
      for (let it = 0; it < 400; it++) {
        const nq = N.map((l, i) => l.reduce((x, y, j) => x + y * q[j], 0) + desloc * q[i]);
        const n = Math.hypot(...nq) || 1;
        q = nq.map((x) => x / n);
      }
      R.set(q[1], q[2], q[3], q[0]).normalize();
      if (2 * Math.acos(Math.min(1, Math.abs(R.w))) < 0.017) R.identity(); // (menos de 1°: é o mesmo jeito)
    }
    let cima = 0, baixo = 0;
    for (const [, , pb, pa] of pares) { const db = pb.clone().sub(mb).applyQuaternion(R), da = pa.clone().sub(ma); cima += db.dot(da); baixo += db.lengthSq(); }
    let s = pares.length >= 3 && baixo > 1e-12 && cima > 0 ? cima / baixo : 1;
    if (!Number.isFinite(s) || s < 1e-3 || s > 1e3) s = 1;
    const t = ma.clone().sub(mb.clone().applyQuaternion(R).multiplyScalar(s));
    const levarPonto = (p) => p.clone().applyQuaternion(R).multiplyScalar(s).add(t);
    const girar = new Map(), porOsso = new Map(pares.map((x) => [x[0], x]));
    let erro = 0;
    for (const [b, a, pb, pa] of pares) {
      const de = levarPonto(pb);
      erro = Math.max(erro, de.distanceTo(pa));
      // a direção do osso: até a média dos filhos que batem (o mesmo nome dos dois lados)
      const filhos = b.children.filter((f) => f.isBone && porOsso.has(f));
      let giro = new T.Quaternion();
      if (filhos.length) {
        const fb = new T.Vector3(), fa = new T.Vector3();
        for (const f of filhos) { const [, , qb, qa] = porOsso.get(f); fb.add(levarPonto(qb)); fa.add(qa); }
        fb.divideScalar(filhos.length).sub(de); fa.divideScalar(filhos.length).sub(pa);
        if (fb.lengthSq() > 1e-12 && fa.lengthSq() > 1e-12) giro = new T.Quaternion().setFromUnitVectors(fb.normalize(), fa.normalize());
      }
      girar.set(b, { de, para: pa.clone(), giro, temFilhos: filhos.length > 0 });
    }
    // as pontas (sem filhos): giram como o pai
    for (const [b, x] of girar) {
      if (x.temFilhos) continue;
      for (let p = b.parent; p; p = p.parent) { const y = girar.get(p); if (y && y.temFilhos) { x.giro = y.giro.clone(); break; } }
    }
    return { s, R, t, girar, erro, pares: pares.length };
  }

  /**
   * Os pontos de roupa que ficam dentro do corpo (ou rentes demais) saem para fora, pela normal do corpo, com uma folga
   * pequena; os vizinhos acompanham um pouco (sem degraus). corpo: as malhas com pele do corpo da personagem. → quantos
   * pontos saíram.
   */
  function tirarDoCorpo(roupas, corpo, objeto) {
    const T = window.THREE;
    if (!roupas.length || !corpo.length) return 0;
    // o corpo: os triângulos (no mundo, na pose de agora), cada um com a normal para fora
    const tris = [];
    let minY = Infinity, maxY = -Infinity;
    const A = new T.Vector3(), B = new T.Vector3(), Cc = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), fn = new T.Vector3(), vn = new T.Vector3();
    for (const m of corpo) {
      const { pos: p, nor: n } = pontosComPele(m), g = m.geometry, cont = p.length / 3, tri = g.index ? g.index.count : cont;
      for (let i = 1; i < p.length; i += 3) { minY = Math.min(minY, p[i]); maxY = Math.max(maxY, p[i]); }
      for (let f = 0; f + 2 < tri; f += 3) {
        const i0 = g.index ? g.index.getX(f) : f, i1 = g.index ? g.index.getX(f + 1) : f + 1, i2 = g.index ? g.index.getX(f + 2) : f + 2;
        A.fromArray(p, i0 * 3); B.fromArray(p, i1 * 3); Cc.fromArray(p, i2 * 3);
        fn.crossVectors(e1.subVectors(B, A), e2.subVectors(Cc, A));
        if (fn.lengthSq() < 1e-20) continue;
        fn.normalize();
        // (a ordem dos cantos pode vir ao contrário: vale o lado das normais dos pontos)
        if (n) { vn.fromArray(n, i0 * 3).add(e1.fromArray(n, i1 * 3)).add(e2.fromArray(n, i2 * 3)); if (vn.dot(fn) < 0) fn.negate(); }
        tris.push([A.clone(), B.clone(), Cc.clone(), fn.clone()]);
      }
    }
    const h = maxY - minY;
    if (!(h > 0) || !tris.length) return 0;
    const q = h * 1e-4, chave = (x, y, z) => Math.round(x / q) + "," + Math.round(y / q) + "," + Math.round(z / q);
    // a grade: cada triângulo nas células perto dele (a caixa dele mais uma célula)
    const lado = h * 0.02, grade = new Map(), cel = (x) => Math.floor(x / lado);
    tris.forEach(([a, b, c], id) => {
      const x0 = cel(Math.min(a.x, b.x, c.x)) - 1, x1 = cel(Math.max(a.x, b.x, c.x)) + 1, y0 = cel(Math.min(a.y, b.y, c.y)) - 1, y1 = cel(Math.max(a.y, b.y, c.y)) + 1;
      const z0 = cel(Math.min(a.z, b.z, c.z)) - 1, z1 = cel(Math.max(a.z, b.z, c.z)) + 1;
      if ((x1 - x0 + 1) * (y1 - y0 + 1) * (z1 - z0 + 1) > 20000) return; // (um triângulo enorme: um chão, não o corpo)
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
        const k = x + "," + y + "," + z;
        if (!grade.has(k)) grade.set(k, []);
        grade.get(k).push(id);
      }
    });
    const folga = h * 0.002, fundo = lado; // (rente: ~3 mm numa pessoa de 1,6 m; mais fundo que ~3 cm não é a roupa entrando)
    const triangulo = new T.Triangle(), perto = new T.Vector3(), alvo = new T.Vector3(), ponto = new T.Vector3();
    const empurrao = (x, y, z, saida) => {
      saida.set(0, 0, 0);
      const l = grade.get(cel(x) + "," + cel(y) + "," + cel(z));
      if (!l) return false;
      ponto.set(x, y, z);
      let melhor = null, dist = lado * lado;
      for (const id of l) {
        const t = tris[id];
        triangulo.set(t[0], t[1], t[2]).closestPointToPoint(ponto, alvo);
        const d = alvo.distanceToSquared(ponto);
        if (d < dist) { dist = d; melhor = t; perto.copy(alvo); }
      }
      if (!melhor) return false;
      const d = ponto.clone().sub(perto).dot(melhor[3]);
      if (d >= folga || d < -fundo) return false;
      saida.copy(melhor[3]).multiplyScalar(folga - d);
      return true;
    };
    const local = new T.Matrix4().copy(objeto.matrixWorld).invert(), linear = new T.Matrix3().setFromMatrix4(local);
    let saiu = 0;
    for (const m of roupas) {
      const p = pontosComPele(m).pos, g = m.geometry, pos = g.attributes.position, cont = pos.count;
      // os pontos da roupa soldados pelo lugar (no .fbx cada canto de face é um ponto): o mesmo empurrão para todos
      const ids = new Int32Array(cont), unicos = [], mapa = new Map();
      for (let i = 0; i < cont; i++) {
        const ch = chave(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
        let id = mapa.get(ch);
        if (id === undefined) { id = unicos.length; mapa.set(ch, id); unicos.push(i); }
        ids[i] = id;
      }
      const n = unicos.length, desl = new Float32Array(n * 3), tem = new Uint8Array(n), v = new T.Vector3();
      for (let u = 0; u < n; u++) { const i = unicos[u]; if (empurrao(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], v)) { v.toArray(desl, u * 3); tem[u] = 1; } }
      if (!tem.some(Boolean)) continue;
      // os vizinhos (pelas faces) acompanham: duas passadas, cada ponto fica com o maior entre o dele e metade da média
      const viz = Array.from({ length: n }, () => []);
      const tri = g.index ? g.index.count : cont;
      for (let f = 0; f + 2 < tri; f += 3) {
        const t3 = [0, 1, 2].map((o) => ids[g.index ? g.index.getX(f + o) : f + o]);
        for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) if (x !== y && t3[x] !== t3[y]) viz[t3[x]].push(t3[y]);
      }
      for (let passo = 0; passo < 2; passo++) {
        const novo = desl.slice();
        for (let u = 0; u < n; u++) {
          const l = viz[u];
          if (!l.length) continue;
          let sx = 0, sy = 0, sz = 0;
          for (const o of l) { sx += desl[o * 3]; sy += desl[o * 3 + 1]; sz += desl[o * 3 + 2]; }
          sx *= 0.5 / l.length; sy *= 0.5 / l.length; sz *= 0.5 / l.length;
          if (sx * sx + sy * sy + sz * sz > desl[u * 3] ** 2 + desl[u * 3 + 1] ** 2 + desl[u * 3 + 2] ** 2) { novo[u * 3] = sx; novo[u * 3 + 1] = sy; novo[u * 3 + 2] = sz; }
        }
        desl.set(novo);
      }
      saiu += tem.reduce((x, y) => x + y, 0);
      // a malha já está presa nos ossos com os pontos no espaço de `objeto` (vestirMalha): o empurrão vai direto
      for (let i = 0; i < cont; i++) {
        const u = ids[i];
        v.fromArray(desl, u * 3);
        if (!v.x && !v.y && !v.z) continue;
        v.applyMatrix3(linear);
        pos.setXYZ(i, pos.getX(i) + v.x, pos.getY(i) + v.y, pos.getZ(i) + v.z);
      }
      pos.needsUpdate = true;
      g.computeBoundingBox(); g.computeBoundingSphere();
    }
    return saiu;
  }

  // ── A conversão ──────────────────────────────────────────────────────

  C.avatar = {
    MODELO,
    ACEITAR: ".unitypackage,.fbx,.glb,.blend",
    OBRIGATORIOS, OSSOS_DA_JANELA, nomeDoOsso: (n) => nomeDoOsso(n),
    lerMat, modoAlfa, lerMetaDoModelo, lerTGA, lerPSD, acharExpressoes, ossoDoUnity,

    /** O pacote tem cara de avatar (e não de cenário)? Um .vrm dentro, ou um modelo que o Unity marcou como pessoa. */
    pareceAvatar(arquivos) {
      const metas = arquivos.metas || new Map();
      return [...arquivos.keys()].some((n) => /\.vrm$/i.test(n) || (/\.fbx$/i.test(n) && metas.has(n) && lerMetaDoModelo(metas.get(n)).pessoa));
    },
    /** Os modelos do pacote que podem ser o avatar, do mais provável para o menos. */
    candidatos(arquivos) {
      const metas = arquivos.metas || new Map();
      const nota = (n) => (metas.has(n) && lerMetaDoModelo(metas.get(n)).pessoa ? 0 : 2) + (/anim|motion|pose|prop|weapon|item|accessor|effect|particle|collider/i.test(base(n)) ? 1 : 0);
      return [...arquivos.keys()].filter((n) => MODELO.test(n) && !/(^|\/)(__MACOSX|\.)/.test(n)).sort((a, b) => nota(a) - nota(b) || arquivos.get(b).size - arquivos.get(a).size);
    },

    /**
     * Converte o modelo `principal` do pacote (Map caminho → Blob; de um .unitypackage vem com .metas e .guids)
     * num .vrm. Devolve {vrm: Blob, nome, resumo: {...}, avisos: [texto]}.
     */
    async paraVRM(arquivos, principal, { nome, aoProgresso = () => {}, juntos = [], ossos: ossosEscolhidos = null, texturas: escolhaTex = null, ajudaIA = false } = {}) {
      // as texturas (página Conversão): tamanho máximo e formato; "original" (ou nada) mantém PNG/JPEG como vieram
      const tex = escolhaTex && C.conversor ? C.conversor.texturasEscolhidas(escolhaTex) : null, regravar = !!(tex && tex.formato !== "original");
      await C.prepararVRM();
      const T = window.THREE, V = window.CompanhiaVRM, avisos = [];
      if (ext(principal) === "blend") {
        // .blend: vira .glb com a pele (o esqueleto do arquivo, ou refeito pelos grupos de vértices) e segue como um .glb
        aoProgresso(0.03, "Lendo o .blend...");
        const r = await C.conversor.paraGLB(arquivos, principal, { personagem: true });
        avisos.push(...r.avisos.filter((a) => !/^Convertido pelo leitor próprio/.test(a)));
        const glb = principal.replace(/\.blend$/i, ".glb");
        const novos = new Map(arquivos);
        novos.metas = arquivos.metas; novos.guids = arquivos.guids;
        novos.set(glb, r.glb);
        arquivos = novos;
        principal = glb;
        nome = nome || semExt(principal);
      }
      const blob = arquivos.get(principal), tipo = ext(principal);
      if (!blob) throw new Error("Não achei o arquivo " + principal + ".");
      const metas = arquivos.metas || new Map(), guids = arquivos.guids || new Map();
      const meta = metas.has(principal) ? lerMetaDoModelo(metas.get(principal)) : { humano: [], materiais: {}, pessoa: false };
      nome = nome || semExt(principal);

      // 1. abrir o modelo
      aoProgresso(0.05, "Lendo o modelo...");
      const pedidos = new Map(), urls = [], porNome = new Map([...arquivos.keys()].map((n) => [base(n).toLowerCase(), n]));
      const gerente = new T.LoadingManager(), andamento = { carregados: 0, total: 0 };
      gerente.onProgress = (_, carregados, total) => { andamento.carregados = carregados; andamento.total = total; };
      const pontinho = new Blob([Uint8Array.from(atob(PIXEL.split(",")[1]), (c) => c.charCodeAt(0))], { type: "image/png" });
      gerente.setURLModifier((url) => {
        if (/^data:/i.test(url) || urls.includes(url) || /^blob:[^/]*\/\/[^/]+\/[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(url)) return url;
        let limpo = url;
        try { limpo = decodeURIComponent(url); } catch (e) { /* fica como veio */ }
        const achado = porNome.get(base(limpo.replace(/[?#].*$/, "")).toLowerCase());
        if (!achado) return PIXEL; // textura que não veio no pacote
        // o navegador não abre TGA nem PSD: o modelo recebe um pontinho no lugar, com um endereço só dele, e a
        // imagem de verdade é lida depois (abrirImagem), quando o material é refeito
        const u = URL.createObjectURL(/\.(png|jpe?g|webp|bmp|gif|bin)$/i.test(achado) ? arquivos.get(achado) : pontinho);
        urls.push(u);
        pedidos.set(u, achado);
        return u;
      });
      let objeto;
      try {
        if (tipo === "fbx") objeto = new V.FBXLoader(gerente).parse(await blob.arrayBuffer(), "");
        else if (tipo === "glb" || tipo === "gltf") {
          const carregador = C.carregadorGLTF(gerente);
          const u = URL.createObjectURL(blob);
          urls.push(u);
          try { objeto = (await carregador.loadAsync(u)).scene; } finally { carregador.soltar(); }
        } else throw new Error("Não sei converter avatares ." + tipo + " (use .fbx, .glb ou o .unitypackage).");
      } catch (e) {
        throw /^Não sei/.test(e.message) ? e : new Error(`Não consegui ler o modelo ${base(principal)}: ${(e && e.message) || e}`);
      }
      for (let i = 0; i < 150 && andamento.carregados < andamento.total; i++) await LNUX.esperar(100); // as texturas embutidas terminam de chegar
      await LNUX.esperar(40);
      const ehFBX = tipo === "fbx";
      // o carregador de .fbx repete o osso usado por mais de uma malha (a cópia vira filha do primeiro, no mesmo lugar e
      // com o mesmo nome): fica um osso só, senão cada malha seguiria um esqueleto diferente
      if (ehFBX) {
        const mesmo = (b) => { let o = b; while (o.parent && o.parent.isBone && o.ID !== undefined && o.parent.ID === o.ID) o = o.parent; return o; };
        const copias = new Set();
        objeto.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.bones = o.skeleton.bones.map((b) => { const m = mesmo(b); if (m !== b) copias.add(b); return m; }); });
        for (const b of copias) { for (const f of [...b.children]) b.parent.add(f); b.parent.remove(b); }
      }
      objeto.updateMatrixWorld(true);
      // as peças de outros arquivos do pacote (roupas, cabelos, acessórios feitos para este corpo): entram na personagem
      let pecasJuntas = 0;
      if (juntos.length) {
        const ossosBase = new Map();
        objeto.traverse((o) => { if (o.isBone && !ossosBase.has(o.name)) ossosBase.set(o.name, o); });
        // o corpo (para tirar as roupas de dentro dele): as malhas com pele do arquivo principal com nome de corpo, ou a maior
        const comPeleBase = [];
        objeto.traverse((o) => { if (o.isSkinnedMesh && o.skeleton && o.geometry && o.geometry.attributes.position) comPeleBase.push(o); });
        let corpo = comPeleBase.filter((m) => /body|素体|karada|corpo|skin/i.test(m.name) && !/hair|cloth|wear|shoe|sock|skirt|shirt|pant|acc|髪|服/i.test(m.name));
        if (!corpo.length && comPeleBase.length) corpo = [comPeleBase.reduce((a, b) => (b.geometry.attributes.position.count > a.geometry.attributes.position.count ? b : a))];
        const vestidas = [];
        for (const extra of juntos) {
          const b2 = arquivos.get(extra);
          if (!b2) continue;
          let o2;
          try {
            if (ext(extra) === "fbx") o2 = new V.FBXLoader(gerente).parse(await b2.arrayBuffer(), "");
            else if (ext(extra) === "glb" || ext(extra) === "gltf") {
              const carregador = C.carregadorGLTF(gerente), u = URL.createObjectURL(b2);
              urls.push(u);
              try { o2 = (await carregador.loadAsync(u)).scene; } finally { carregador.soltar(); }
            } else { avisos.push(`${base(extra)}: só peças .fbx ou .glb entram junto da personagem.`); continue; }
          } catch (e) { avisos.push(`${base(extra)} não abriu: ${(e && e.message) || e}`); continue; }
          // na mesma escala da personagem (os .fbx podem vir em outra unidade)
          if (ehFBX && ext(extra) === "fbx" && o2.userData.unitScaleFactor && objeto.userData.unitScaleFactor) o2.scale.multiplyScalar(o2.userData.unitScaleFactor / objeto.userData.unitScaleFactor);
          o2.updateMatrixWorld(true);
          const pecas = [];
          o2.traverse((m) => { if (m.isMesh && m.geometry && m.geometry.attributes.position) pecas.push(m); });
          let presas = 0;
          // feita para este corpo? os ossos das malhas com pele precisam bater (pelo nome) com os da personagem; uma
          // peça de outro boneco (o casaco de outro avatar que veio no mesmo pacote) fica de fora
          const ossosDaPeca = new Set();
          for (const m of pecas) if (m.isSkinnedMesh && m.skeleton) for (const b of m.skeleton.bones) if (b) ossosDaPeca.add(b.name);
          const batem = [...ossosDaPeca].filter((n) => ossosBase.has(n)).length;
          if (ossosDaPeca.size && batem < ossosDaPeca.size * 0.6) {
            avisos.push(`${base(extra)} não foi feito para este corpo (só ${batem} de ${ossosDaPeca.size} ossos batem com os da personagem): ficou de fora.`);
            continue;
          }
          // o tamanho, o lugar e a pose da roupa, medidos pelos ossos com o mesmo nome dos da personagem
          const daRoupa = new Set();
          for (const m of pecas) if (m.isSkinnedMesh && m.skeleton && m.skeleton.bones.every((b) => b && ossosBase.has(b.name))) for (const b of m.skeleton.bones) daRoupa.add(b);
          const encaixe = daRoupa.size ? medirEncaixe([...daRoupa], ossosBase) : null;
          const ehCabelo = /hair|髪|kami|bang|fringe/i.test(base(extra));
          for (const m of pecas) {
            if (m.isSkinnedMesh && m.skeleton) {
              const novos = m.skeleton.bones.map((b) => b && ossosBase.get(b.name));
              if (novos.every(Boolean)) {
                // o mesmo esqueleto (pelos nomes): a peça vai para o corpo e segue os ossos da personagem
                vestirMalha(m, novos, objeto, encaixe);
                if (!ehCabelo && !/hair|髪/i.test(m.name)) vestidas.push(m); // (o cabelo entra na cabeça de propósito)
                presas++;
                continue;
              }
            }
            // uma peça rígida (um chapéu, uma arma): vai no osso da personagem com o nome do osso em que estava. Uma
            // malha com pele cujos ossos não batem todos vira uma malha comum (presa a esqueleto de fora, ela quebraria
            // o arquivo: "setting 'isBone'")
            let pai = m.parent;
            while (pai && !(pai.isBone && ossosBase.has(pai.name))) pai = pai.parent;
            let peca = m;
            if (m.isSkinnedMesh) {
              peca = new T.Mesh(m.geometry, m.material);
              peca.name = m.name;
              m.updateMatrixWorld(true);
              peca.applyMatrix4(m.matrixWorld);
              if (m.parent) m.parent.remove(m);
              objeto.add(peca);
              objeto.updateMatrixWorld(true);
              peca.applyMatrix4(new T.Matrix4().copy(objeto.matrixWorld).invert());
            }
            (pai ? ossosBase.get(pai.name) : objeto).attach(peca);
            presas++;
          }
          if (presas) pecasJuntas++;
          else avisos.push(`${base(extra)} não tem malhas para juntar.`);
          if (presas && encaixe && Math.abs(encaixe.s - 1) > 0.02)
            avisos.push(`${base(extra)}: veio em outro tamanho; ajustada ao corpo pelos ossos (tamanho ×${encaixe.s.toPrecision(3)}).`);
        }
        objeto.updateMatrixWorld(true);
        // o que ainda ficou dentro do corpo sai, com uma folga pequena
        try {
          const saiu = tirarDoCorpo(vestidas, corpo, objeto);
          if (saiu) avisos.push(`Roupas: ${saiu} pontos que entravam no corpo foram para fora (dá para ajustar mais em Personagem › Editor de personagem › Tamanho e lugar).`);
        } catch (e) { console.warn("roupas: tirar do corpo", e); }
      }

      // 2. malhas e ossos
      const malhas = [], comPele = [], ossos = [];
      objeto.traverse((o) => {
        if (o.isCamera || o.isLight) return;
        if (o.isMesh && o.geometry && o.geometry.attributes.position) { malhas.push(o); if (o.isSkinnedMesh && o.skeleton && o.skeleton.bones.length) comPele.push(o); }
      });
      if (!comPele.length) throw new Error(`"${base(principal)}" não tem esqueleto (nenhuma malha presa em ossos), então não dá para virar personagem. Se é um cenário, abra em Movimento › Cenário. ` +
        "Se é uma personagem do Blender sem rig: no Blender, selecione o corpo e depois a armadura, Ctrl+P › Com pesos automáticos (With Automatic Weights), e salve.");
      const ehOsso = new Set();
      for (const m of comPele) for (const b of m.skeleton.bones) ehOsso.add(b);
      objeto.traverse((o) => { if (o.isBone) ehOsso.add(o); });
      objeto.traverse((o) => { if (ehOsso.has(o)) ossos.push(o); });
      // nomes: únicos e não vazios (os índices do glTF são achados pelo nome depois de exportar)
      const usados = new Set();
      objeto.traverse((o) => {
        let n = o.name || (o.isMesh ? "Malha" : "No"), k = 2;
        while (usados.has(n)) n = `${o.name || "No"}_${k++}`;
        usados.add(n);
        o.name = n;
      });

      // 3. quais ossos são os de uma pessoa
      const original = (o) => (o.userData && o.userData.originalName) || o.name;
      const porNomeDeOsso = new Map();
      for (const o of ossos) { porNomeDeOsso.set(o.name, o); porNomeDeOsso.set(original(o), o); porNomeDeOsso.set(T.PropertyBinding.sanitizeNodeName(original(o)), o); }
      const validos = new Set(C.OSSOS_VRM || []);
      let mapa = {}, comoMapeou = "pelos nomes dos ossos";
      if (meta.humano.length) {
        for (const { osso, humano } of meta.humano) {
          const vrm = ossoDoUnity(humano), no = porNomeDeOsso.get(osso) || porNomeDeOsso.get(T.PropertyBinding.sanitizeNodeName(osso));
          if (no && validos.has(vrm) && !mapa[vrm]) mapa[vrm] = no;
        }
        comoMapeou = "pela ficha do Unity (.meta)";
      }
      if (OBRIGATORIOS.some((n) => !mapa[n])) {
        const lista = ossos.map((o) => ({ nome: original(o), pai: o.parent && ehOsso.has(o.parent) ? original(o.parent) : null }));
        const palpite = C.mapearOssos(lista), pelosNomes = {};
        for (const [vrm, n] of Object.entries(palpite)) { const no = porNomeDeOsso.get(n); if (no && validos.has(vrm)) pelosNomes[vrm] = no; }
        if (OBRIGATORIOS.filter((n) => !pelosNomes[n]).length <= OBRIGATORIOS.filter((n) => !mapa[n]).length) { mapa = { ...pelosNomes, ...mapa }; if (!meta.humano.length) comoMapeou = "pelos nomes dos ossos"; }
      }
      // os olhos (o reconhecimento pelos nomes pula; servem para ela olhar para a pessoa)
      const jaUsados = new Set(Object.values(mapa));
      for (const o of ossos) {
        if (jaUsados.has(o) || !/eye|目|瞳/i.test(original(o)) || /brow|lid|lash|high|shadow|white|line|まゆ|眉|ball_end|_end$/i.test(original(o))) continue;
        const lado = C.ladoDoOsso ? C.ladoDoOsso(original(o)) : null;
        if (lado && !mapa[lado + "Eye"] && mapa.head && (function sobe(x) { return x === mapa.head || (x.parent && sobe(x.parent)); })(o)) { mapa[lado + "Eye"] = o; jaUsados.add(o); }
      }
      // os ossos escolhidos à mão (janela "Escolher os ossos"): valem por cima do reconhecimento; "" tira o osso
      if (ossosEscolhidos) {
        for (const [vrm, n] of Object.entries(ossosEscolhidos)) {
          if (!validos.has(vrm)) continue;
          const no = n ? porNomeDeOsso.get(n) : null;
          if (no) mapa[vrm] = no; else delete mapa[vrm];
        }
        comoMapeou = "escolhidos à mão";
      }
      if (!mapa.leftEye || !mapa.rightEye) { delete mapa.leftEye; delete mapa.rightEye; }
      if (mapa.upperChest && !mapa.chest) { mapa.chest = mapa.upperChest; delete mapa.upperChest; }
      const faltam = OBRIGATORIOS.filter((n) => !mapa[n]);
      if (faltam.length) {
        const e = new Error(`Não reconheci o esqueleto de uma pessoa em "${base(principal)}": ${faltam.length === OBRIGATORIOS.length ? "nenhum osso bateu" : "faltou " + faltam.map(nomeDoOsso).join(", ")}. ` +
          `Ossos do arquivo: ${ossos.slice(0, 14).map(original).join(", ")}${ossos.length > 14 ? "..." : ""}. Se o pacote tem outro modelo, escolha ele; se é um cenário, abra em Movimento › Cenário.`);
        e.semEsqueleto = true;
        // para a janela de escolher os ossos: a lista do arquivo (com o pai) e o que já foi reconhecido
        e.ossosDoModelo = ossos.map((o) => ({ nome: original(o), pai: o.parent && ehOsso.has(o.parent) ? original(o.parent) : null }));
        e.palpite = Object.fromEntries(Object.entries(mapa).map(([k, o]) => [k, original(o)]));
        e.faltam = faltam;
        throw e;
      }
      const mapaEscolhido = Object.fromEntries(Object.entries(mapa).map(([k, o]) => [k, original(o)]));
      const listaDeOssos = ossos.map((o) => ({ nome: original(o), pai: o.parent && ehOsso.has(o.parent) ? original(o.parent) : null }));

      // 4. de pé, olhando para a frente (+Z), braço esquerdo em +X, pés no chão, em metros
      aoProgresso(0.3, "Ajustando o esqueleto...");
      const lugar = (o) => new T.Vector3().setFromMatrixPosition(o.matrixWorld);
      {
        const cima = lugar(mapa.head).sub(lugar(mapa.hips)).normalize();
        const esquerda = lugar(mapa.leftUpperArm).sub(lugar(mapa.rightUpperArm));
        esquerda.addScaledVector(cima, -esquerda.dot(cima)).normalize();
        const frente = new T.Vector3().crossVectors(esquerda, cima).normalize();
        objeto.applyMatrix4(new T.Matrix4().set(esquerda.x, esquerda.y, esquerda.z, 0, cima.x, cima.y, cima.z, 0, frente.x, frente.y, frente.z, 0, 0, 0, 0, 1));
        objeto.updateMatrixWorld(true);
      }
      const caixaDe = () => {
        const caixa = new T.Box3(), parte = new T.Box3();
        for (const m of malhas) {
          if (m.isSkinnedMesh) { m.skeleton.update(); m.computeBoundingBox(); parte.copy(m.boundingBox).applyMatrix4(m.matrixWorld); }
          else { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); parte.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); }
          if (!parte.isEmpty() && isFinite(parte.min.y) && isFinite(parte.max.y)) caixa.union(parte);
        }
        return caixa;
      };
      let caixa = caixaDe(), altura = caixa.max.y - caixa.min.y;
      if (!(altura > 0)) throw new Error("Não consegui medir o avatar (as malhas vieram vazias).");
      let fator = 1;
      while (altura * fator > 4) fator /= 10;
      while (altura * fator < 0.25) fator *= 10;
      const quadril = lugar(mapa.hips);
      objeto.applyMatrix4(new T.Matrix4().makeScale(fator, fator, fator).setPosition(-quadril.x * fator, -caixa.min.y * fator, -quadril.z * fator));
      objeto.updateMatrixWorld(true);
      altura *= fator;

      // 5. tirar as escalas escondidas: cada nó com ossos embaixo fica só com posição e rotação
      const raiz = new T.Group();
      raiz.name = "Raiz";
      usados.add("Raiz");
      const temOsso = new Map();
      (function marcar(o) { let tem = ehOsso.has(o); for (const f of o.children) tem = marcar(f) || tem; temOsso.set(o, tem); return tem; })(objeto);
      const mundoAntigo = new Map(), mundoNovo = new Map();
      objeto.traverse((o) => mundoAntigo.set(o, o.matrixWorld.clone()));
      const ligacoes = comPele.map((m) => ({ malha: m, ossos: m.skeleton.bones.slice(), inversas: m.skeleton.boneInverses.map((b) => b.clone()), ligacao: m.bindMatrix.clone() }));
      const p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), um = new T.Vector3(1, 1, 1);
      (function refazer(o, paiNovo) {
        const novo = mundoAntigo.get(o).clone();
        if (temOsso.get(o)) { novo.decompose(p, q, s); novo.compose(p, q, um); }
        mundoNovo.set(o, novo);
        new T.Matrix4().copy(paiNovo).invert().multiply(novo).decompose(o.position, o.quaternion, o.scale);
        for (const f of o.children) refazer(f, novo);
      })(objeto, new T.Matrix4());
      raiz.add(objeto);
      for (const { malha, ossos: lista, inversas, ligacao } of ligacoes) {
        const novas = lista.map((b, i) => new T.Matrix4().copy(mundoNovo.get(b) || b.matrixWorld).invert().multiply(mundoAntigo.get(b) || b.matrixWorld).multiply(inversas[i]).multiply(ligacao));
        raiz.add(malha); // a malha com pele fica na raiz, sem transformação (no glTF quem a posiciona são os ossos)
        malha.position.set(0, 0, 0); malha.quaternion.identity(); malha.scale.set(1, 1, 1);
        malha.bind(new T.Skeleton(lista, novas), new T.Matrix4());
        malha.normalizeSkinWeights();
      }
      raiz.updateMatrixWorld(true);

      // 6. pose em T: braços na horizontal, pernas na vertical (um giro mínimo em cada osso, de cima para baixo)
      let girou = 0;
      const apontar = (osso, filho, alvo) => {
        if (!osso || !filho) return;
        const atual = lugar(filho).sub(lugar(osso));
        if (atual.lengthSq() < 1e-10) return;
        atual.normalize();
        const angulo = atual.angleTo(alvo);
        if (angulo < 0.009) return;
        girou = Math.max(girou, angulo);
        const giro = new T.Quaternion().setFromUnitVectors(atual, alvo), pai = new T.Quaternion();
        osso.parent.getWorldQuaternion(pai);
        osso.quaternion.premultiply(pai).premultiply(giro).premultiply(pai.invert());
        osso.updateMatrixWorld(true);
      };
      for (const [lado, x] of [["left", 1], ["right", -1]]) {
        const X = new T.Vector3(x, 0, 0), baixo = new T.Vector3(0, -1, 0);
        apontar(mapa[lado + "UpperArm"], mapa[lado + "LowerArm"], X);
        apontar(mapa[lado + "LowerArm"], mapa[lado + "Hand"], X);
        apontar(mapa[lado + "UpperLeg"], mapa[lado + "LowerLeg"], baixo);
        apontar(mapa[lado + "LowerLeg"], mapa[lado + "Foot"], baixo);
      }
      raiz.updateMatrixWorld(true);
      // os pés de volta no chão e o quadril no meio (a pose em T pode ter mudado a altura)
      caixa = caixaDe();
      const q2 = lugar(mapa.hips);
      objeto.position.x -= q2.x; objeto.position.y -= caixa.min.y; objeto.position.z -= q2.z;
      raiz.updateMatrixWorld(true);
      altura = caixa.max.y - caixa.min.y;

      // 7. expressões: das formas do rosto; só as usadas ficam no arquivo
      aoProgresso(0.45, "Rosto e materiais...");
      const comFormas = malhas.filter((m) => m.morphTargetDictionary && Object.keys(m.morphTargetDictionary).length && m.geometry.morphAttributes.position);
      const todas = comFormas.flatMap((m) => Object.keys(m.morphTargetDictionary));
      const { achadas, extras } = acharExpressoes(todas);
      if (!achadas.blink && achadas.blinkLeft && achadas.blinkRight) achadas.blink = [achadas.blinkLeft, achadas.blinkRight];
      const guardar = new Set([...Object.values(achadas).flat(), ...extras]);
      for (const m of comFormas) {
        const g = m.geometry, dic = m.morphTargetDictionary, ficam = Object.keys(dic).filter((n) => guardar.has(n)).sort((a, b) => dic[a] - dic[b]);
        g.morphAttributes.position = ficam.map((n) => { const a = g.morphAttributes.position[dic[n]]; a.name = n; return a; });
        delete g.morphAttributes.normal;
        if (!ficam.length) delete g.morphAttributes.position;
        m.morphTargetDictionary = Object.fromEntries(ficam.map((n, i) => [n, i]));
        m.morphTargetInfluences = ficam.map(() => 0);
      }
      for (const m of malhas) if (!comFormas.includes(m) && m.geometry.morphAttributes) { m.geometry.morphAttributes = {}; m.morphTargetDictionary = undefined; m.morphTargetInfluences = undefined; }
      // malhas do .fbx: juntar os vértices repetidos (o arquivo fica bem menor) e virar o V das texturas (no glTF o 0 é em cima)
      const geometrias = new Map();
      for (const m of malhas) {
        if (!geometrias.has(m.geometry)) {
          let g = m.geometry;
          if (ehFBX) {
            g = indexar(g);
            const uv = g.attributes.uv;
            if (uv) { for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i)); uv.needsUpdate = true; }
          }
          if (!g.attributes.normal) g.computeVertexNormals();
          geometrias.set(m.geometry, g);
        }
        m.geometry = geometrias.get(m.geometry);
      }

      // 8. materiais: do .mat do Unity (pela ficha, pelo nome) ou do próprio modelo
      const mats = new Map(); // caminho do .mat → lido
      for (const n of arquivos.keys()) if (/\.mat$/i.test(n)) { try { mats.set(n, lerMat(await arquivos.get(n).text())); } catch (e) { /* ilegível: fica de fora */ } }
      const matPorNome = new Map([...mats].map(([c, m]) => [liso(m.nome || c), c]));
      const daCena = await materiaisDaCena(arquivos, principal); // o que o autor pôs em cada malha (a cena ou o prefab)
      const caminhoDoMat = new Map([...mats].map(([c, m]) => [m, c]));
      const biblioteca = C.shaders ? await C.shaders.lista() : [];
      const shadersUsados = new Map(); // nome do shader → família
      let traduzidos = 0, pelaCena = 0;
      const acharMat = (nomeMaterial) => {
        const g = meta.materiais[nomeMaterial];
        if (g && guids.has(g) && mats.has(guids.get(g))) return mats.get(guids.get(g));
        const l = liso(nomeMaterial);
        if (!l) return null;
        if (matPorNome.has(l)) return mats.get(matPorNome.get(l));
        let melhor = null, tamanho = 0;
        for (const [n, c] of matPorNome) if (n.length >= 3 && l.length >= 3 && (n.includes(l) || l.includes(n)) && Math.min(n.length, l.length) > tamanho) { melhor = c; tamanho = Math.min(n.length, l.length); }
        return melhor ? mats.get(melhor) : null;
      };
      const imagens = [...arquivos.keys()].filter((n) => IMAGEM.test(n) && !/(^|\/)(__MACOSX|\.)/.test(n));
      const texturas = new Map(), diretas = []; // caminho → Texture; [{nome, blob, mime}]
      let semTextura = 0, naoAbriu = 0, peloNome = 0;
      const usadas = new Set();
      const texturaDoArquivo = async (caminho, dados = false) => {
        if (dados) caminho = caminho + "\u0000dados"; // a mesma imagem como dado (relevo: sem a conversão de cor)
        if (texturas.has(caminho)) return texturas.get(caminho);
        const real = caminho.replace(/\u0000dados$/, "");
        const lida = await abrirImagem(arquivos.get(real), real);
        let tex = null;
        if (lida && lida.direto && regravar) {
          // vai ser reduzida ou trocada de formato: abre a imagem (em vez de copiar os bytes como vieram)
          const bmp = await createImageBitmap(lida.direto.blob), tela = document.createElement("canvas");
          tela.width = bmp.width; tela.height = bmp.height; tela.getContext("2d").drawImage(bmp, 0, 0); bmp.close();
          tex = new T.CanvasTexture(tela); tex.name = semExt(real);
        } else if (lida && lida.direto) {
          const tela = document.createElement("canvas");
          tela.width = tela.height = 1; // o conteúdo de verdade entra depois, direto no arquivo (sem regravar a imagem)
          tex = new T.CanvasTexture(tela);
          tex.name = "companhia-tex-" + diretas.length;
          tex.userData.mimeType = lida.direto.mime;
          diretas.push({ nome: tex.name, ...lida.direto });
        } else if (lida) { tex = new T.CanvasTexture(lida.tela); tex.name = semExt(caminho); }
        else naoAbriu++;
        if (tex) { tex.flipY = false; tex.colorSpace = dados ? T.NoColorSpace : T.SRGBColorSpace; tex.wrapS = tex.wrapT = T.RepeatWrapping; }
        texturas.set(caminho, tex);
        return tex;
      };
      const embutidas = new Map(); // endereço → textura (as imagens embutidas no .fbx)
      const texturaDoModelo = async (tex) => {
        // a textura que o próprio modelo pede: um arquivo do pacote (entra direto) ou uma imagem embutida
        if (!tex || !tex.image) return null;
        const src = tex.image.src || "";
        if (pedidos.has(src)) { const c = pedidos.get(src); return c && IMAGEM.test(c) ? texturaDoArquivo(c) : null; }
        if (/^data:/.test(src) && src.length < 400) return null; // o pontinho branco de "não achei"
        if (tex.image.naturalWidth === 0 && /^blob:/.test(src)) {
          // embutida num formato que o navegador não abre (TGA, PSD): lê os bytes e decodifica aqui
          if (!embutidas.has(src)) {
            let nova = null;
            try {
              const lida = await abrirImagem(await (await fetch(src)).blob(), "");
              if (lida) { nova = new T.CanvasTexture(lida.tela || await createImageBitmap(lida.direto.blob)); nova.flipY = false; nova.colorSpace = T.SRGBColorSpace; nova.wrapS = nova.wrapT = T.RepeatWrapping; }
            } catch (e) { nova = null; }
            if (!nova) naoAbriu++;
            embutidas.set(src, nova);
          }
          return embutidas.get(src);
        }
        if (ehFBX) { tex.flipY = false; tex.needsUpdate = true; }
        return tex;
      };
      const novos = new Map(), porMat = new Map();
      const converter = async (m, malha, i) => {
        // o .mat que a cena do Unity pôs nesta malha (nesta submalha), se houver; senão pelo nome
        const lista = malha && daCena.get(malha.name), daLista = lista ? lista[Math.min(i, lista.length - 1)] : null;
        const matCena = daLista && mats.has(daLista) ? mats.get(daLista) : null;
        if (matCena && porMat.has(matCena)) return porMat.get(matCena);
        if (!matCena && novos.has(m)) return novos.get(m);
        const n = new T.MeshStandardMaterial({ name: (matCena && matCena.nome) || m.name || "Material", roughness: 0.9, metalness: 0 });
        const mat = matCena || acharMat(m.name);
        if (matCena) pelaCena++;
        let tex = null;
        if (mat) {
          // a cor principal do shader (Standard, URP, HDRP, lilToon, Poiyomi, UTS...: js/texturas.js)
          const doMat = C.texturas.doMaterialUnity(mat.texturas, (g) => guids.has(g) && IMAGEM.test(guids.get(g)));
          if (doMat.cor) { tex = await texturaDoArquivo(guids.get(doMat.cor)); usadas.add(guids.get(doMat.cor)); }
          const cor = mat.cores._Color || mat.cores._BaseColor;
          if (cor) { n.color.setRGB(Math.min(1, cor[0]), Math.min(1, cor[1]), Math.min(1, cor[2]), T.SRGBColorSpace); if (cor[3] < 0.999) n.opacity = Math.max(0, cor[3]); }
          const modo = modoAlfa(mat);
          if (modo === "MASK") n.alphaTest = mat.numeros._Cutoff > 0 && mat.numeros._Cutoff < 1 ? mat.numeros._Cutoff : 0.5;
          else if (modo === "BLEND") n.transparent = true;
          const corte = mat.numeros._Cull !== undefined ? mat.numeros._Cull : mat.numeros._CullMode !== undefined ? mat.numeros._CullMode : mat.numeros._Culling;
          if (corte === 0) n.side = T.DoubleSide;
          // o shader do material (js/shaders.js): sombra, borda, contorno, metal, rugosidade, relevo
          if (C.shaders) {
            // o shader: o do pacote ou o da biblioteca; sem ele (ou sem a família), o próprio material diz qual é
            let perfil = mat.shader ? await C.shaders.perfil(mat.shader, arquivos, biblioteca) : null;
            const peloMat = C.shaders.perfilDoMaterial(mat);
            if (!perfil) perfil = peloMat;
            else if (peloMat && (perfil.familia === "desconhecido" || (!perfil.efeito && peloMat.efeito))) perfil = { ...perfil, familia: perfil.familia === "desconhecido" ? peloMat.familia : perfil.familia, efeito: perfil.efeito || peloMat.efeito };
            if (perfil) {
              const tr = C.shaders.traduzir(mat, perfil);
              shadersUsados.set(perfil.nome, tr.familia);
              if (tr.relevo && guids.has(tr.relevo) && IMAGEM.test(guids.get(tr.relevo))) {
                const rt = await texturaDoArquivo(guids.get(tr.relevo), true);
                if (rt) { n.normalMap = rt; n.normalScale.set(tr.relevoEscala, tr.relevoEscala); }
              }
              if (tr.familia === "pbr") { n.metalness = tr.metal; n.roughness = tr.rugosidade; }
              // o matcap vai no lugar da oclusão (o exportador leva a imagem como está); depois vira o matcap do MToon
              if (tr.matcap && guids.has(tr.matcap.textura) && IMAGEM.test(guids.get(tr.matcap.textura))) {
                const mc = await texturaDoArquivo(guids.get(tr.matcap.textura));
                if (mc) { n.aoMap = mc; usadas.add(guids.get(tr.matcap.textura)); }
              }
              const { relevo, ...semTextura } = tr;
              void relevo;
              if (semTextura.matcap) semTextura.matcap = { cor: semTextura.matcap.cor, noLugarDaOclusao: !!n.aoMap };
              n.userData.webcShader = semTextura;
              if (tr.familia !== "desconhecido") traduzidos++;
            }
          }
          const brilho = mat.texturas._EmissionMap && guids.has(mat.texturas._EmissionMap) && (mat.palavras.includes("_EMISSION") || mat.numeros._UseEmission === 1 || mat.numeros._EnableEmission === 1);
          if (brilho && IMAGEM.test(guids.get(mat.texturas._EmissionMap))) {
            const e = await texturaDoArquivo(guids.get(mat.texturas._EmissionMap)), c = mat.cores._EmissionColor || [1, 1, 1, 1];
            if (e) { n.emissiveMap = e; n.emissive.setRGB(Math.min(1, c[0]), Math.min(1, c[1]), Math.min(1, c[2]), T.SRGBColorSpace); }
          }
        } else {
          if (m.color) n.color.copy(m.color);
          if (m.transparent) { n.transparent = true; n.opacity = m.opacity ?? 1; }
          if (m.alphaTest) n.alphaTest = m.alphaTest;
          if (m.side === T.DoubleSide) n.side = T.DoubleSide;
        }
        if (!tex) tex = await texturaDoModelo(m.map);
        if (!tex) { // pelo nome: a imagem de cor que mais combina com o material ("Body" ↔ "T_Body_BaseColor.png"), sem as de relevo, máscara...
          const c = C.texturas.melhorPara(m.name || (mat && mat.nome) || "", imagens, { usadas }) || (mat && mat.nome ? C.texturas.melhorPara(mat.nome, imagens, { usadas }) : null);
          if (c) { tex = await texturaDoArquivo(c); if (tex) { peloNome++; usadas.add(c); } }
        }
        if (tex) { n.map = tex; if (!mat) n.color.set(0xffffff); } else semTextura++;
        if (matCena) porMat.set(matCena, n); else novos.set(m, n);
        if (mat) n.userData.matUnity = caminhoDoMat.get(mat) || null;
        return n;
      };
      for (const m of malhas) m.material = Array.isArray(m.material) ? await Promise.all(m.material.map((x, i) => converter(x, m, i))) : await converter(m.material, m, 0);
      for (const n of porMat.values()) novos.set(n, n); // (para contar e soltar no fim)
      // a ajuda da IA (página Conversão): a imagem de cor dos materiais que ficaram sem textura
      if (ajudaIA && C.ajudaIA && C.ajudaIA.disponivel()) {
        const sem = [...new Set([...novos.values()].filter((n) => !n.map).map((n) => n.name))];
        const livres = imagens.filter((c) => !usadas.has(c));
        if (sem.length && livres.length) {
          try {
            aoProgresso(0.58, C.t("Perguntando à IA as texturas que faltam..."));
            const r = await C.ajudaIA.texturas(sem, livres);
            let ligadas = 0;
            for (const n of novos.values()) {
              const c = !n.map && r[n.name];
              if (!c) continue;
              const t2 = await texturaDoArquivo(c);
              if (t2) { n.map = t2; n.color.set(0xffffff); ligadas++; semTextura--; usadas.add(c); }
            }
            if (ligadas) avisos.push(C.t("{n} textura(s) ligadas pela IA ({ia}): confira as cores em Personagem › Editor de personagem.", { n: ligadas, ia: C.ajudaIA.qual() }));
          } catch (e) { avisos.push(C.t("A IA não ajudou nas texturas: {erro}", { erro: (e && e.message) || e })); }
        }
      }
      // as outras versões dos materiais usados (peles de outro tom, outras cores): viram variações de textura, para trocar
      // em Personagem › Editor de personagem — em vez de uma ser escolhida pelo nome e misturar com a outra
      const variacoes = [];
      {
        const usadosMat = new Set([...novos.values()].map((n) => n.userData.matUnity).filter(Boolean));
        const corDe = (mt) => { const d = C.texturas.doMaterialUnity(mt.texturas, (g) => guids.has(g) && IMAGEM.test(guids.get(g))); return d.cor ? guids.get(d.cor) : null; };
        const porFamilia = new Map();
        for (const [c, mt] of mats) { const f = familiaDoMaterial(mt.nome || semExt(c)); if (!porFamilia.has(f)) porFamilia.set(f, []); porFamilia.get(f).push([c, mt]); }
        for (const usado of usadosMat) {
          const mt = mats.get(usado), f = familiaDoMaterial(mt.nome || semExt(usado)), irmaos = porFamilia.get(f) || [];
          const minha = corDe(mt), imagensV = {};
          for (const [c, outro] of irmaos) {
            if (c === usado) continue;
            const img = corDe(outro);
            if (!img || img === minha) continue;
            const lida = await abrirImagem(arquivos.get(img), img);
            if (!lida) continue;
            const blob = lida.direto ? lida.direto.blob : await new Promise((ok) => lida.tela.toBlob(ok, "image/png"));
            if (blob) imagensV[(outro.nome || semExt(c)) + (lida.direto && lida.direto.mime === "image/jpeg" ? ".jpg" : ".png")] = blob;
          }
          if (Object.keys(imagensV).length) variacoes.push({ nome: "Versões de " + (mt.nome || semExt(usado)), imagens: imagensV });
        }
      }
      for (const n of novos.values()) delete n.userData.matUnity;
      // um pacote com uma textura só e nenhum material ligado: é a textura de tudo
      if (semTextura === novos.size && imagens.length === 1) { const unica = await texturaDoArquivo(imagens[0]); if (unica) for (const n of novos.values()) { n.map = unica; n.color.set(0xffffff); semTextura--; } }
      if (peloNome) avisos.push(`${peloNome} textura(s) foram ligadas pelo nome (o material não dizia qual era): confira as cores em Personagem › Editor de personagem.`);
      if (naoAbriu) avisos.push(`${naoAbriu} textura(s) estão num formato que não abre aqui (use PNG, JPEG, TGA ou PSD comum).`);
      if (semTextura > 0 && imagens.length) avisos.push(`${semTextura} de ${novos.size} materiais ficaram só com a cor: o pacote não diz qual textura é de cada um. Dá para pôr as texturas em Personagem › Editor de personagem.`);

      // 9. gravar o glTF e completar com a parte de personagem (VRM 1.0)
      aoProgresso(0.6, "Montando o .vrm...");
      objeto.animations = [];
      const tirar = [];
      raiz.traverse((o) => { if (o.isCamera || o.isLight || o.isLine || o.isPoints) tirar.push(o); });
      for (const o of tirar) if (o.parent) o.parent.remove(o);
      const cena = new T.Scene();
      cena.add(raiz);
      cena.updateMatrixWorld(true);
      if (C.conversor && C.conversor.consertarPeles) C.conversor.consertarPeles(cena); // nenhuma pele presa a ossos de fora do arquivo
      cena.traverse((o) => { if (o.isMesh && o.geometry) juntarGrupos(o.geometry); }); // um pedaço por material (não centenas)
      if (regravar) C.conversor.otimizarTexturas(cena, tex); // o tamanho e o formato escolhidos (JPEG, PNG...)
      const buffer = await new V.GLTFExporter().parseAsync(cena, { binary: true, onlyVisible: true, maxTextureSize: regravar ? tex.maior : 4096 });
      urls.forEach((u) => URL.revokeObjectURL(u));
      const { json, bin } = abrirGLB(buffer);
      const indice = new Map((json.nodes || []).map((n, i) => [n.name, i]));
      const no = (o) => indice.get(o.name);
      // texturas que entram direto
      const trocas = new Map();
      for (const d of diretas) {
        for (const t of json.textures || []) {
          if (t.name !== d.nome) continue;
          const im = json.images[t.source];
          trocas.set(im.bufferView, d.blob);
          im.mimeType = d.mime;
          delete t.name;
        }
      }
      // materiais no estilo das personagens VRoid (MToon)
      // (com o shader do Unity traduzido, js/shaders.js: realista fica no material padrão; desenho e sem luz, MToon)
      const extensoesDeEfeito = new Set();
      for (const m of json.materials || []) {
        const pbr = m.pbrMetallicRoughness || (m.pbrMetallicRoughness = {}), cor = pbr.baseColorFactor || [1, 1, 1, 1];
        const sh = (m.extras && m.extras.webcShader) || null;
        if (m.extras) { delete m.extras.webcShader; if (!Object.keys(m.extras).length) delete m.extras; }
        // o matcap guardado no lugar da oclusão (ver acima)
        let matcapIdx = null;
        if (sh && sh.matcap && sh.matcap.noLugarDaOclusao && m.occlusionTexture) { matcapIdx = m.occlusionTexture.index; delete m.occlusionTexture; }
        // os shaders de efeito (látex, cristal): no material padrão do glTF, com as extensões que o three.js desenha
        if (sh && sh.efeito === "latex") {
          pbr.metallicFactor = 0; pbr.roughnessFactor = 0.16;
          m.extensions = { ...(m.extensions || {}), KHR_materials_clearcoat: { clearcoatFactor: 1, clearcoatRoughnessFactor: 0.04 } };
          extensoesDeEfeito.add("KHR_materials_clearcoat");
          continue;
        }
        if (sh && sh.efeito === "cristal") {
          const v = sh.efeitoValores || {};
          pbr.metallicFactor = +(v.metal ?? 0.1).toFixed(3); pbr.roughnessFactor = +Math.max(0.02, 1 - (v.lisura ?? 0.9)).toFixed(3);
          m.doubleSided = true;
          m.extensions = { ...(m.extensions || {}), KHR_materials_transmission: { transmissionFactor: 0.92 }, KHR_materials_ior: { ior: 1.55 }, KHR_materials_volume: { thicknessFactor: 0.4 },
            KHR_materials_iridescence: { iridescenceFactor: +(v.arcoIris ?? 1).toFixed(3), iridescenceIor: 1.3, iridescenceThicknessMinimum: 120, iridescenceThicknessMaximum: 480 } };
          for (const e of ["KHR_materials_transmission", "KHR_materials_ior", "KHR_materials_volume", "KHR_materials_iridescence"]) extensoesDeEfeito.add(e);
          continue;
        }
        if (sh && sh.familia === "pbr") { pbr.metallicFactor = sh.metal ?? 0; pbr.roughnessFactor = sh.rugosidade ?? 0.9; continue; }
        pbr.metallicFactor = 0; pbr.roughnessFactor = 0.9;
        const sombra = sh && sh.sombra ? sh.sombra : [0.84, 0.8, 0.86], semSombra = sh && sh.semSombra;
        const mtoon = { specVersion: "1.0", transparentWithZWrite: false, renderQueueOffsetNumber: 0,
          shadeColorFactor: (semSombra ? cor.slice(0, 3) : [cor[0] * sombra[0], cor[1] * sombra[1], cor[2] * sombra[2]]).map((v) => +Math.min(1, v).toFixed(4)),
          ...(pbr.baseColorTexture ? { shadeMultiplyTexture: { index: pbr.baseColorTexture.index } } : {}),
          shadingShiftFactor: semSombra ? -1 : +(sh && sh.deslocamento !== undefined ? sh.deslocamento : -0.05).toFixed(3), shadingToonyFactor: +(sh && sh.duro !== undefined ? sh.duro : 0.9).toFixed(3),
          giEqualizationFactor: semSombra ? 1 : 0.9, outlineWidthMode: "none" };
        if (matcapIdx !== null) Object.assign(mtoon, { matcapTexture: { index: matcapIdx }, matcapFactor: sh.matcap.cor.map((v) => +v.toFixed(4)) });
        // fantasma: transparente, desbotado, com a borda acesa; olhos: acendem sozinhos (o brilho da própria textura)
        if (sh && sh.efeito === "fantasma") {
          const v = sh.efeitoValores || {};
          m.alphaMode = "BLEND";
          pbr.baseColorFactor = [...cor.slice(0, 3), +(v.opacidade ?? 0.4).toFixed(3)];
          Object.assign(mtoon, { shadeColorFactor: cor.slice(0, 3).map((x) => +Math.min(1, x).toFixed(4)), shadingShiftFactor: -1, parametricRimColorFactor: (v.borda || [0.6, 0.9, 1]).map((x) => +x.toFixed(4)),
            parametricRimFresnelPowerFactor: 2.2, parametricRimLiftFactor: 0.1, rimLightingMixFactor: 0 });
        }
        if (sh && sh.efeito === "olhos" && pbr.baseColorTexture) { m.emissiveTexture = { index: pbr.baseColorTexture.index }; m.emissiveFactor = [0.8, 0.8, 0.8]; }
        if (sh && sh.rim) Object.assign(mtoon, { parametricRimColorFactor: sh.rim.cor.map((v) => +Math.min(1, v).toFixed(4)), parametricRimFresnelPowerFactor: sh.rim.potencia, parametricRimLiftFactor: 0, rimLightingMixFactor: 1 });
        if (sh && sh.contorno) Object.assign(mtoon, { outlineWidthMode: "worldCoordinates", outlineWidthFactor: sh.contorno.largura, outlineColorFactor: sh.contorno.cor.map((v) => +Math.min(1, v).toFixed(4)), outlineLightingMixFactor: 1 });
        m.extensions = { ...(m.extensions || {}), VRMC_materials_mtoon: mtoon };
      }
      if (extensoesDeEfeito.size) json.extensionsUsed = [...new Set([...(json.extensionsUsed || []), ...extensoesDeEfeito])];
      // ossos de pessoa
      const humanBones = {};
      for (const [vrm, o] of Object.entries(mapa)) if (no(o) !== undefined) humanBones[vrm] = { node: no(o) };
      // expressões
      const ligar = (formas) => comFormas.flatMap((m) => [].concat(formas).filter((f) => m.morphTargetDictionary[f] !== undefined && no(m) !== undefined).map((f) => ({ node: no(m), index: m.morphTargetDictionary[f], weight: 1 })));
      const expressao = (formas) => ({ morphTargetBinds: ligar(formas), isBinary: false, overrideBlink: "none", overrideLookAt: "none", overrideMouth: "none" });
      const preset = {}, custom = {};
      for (const [e, formas] of Object.entries(achadas)) { const x = expressao(formas); if (x.morphTargetBinds.length) preset[e] = x; }
      for (const f of extras) { const x = expressao(f); if (x.morphTargetBinds.length) custom[f.replace(/[^\p{L}\p{N}_ -]/gu, "_")] = x; }
      // olhar: pelos ossos dos olhos
      let lookAt;
      if (mapa.leftEye && mapa.rightEye) {
        const olhos = lugar(mapa.leftEye).add(lugar(mapa.rightEye)).multiplyScalar(0.5).sub(lugar(mapa.head));
        const faixa = { inputMaxValue: 90, outputScale: 10 };
        lookAt = { offsetFromHeadBone: olhos.toArray().map((v) => +v.toFixed(4)), type: "bone", rangeMapHorizontalInner: faixa, rangeMapHorizontalOuter: faixa, rangeMapVerticalDown: faixa, rangeMapVerticalUp: faixa };
      }
      // balanço: cabelo, saia, rabo, orelhas, fitas
      const molas = this._molas(ossos, mapa, jaUsados, original, no, lugar, altura);
      json.extensionsUsed = [...new Set([...(json.extensionsUsed || []), "VRMC_vrm", "VRMC_materials_mtoon", ...(molas ? ["VRMC_springBone"] : [])])];
      json.extensions = { ...(json.extensions || {}),
        VRMC_vrm: { specVersion: "1.0",
          meta: { name: nome, version: "1", authors: ["(não informado no pacote)"], copyrightInformation: `Convertido de ${base(principal)} pela Companhia (LNUX-APPs). Os direitos são de quem fez o avatar.`,
            licenseUrl: "https://vrm.dev/licenses/1.0/", avatarPermission: "onlyAuthor", allowExcessivelyViolentUsage: false, allowExcessivelySexualUsage: false, commercialUsage: "personalNonProfit",
            allowPoliticalOrReligiousUsage: false, allowAntisocialOrHateUsage: false, creditNotation: "required", allowRedistribution: false, modification: "prohibited" },
          humanoid: { humanBones }, expressions: { preset, custom }, ...(lookAt ? { lookAt } : {}) },
        ...(molas ? { VRMC_springBone: molas.extensao } : {}) };
      json.asset = { ...(json.asset || {}), generator: "LNUX Companhia (conversor de avatares)" };
      // as peças desligadas pelo autor na cena ou no prefab do Unity: começam escondidas (Personagem › Editor de personagem)
      const desligadas = daCena.desligadas ? daCena.desligadas((json.nodes || []).filter((n) => n.mesh !== undefined && n.name).map((n) => n.name)) : [];
      json.extras = { ...(json.extras || {}), companhia: { convertido: ext(base(principal)), origem: base(principal), ...(desligadas.length ? { desligadas } : {}) } };
      aoProgresso(0.95, "Terminando...");
      const vrm = fecharGLB(json, bin, trocas);
      for (const g of geometrias.values()) g.dispose();
      for (const t of texturas.values()) if (t) t.dispose();
      for (const n of novos.values()) n.dispose();
      let triangulos = 0;
      for (const m of malhas) triangulos += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;
      return { vrm, nome, avisos,
        variacoes,
        resumo: { modelo: base(principal), pecasJuntas, comoMapeou, mapaOssos: mapaEscolhido, ossosDoModelo: listaDeOssos,
          shaders: { traduzidos, nomes: [...shadersUsados].map(([n, f]) => ({ nome: C.shaders.nomeCurto(n), familia: f })) }, pelaCena, variacoes: variacoes.length, ossos: Object.keys(humanBones).length, dedos: Object.keys(humanBones).filter((n) => /Thumb|Index|Middle|Ring|Little/.test(n)).length,
          olhos: !!lookAt, poseEmT: girou > 0.05 ? Math.round(girou * 180 / Math.PI) : 0, altura: +altura.toFixed(2), escala: fator, triangulos: Math.round(triangulos),
          expressoes: Object.keys(preset), atalhos: Object.keys(custom), formas: new Set(todas).size, materiais: novos.size, comTextura: novos.size - Math.max(0, semTextura), doUnity: [...novos.keys()].filter((m) => acharMat(m.name)).length,
          balanco: molas ? molas.resumo : [], tamanho: vrm.size } };
    },

    /** Ossos soltos com nome de cabelo, saia, rabo... viram correntes com balanço (VRMC_springBone). */
    _molas(ossos, mapa, humanos, original, no, lugar, altura) {
      const T = window.THREE, k = altura / 1.6;
      const tipoDe = (o) => { const n = original(o); return SEM_BALANCO.test(n) ? null : BALANCO.find(([re]) => re.test(n)) || null; };
      const dentro = new Map(); // osso → tipo (o dele ou o herdado do pai)
      for (const o of ossos) {
        if (humanos.has(o) || no(o) === undefined) continue;
        const t = tipoDe(o) || (dentro.has(o.parent) && !SEM_BALANCO.test(original(o)) ? dentro.get(o.parent) : null);
        if (t) dentro.set(o, t);
      }
      if (!dentro.size) return null;
      const filhos = (o) => o.children.filter((f) => dentro.has(f));
      const springs = [], contagem = {};
      const corrente = (inicio) => {
        const lista = [inicio];
        let o = inicio;
        while (filhos(o).length) { const [primeiro, ...outros] = filhos(o); for (const f of outros) corrente(f); lista.push(primeiro); o = primeiro; }
        if (lista.length < 2) return; // um osso sozinho não tem para onde balançar
        const [, ajuste, rotulo] = dentro.get(inicio);
        springs.push({ name: original(inicio), joints: lista.map((b) => ({ node: no(b), hitRadius: +(0.02 * k).toFixed(4), gravityDir: [0, -1, 0], ...ajuste })), _tipo: rotulo });
        contagem[rotulo] = (contagem[rotulo] || 0) + 1;
      };
      for (const o of dentro.keys()) {
        if (dentro.has(o.parent)) continue;
        // um osso-base com vários ramos (a raiz do cabelo) fica parado: cada ramo é uma corrente
        if (filhos(o).length > 1) for (const f of filhos(o)) corrente(f); else corrente(o);
      }
      if (!springs.length) return null;
      // colisores: a cabeça e o tronco (para o cabelo) e as coxas (para a saia), no espaço de cada osso
      const colliders = [], grupos = { corpo: [], pernas: [] };
      const local = (osso, pontoNoMundo) => osso.worldToLocal(pontoNoMundo.clone()).toArray().map((v) => +v.toFixed(4));
      const esfera = (osso, ponto, raio, grupo) => { if (!osso || no(osso) === undefined) return; grupos[grupo].push(colliders.length); colliders.push({ node: no(osso), shape: { sphere: { offset: local(osso, ponto), radius: +(raio * k).toFixed(4) } } }); };
      const capsula = (osso, a, b, raio, grupo) => { if (!osso || no(osso) === undefined) return; grupos[grupo].push(colliders.length); colliders.push({ node: no(osso), shape: { capsule: { offset: local(osso, a), radius: +(raio * k).toFixed(4), tail: local(osso, b) } } }); };
      const cabeca = lugar(mapa.head);
      esfera(mapa.head, cabeca.clone().add(new T.Vector3(0, 0.07 * k, 0.01 * k)), 0.085, "corpo");
      const peito = mapa.upperChest || mapa.chest || mapa.spine;
      capsula(peito, lugar(peito).add(new T.Vector3(0, 0.03 * k, 0)), lugar(mapa.neck || mapa.head).add(new T.Vector3(0, -0.06 * k, 0)), 0.085, "corpo");
      capsula(mapa.hips, lugar(mapa.hips), lugar(mapa.spine), 0.09, "corpo");
      for (const lado of ["left", "right"]) capsula(mapa[lado + "UpperLeg"], lugar(mapa[lado + "UpperLeg"]), lugar(mapa[lado + "LowerLeg"]), 0.06, "pernas");
      const colliderGroups = [{ name: "corpo", colliders: grupos.corpo }, { name: "pernas", colliders: grupos.pernas }];
      for (const s of springs) { s.colliderGroups = s._tipo === "saia" ? [0, 1] : s._tipo === "cabelo" || s._tipo === "fitas" || s._tipo === "rabo" ? [0] : []; delete s._tipo; if (!s.colliderGroups.length) delete s.colliderGroups; }
      return { extensao: { specVersion: "1.0", colliders, colliderGroups, springs }, resumo: Object.entries(contagem).map(([n, q]) => `${n} (${q})`) };
    },
  };
  const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
})();
