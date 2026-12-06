/*
 * WEBC — o conversor de personagens de PC para o META QUEST: deixa um .vrm leve o bastante para o óculos (o jogo no VR,
 * js/vr.js) e no padrão do VRChat para Quest (para levar ao Unity pelo UniVRM).
 *
 *   1. Mede (como a classificação do VRChat no Quest): triângulos, malhas, materiais, ossos, balanço (spring bones),
 *      formas do rosto e a memória das texturas → Excelente, Bom, Médio, Ruim ou Muito ruim.
 *   2. Junta os materiais num ATLAS: as texturas de cada material viram pedaços de uma textura só (com a cor do
 *      material já aplicada, e a da sombra do MToon num segundo atlas), as coordenadas de textura das malhas são
 *      remapeadas e as partes de cada malha com o mesmo material viram uma só (menos materiais = menos desenhos por
 *      quadro). Opacos, recortados e transparentes ficam em atlas separados; o que repete a textura fica de fora.
 *   3. Reduz os TRIÂNGULOS até o alvo, pelo erro quadrático (QEM) com colapso de meia aresta: um ponto vai para cima
 *      de um vizinho que já existe, então os pesos dos ossos, as formas do rosto e as texturas continuam certos. Nas
 *      costuras de textura (e nas quinas duras) os dois lados vão juntos, ao longo da costura; as bordas só andam ao
 *      longo delas; os pontos que as expressões mexem e os de ossos diferentes custam mais (o rosto e as juntas saem por último); triângulos que virariam do avesso não são feitos.
 *   4. Diminui as TEXTURAS (512, 1024 ou 2048 px; JPG sem transparência, PNG com) e tira os mapas que o Quest não
 *      precisa (relevo, matcap, borda, emissão sem cor).
 *   5. Se pedir, tira o BALANÇO (spring bones do cabelo e da roupa).
 * Tudo é feito no próprio arquivo glTF (o JSON e o bloco binário): o esqueleto de pessoa, as expressões, o olhar e o
 * resto do VRM (0.x ou 1.0) continuam valendo. Arquivos com malhas comprimidas (Draco, Meshopt) não são aceitos.
 *
 * C.quest = { medir(blob) → medidas, otimizar(blob, opcoes, progresso) → {vrm, antes, depois, avisos}, NIVEIS, classificar(medidas) }
 *   opcoes: {triangulos (alvo, 0 = não reduzir), textura (px), atlas (bool), semBalanco (bool)}
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const t = (s, v) => (C.t ? C.t(s, v) : s);

  // ── a classificação (parecida com a do VRChat para Quest) ─────────────────────────────────────────
  const NIVEIS = ["Excelente", "Bom", "Médio", "Ruim", "Muito ruim"];
  // (o nome no idioma da página por aqui mesmo: "Médio" no dicionário é o dedo)
  const NOMES = { en: ["Excellent", "Good", "Medium", "Poor", "Very Poor"], ja: ["Excellent", "Good", "Medium", "Poor", "Very Poor"] };
  const nomeDoNivel = (n) => (NOMES[C.idioma] || NIVEIS)[n];
  const LIMITES = {
    triangulos: [7500, 10000, 15000, 20000],
    texturasMB: [10, 18, 25, 40],
    malhas: [1, 1, 2, 2],
    materiais: [1, 1, 2, 4],
    ossos: [75, 90, 150, 150],
    balanco: [0, 4, 6, 8],
  };
  const nivelDe = (valor, lim) => { for (let i = 0; i < lim.length; i++) if (valor <= lim[i]) return i; return 4; };
  function classificar(m) {
    const itens = {};
    for (const k of Object.keys(LIMITES)) itens[k] = nivelDe(m[k], LIMITES[k]);
    return { itens, geral: Math.max(...Object.values(itens)) };
  }

  // ── o glTF por dentro ─────────────────────────────────────────────────────────────────────────────
  function abrirGLB(buffer) {
    const v = new DataView(buffer);
    if (v.getUint32(0, true) !== 0x46546c67) throw new Error(t("Esse arquivo não é um .vrm (glTF binário)."));
    const tj = v.getUint32(12, true), ib = 20 + tj;
    const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, tj)));
    const bin = ib + 8 <= buffer.byteLength ? new Uint8Array(buffer, ib + 8, v.getUint32(ib, true)) : new Uint8Array(0);
    return { json, bin };
  }
  function fecharGLB(json, bin) {
    const enc = new TextEncoder().encode(JSON.stringify(json));
    const pj = (4 - (enc.length % 4)) % 4, pb = (4 - (bin.length % 4)) % 4;
    const total = 12 + 8 + enc.length + pj + 8 + bin.length + pb;
    const out = new Uint8Array(total), dv = new DataView(out.buffer);
    dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, enc.length + pj, true); dv.setUint32(16, 0x4e4f534a, true);
    out.set(enc, 20); out.fill(0x20, 20 + enc.length, 20 + enc.length + pj);
    const ib = 20 + enc.length + pj;
    dv.setUint32(ib, bin.length + pb, true); dv.setUint32(ib + 4, 0x004e4942, true);
    out.set(bin, ib + 8);
    return new Blob([out], { type: "model/gltf-binary" });
  }
  const COMPONENTES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
  const TIPOS = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const MAX_NORM = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
  /** Lê um acessor → {dados (TypedArray sem intercalar), n (componentes), tipo (componentType), normalizado, quantos}. */
  function lerAcessor(json, bin, i) {
    const a = json.accessors[i], n = COMPONENTES[a.type], Tipo = TIPOS[a.componentType], tam = Tipo.BYTES_PER_ELEMENT;
    const dados = new Tipo(a.count * n);
    if (a.bufferView !== undefined) {
      const bv = json.bufferViews[a.bufferView], passo = bv.byteStride || n * tam, ini = (bv.byteOffset || 0) + (a.byteOffset || 0);
      if (passo === n * tam && (bin.byteOffset + ini) % tam === 0) dados.set(new Tipo(bin.buffer, bin.byteOffset + ini, a.count * n));
      else {
        const dv = new DataView(bin.buffer, bin.byteOffset);
        const ler = { 5120: "getInt8", 5121: "getUint8", 5122: "getInt16", 5123: "getUint16", 5125: "getUint32", 5126: "getFloat32" }[a.componentType];
        for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) dados[k * n + c] = dv[ler](ini + k * passo + c * tam, true);
      }
    }
    if (a.sparse) {
      const s = a.sparse;
      const idx = lerBruto(json, bin, s.indices.bufferView, s.indices.byteOffset || 0, s.count, TIPOS[s.indices.componentType]);
      const val = lerBruto(json, bin, s.values.bufferView, s.values.byteOffset || 0, s.count * n, Tipo);
      for (let k = 0; k < s.count; k++) for (let c = 0; c < n; c++) dados[idx[k] * n + c] = val[k * n + c];
    }
    return { dados, n, tipo: a.componentType, normalizado: !!a.normalized, quantos: a.count };
  }
  function lerBruto(json, bin, vista, desloc, quantos, Tipo) {
    const bv = json.bufferViews[vista], ini = (bv.byteOffset || 0) + desloc, out = new Tipo(quantos);
    const copia = bin.slice(ini, ini + quantos * Tipo.BYTES_PER_ELEMENT);
    out.set(new Tipo(copia.buffer, 0, quantos));
    return out;
  }
  /** Em números de verdade (os inteiros normalizados viram 0..1). */
  function emFloat(a) {
    if (a.dados instanceof Float32Array) return a.dados;
    const f = new Float32Array(a.dados.length), d = a.normalizado ? MAX_NORM[a.tipo] || 1 : 1;
    for (let i = 0; i < f.length; i++) f[i] = a.normalizado ? Math.max(-1, a.dados[i] / d) : a.dados[i];
    return f;
  }
  /** As imagens (largura e altura) sem abrir: pelo cabeçalho do PNG ou do JPG. */
  function tamanhoDaImagem(bytes) {
    if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50) { const dv = new DataView(bytes.buffer, bytes.byteOffset); return [dv.getUint32(16), dv.getUint32(20)]; }
    if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
      let i = 2;
      while (i + 9 < bytes.length) {
        if (bytes[i] !== 0xff) { i++; continue; }
        const m = bytes[i + 1], len = (bytes[i + 2] << 8) | bytes[i + 3];
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [(bytes[i + 7] << 8) | bytes[i + 8], (bytes[i + 5] << 8) | bytes[i + 6]];
        i += 2 + len;
      }
    }
    if (bytes.length > 30 && bytes[0] === 0x52 && bytes[8] === 0x57) { // WEBP
      const dv = new DataView(bytes.buffer, bytes.byteOffset);
      const tipo = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
      if (tipo === "VP8 ") return [dv.getUint16(26, true) & 0x3fff, dv.getUint16(28, true) & 0x3fff];
      if (tipo === "VP8L") { const b = dv.getUint32(21, true); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1]; }
      if (tipo === "VP8X") return [1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16)), 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16))];
    }
    return [0, 0];
  }
  const bytesDaImagem = (json, bin, i) => { const im = json.images[i]; if (!im || im.bufferView === undefined) return null; const bv = json.bufferViews[im.bufferView]; return bin.subarray(bv.byteOffset || 0, (bv.byteOffset || 0) + bv.byteLength); };

  // ── medir ─────────────────────────────────────────────────────────────────────────────────────────
  function medirJSON(json, bin) {
    const nos = json.nodes || [], malhas = json.meshes || [];
    let triangulos = 0, materiais = 0, malhasComPele = 0, malhasSimples = 0, formas = 0;
    for (const no of nos) {
      if (no.mesh === undefined) continue;
      const m = malhas[no.mesh];
      if (!m) continue;
      if (no.skin !== undefined || (m.primitives[0] && m.primitives[0].targets && m.primitives[0].targets.length)) malhasComPele++; else malhasSimples++;
      for (const p of m.primitives) {
        materiais++;
        formas = Math.max(formas, (p.targets || []).length);
        const modo = p.mode === undefined ? 4 : p.mode;
        const quantos = p.indices !== undefined ? json.accessors[p.indices].count : json.accessors[p.attributes.POSITION].count;
        triangulos += modo === 4 ? Math.floor(quantos / 3) : modo === 5 || modo === 6 ? Math.max(0, quantos - 2) : 0;
      }
    }
    const ossos = new Set();
    for (const s of json.skins || []) for (const j of s.joints) ossos.add(j);
    // o balanço: os grupos do VRM 0.x (cada osso de começo) ou as molas do 1.0
    const ex = json.extensions || {};
    let balanco = 0, ossosBalanco = 0;
    if (ex.VRM && ex.VRM.secondaryAnimation) for (const g of ex.VRM.secondaryAnimation.boneGroups || []) { balanco += (g.bones || []).length; ossosBalanco += contarFilhos(nos, g.bones || []); }
    if (ex.VRMC_springBone) for (const s of ex.VRMC_springBone.springs || []) { balanco++; ossosBalanco += (s.joints || []).length; }
    // as texturas: memória estimada como no Quest (comprimida, ~1 byte por pixel, com os mipmaps)
    let bytesTex = 0, maior = 0;
    const usadas = imagensUsadas(json);
    for (const i of usadas) {
      const b = bytesDaImagem(json, bin, i);
      const [w, h] = b ? tamanhoDaImagem(b) : [0, 0];
      bytesTex += w * h * 4 / 3;
      maior = Math.max(maior, w, h);
    }
    return { triangulos, materiais, malhas: malhasComPele + malhasSimples, malhasComPele, malhasSimples, ossos: ossos.size, balanco, ossosBalanco, formas,
      texturas: usadas.size, maiorTextura: maior, texturasMB: Math.round(bytesTex / 1048576 * 10) / 10, unicos: (json.materials || []).length };
  }
  function contarFilhos(nos, raizes) {
    let n = 0;
    const visto = new Set(), pilha = [...raizes];
    while (pilha.length) { const i = pilha.pop(); if (visto.has(i) || !nos[i]) continue; visto.add(i); n++; for (const f of nos[i].children || []) pilha.push(f); }
    return n;
  }
  /** As texturas usadas por um material (em qualquer lugar dele: o PBR, o MToon, as extensões). */
  function texturasDoMaterial(m, l = []) {
    const andar = (o) => {
      if (!o || typeof o !== "object") return;
      for (const [k, v] of Object.entries(o)) {
        if (v && typeof v === "object" && /texture$/i.test(k) && typeof v.index === "number") l.push(v);
        else if (v && typeof v === "object") andar(v);
      }
    };
    andar(m);
    return l;
  }
  function imagensUsadas(json) {
    const tex = new Set();
    for (const m of json.materials || []) for (const ti of texturasDoMaterial(m)) tex.add(ti.index);
    const ex = json.extensions || {};
    if (ex.VRM) {
      for (const mp of ex.VRM.materialProperties || []) for (const v of Object.values(mp.textureProperties || {})) tex.add(v);
      if (ex.VRM.meta && typeof ex.VRM.meta.texture === "number" && ex.VRM.meta.texture >= 0) tex.add(ex.VRM.meta.texture);
    }
    const ims = new Set();
    for (const i of tex) { const x = (json.textures || [])[i]; if (x && x.source !== undefined) ims.add(x.source); }
    if (ex.VRMC_vrm && ex.VRMC_vrm.meta && typeof ex.VRMC_vrm.meta.thumbnailImage === "number") ims.add(ex.VRMC_vrm.meta.thumbnailImage);
    return ims;
  }
  async function medir(blob) {
    const { json, bin } = abrirGLB(await blob.arrayBuffer());
    const m = medirJSON(json, bin);
    return { ...m, classificacao: classificar(m) };
  }

  // ── as partes das malhas, em arrays de trabalho ──────────────────────────────────────────────────
  /**
   * Cada parte (primitive) vira um conjunto próprio de pontos (os pontos que só ela usa, copiados), para poder
   * remapear as coordenadas de textura, juntar e reduzir sem mexer nas outras.
   */
  function lerParte(json, bin, p) {
    const atr = {};
    for (const [nome, i] of Object.entries(p.attributes)) atr[nome] = lerAcessor(json, bin, i);
    const nPontos = atr.POSITION.quantos;
    let idx;
    if (p.indices !== undefined) idx = Uint32Array.from(lerAcessor(json, bin, p.indices).dados);
    else { idx = new Uint32Array(nPontos); for (let i = 0; i < nPontos; i++) idx[i] = i; }
    const alvos = (p.targets || []).map((tg) => { const o = {}; for (const [nome, i] of Object.entries(tg)) o[nome] = lerAcessor(json, bin, i); return o; });
    return compactar({ atr, idx, alvos, material: p.material, extras: p.extras, extensoes: p.extensions });
  }
  /** Só os pontos usados pelos triângulos, renumerados. */
  function compactar(parte) {
    const n = parte.atr.POSITION.quantos, novo = new Int32Array(n).fill(-1);
    let k = 0;
    const idx = new Uint32Array(parte.idx.length);
    for (let i = 0; i < parte.idx.length; i++) { const v = parte.idx[i]; if (novo[v] < 0) novo[v] = k++; idx[i] = novo[v]; }
    const tirar = (a) => {
      const d = new a.dados.constructor(k * a.n);
      for (let v = 0; v < n; v++) if (novo[v] >= 0) for (let c = 0; c < a.n; c++) d[novo[v] * a.n + c] = a.dados[v * a.n + c];
      return { ...a, dados: d, quantos: k };
    };
    const atr = {};
    for (const [nome, a] of Object.entries(parte.atr)) atr[nome] = tirar(a);
    const alvos = parte.alvos.map((tg) => { if (!tg) return null; const o = {}; for (const [nome, a] of Object.entries(tg)) o[nome] = tirar(a); return o; });
    return { ...parte, atr, idx, alvos };
  }
  /** Junta várias partes (o mesmo material, a mesma malha) numa só. */
  function juntarPartes(partes) {
    if (partes.length === 1) return partes[0];
    const nomes = Object.keys(partes[0].atr).filter((n) => partes.every((p) => p.atr[n] && p.atr[n].n === partes[0].atr[n].n));
    const total = partes.reduce((s, p) => s + p.atr.POSITION.quantos, 0);
    const atr = {};
    for (const nome of nomes) {
      const a0 = partes[0].atr[nome], mesmo = partes.every((p) => p.atr[nome].tipo === a0.tipo && p.atr[nome].normalizado === a0.normalizado);
      const d = mesmo ? new a0.dados.constructor(total * a0.n) : new Float32Array(total * a0.n);
      let o = 0;
      for (const p of partes) { const a = p.atr[nome]; d.set(mesmo ? a.dados : emFloat(a), o); o += a.dados.length; }
      atr[nome] = { dados: d, n: a0.n, tipo: mesmo ? a0.tipo : 5126, normalizado: mesmo ? a0.normalizado : false, quantos: total };
    }
    const nAlvos = Math.max(...partes.map((p) => p.alvos.length));
    const alvos = [];
    for (let ti = 0; ti < nAlvos; ti++) {
      const o = {};
      const nomesAlvo = new Set(partes.flatMap((p) => Object.keys(p.alvos[ti] || {})));
      for (const nome of nomesAlvo) {
        const d = new Float32Array(total * 3);
        let base = 0;
        for (const p of partes) { const a = p.alvos[ti] && p.alvos[ti][nome]; if (a) d.set(emFloat(a), base * 3); base += p.atr.POSITION.quantos; }
        o[nome] = { dados: d, n: 3, tipo: 5126, normalizado: false, quantos: total };
      }
      alvos.push(nomesAlvo.size ? o : null); // (null: a forma não mexe essas partes, fica tudo zero)
    }
    const idx = new Uint32Array(partes.reduce((s, p) => s + p.idx.length, 0));
    let o = 0, base = 0;
    for (const p of partes) { for (let i = 0; i < p.idx.length; i++) idx[o + i] = p.idx[i] + base; o += p.idx.length; base += p.atr.POSITION.quantos; }
    return { atr, idx, alvos, material: partes[0].material, extras: partes[0].extras };
  }

  // ── juntar as malhas com pele numa só (o Quest conta cada malha) ───────────────────────────────────
  /**
   * As malhas presas nos ossos (com pele) viram uma só malha, com uma pele que tem os ossos de todas (a pele de uma
   * malha não usa a posição do nó dela, então juntar não mexe em nada). As formas do rosto ficam uma depois da outra
   * e as expressões do VRM passam a apontar para a malha nova. Só junta as que aparecem do mesmo jeito em primeira
   * pessoa (a cabeça escondida continua separada) e quando o mesmo osso tem a mesma pose de ligação nas duas peles.
   * Mexe no json (malhas, nós, peles, VRM) e em partesDe (alinhado com json.meshes).
   */
  function juntarMalhas(json, bin, partesDe, ex, vrm0) {
    const nos = json.nodes || [], usos = new Map();
    nos.forEach((n, i) => { if (n.mesh !== undefined) (usos.get(n.mesh) || usos.set(n.mesh, []).get(n.mesh)).push(i); });
    const v1 = ex.VRMC_vrm || null;
    const tipoPrimeira = (mi, ni) => {
      const a = vrm0 ? ((ex.VRM.firstPerson || {}).meshAnnotations || []).find((x) => x.mesh === mi) : v1 ? ((v1.firstPerson || {}).meshAnnotations || []).find((x) => x.node === ni) : null;
      return String(a ? (vrm0 ? a.firstPersonFlag : a.type) : "auto").toLowerCase();
    };
    const grupos = new Map();
    for (const [mi, ns] of usos) {
      if (ns.length !== 1 || nos[ns[0]].skin === undefined || !partesDe[mi].length) continue;
      if (partesDe[mi].some((p) => p.cru || !p.atr.JOINTS_0 || !p.atr.WEIGHTS_0)) continue;
      const k = tipoPrimeira(mi, ns[0]);
      (grupos.get(k) || grupos.set(k, []).get(k)).push({ mi, ni: ns[0] });
    }
    const IDENT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const removidas = new Set();
    for (const lista of grupos.values()) {
      if (lista.length < 2) continue;
      // a pele de todas: os ossos de cada uma (o mesmo osso só se a pose de ligação bater)
      const juntas = [], ibm = [], onde = new Map(), ok = [];
      for (const g of lista) {
        const s = json.skins[nos[g.ni].skin];
        const m = s.inverseBindMatrices !== undefined ? emFloat(lerAcessor(json, bin, s.inverseBindMatrices)) : null;
        let bate = true;
        s.joints.forEach((j, k) => {
          if (!onde.has(j)) return;
          const a = onde.get(j), mat = m ? m.subarray(k * 16, k * 16 + 16) : IDENT;
          for (let c = 0; c < 16; c++) if (Math.abs(ibm[a * 16 + c] - mat[c]) > 1e-3 * (1 + Math.abs(mat[c]))) bate = false;
        });
        if (!bate) continue;
        s.joints.forEach((j, k) => { if (!onde.has(j)) { onde.set(j, juntas.length); juntas.push(j); ibm.push(...(m ? m.subarray(k * 16, k * 16 + 16) : IDENT)); } });
        g.mapa = s.joints.map((j) => onde.get(j));
        ok.push(g);
      }
      if (ok.length < 2) continue;
      const Tipo = juntas.length < 256 ? Uint8Array : Uint16Array;
      let total = 0;
      const nomes = [], pesos = [];
      for (const g of ok) {
        const malha = json.meshes[g.mi], n = partesDe[g.mi][0].alvos.length;
        g.base = total; total += n;
        const tn = (malha.extras && malha.extras.targetNames) || [];
        for (let k = 0; k < n; k++) { const nome = tn[k] || `${malha.name || "malha" + g.mi}_${k}`; nomes.push(nomes.includes(nome) ? `${malha.name || g.mi}.${nome}` : nome); pesos.push((malha.weights || [])[k] || 0); }
        for (const p of partesDe[g.mi]) {
          const J = p.atr.JOINTS_0, d = new Tipo(J.dados.length);
          for (let i = 0; i < d.length; i++) d[i] = g.mapa[J.dados[i]] || 0;
          p.atr.JOINTS_0 = { ...J, dados: d, tipo: Tipo === Uint8Array ? 5121 : 5123, normalizado: false };
          const alvos = new Array(0);
          for (let k = 0; k < g.base; k++) alvos.push(null);
          alvos.push(...p.alvos);
          p.alvos = alvos;
        }
      }
      for (const g of ok) for (const p of partesDe[g.mi]) while (p.alvos.length < total) p.alvos.push(null);
      const primeiro = ok[0];
      json.skins.push({ joints: juntas, _ibm: new Float32Array(ibm), ...(json.skins[nos[primeiro.ni].skin].skeleton !== undefined ? { skeleton: json.skins[nos[primeiro.ni].skin].skeleton } : {}) });
      partesDe[primeiro.mi] = ok.flatMap((g) => partesDe[g.mi]);
      const base = json.meshes[primeiro.mi];
      json.meshes[primeiro.mi] = { ...base, name: base.name || "Corpo", ...(total ? { weights: pesos, extras: { ...(base.extras || {}), targetNames: nomes } } : {}) };
      if (!total) { delete json.meshes[primeiro.mi].weights; }
      nos[primeiro.ni].skin = json.skins.length - 1;
      for (const g of ok.slice(1)) { delete nos[g.ni].mesh; delete nos[g.ni].skin; partesDe[g.mi] = []; removidas.add(g.mi); }
      // as expressões apontam para a malha nova (e a forma de cada uma, depois das anteriores)
      const de = new Map(ok.map((g) => [g.mi, g])), deNo = new Map(ok.map((g) => [g.ni, g]));
      if (vrm0) {
        for (const gr of (ex.VRM.blendShapeMaster || {}).blendShapeGroups || []) for (const b of gr.binds || []) { const g = de.get(b.mesh); if (g) { b.mesh = primeiro.mi; b.index += g.base; } }
        if (ex.VRM.firstPerson && ex.VRM.firstPerson.meshAnnotations) ex.VRM.firstPerson.meshAnnotations = ex.VRM.firstPerson.meshAnnotations.filter((a) => !removidas.has(a.mesh));
      } else if (v1) {
        const todas = v1.expressions ? [...Object.values(v1.expressions.preset || {}), ...Object.values(v1.expressions.custom || {})] : [];
        for (const e of todas) for (const b of e.morphTargetBinds || []) { const g = deNo.get(b.node); if (g) { b.node = primeiro.ni; b.index += g.base; } }
        if (v1.firstPerson && v1.firstPerson.meshAnnotations) v1.firstPerson.meshAnnotations = v1.firstPerson.meshAnnotations.filter((a) => !ok.slice(1).some((g) => g.ni === a.node));
      }
    }
    if (!removidas.size) return;
    // tira as malhas que sobraram vazias e renumera as outras
    const novo = new Map();
    let k = 0;
    for (let mi = 0; mi < json.meshes.length; mi++) if (!removidas.has(mi)) novo.set(mi, k++);
    json.meshes = json.meshes.filter((m, mi) => !removidas.has(mi));
    const partes = partesDe.filter((p, mi) => !removidas.has(mi));
    partesDe.length = 0; partesDe.push(...partes);
    for (const n of nos) if (n.mesh !== undefined) n.mesh = novo.get(n.mesh);
    if (vrm0) {
      for (const gr of (ex.VRM.blendShapeMaster || {}).blendShapeGroups || []) gr.binds = (gr.binds || []).filter((b) => novo.has(b.mesh)).map((b) => ({ ...b, mesh: novo.get(b.mesh) }));
      if (ex.VRM.firstPerson && ex.VRM.firstPerson.meshAnnotations) for (const a of ex.VRM.firstPerson.meshAnnotations) a.mesh = novo.get(a.mesh);
    }
    // as peles que ninguém usa mais saem
    const usadas = [...new Set(nos.filter((n) => n.skin !== undefined).map((n) => n.skin))].sort((a, b) => a - b), novaPele = new Map(usadas.map((s, i) => [s, i]));
    json.skins = usadas.map((s) => json.skins[s]);
    for (const n of nos) if (n.skin !== undefined) n.skin = novaPele.get(n.skin);
  }

  // ── reduzir triângulos (QEM, colapso de meia aresta) ─────────────────────────────────────────────
  class Monte {
    constructor() { this.c = []; this.u = []; this.v = []; this.su = []; this.sv = []; }
    get tamanho() { return this.c.length; }
    por(c, u, v, su, sv) {
      const a = this.c, n = a.length;
      a.push(c); this.u.push(u); this.v.push(v); this.su.push(su); this.sv.push(sv);
      let i = n;
      while (i > 0) { const p = (i - 1) >> 1; if (a[p] <= a[i]) break; this.trocar(i, p); i = p; }
    }
    tirar() {
      const a = this.c, r = [a[0], this.u[0], this.v[0], this.su[0], this.sv[0]], ult = a.length - 1;
      this.trocar(0, ult);
      a.pop(); this.u.pop(); this.v.pop(); this.su.pop(); this.sv.pop();
      let i = 0;
      for (;;) {
        const e = 2 * i + 1, d = e + 1;
        let m = i;
        if (e < a.length && a[e] < a[m]) m = e;
        if (d < a.length && a[d] < a[m]) m = d;
        if (m === i) break;
        this.trocar(i, m); i = m;
      }
      return r;
    }
    trocar(i, j) { for (const l of [this.c, this.u, this.v, this.su, this.sv]) { const x = l[i]; l[i] = l[j]; l[j] = x; } }
  }
  /**
   * Reduz os triângulos de uma parte até `alvo`. Só os índices mudam (os pontos continuam os mesmos), por isso os pesos
   * dos ossos, as formas do rosto e as texturas continuam valendo. → novos índices (Uint32Array).
   */
  function reduzir(parte, alvo) {
    const P = emFloat(parte.atr.POSITION), n = parte.atr.POSITION.quantos, idx = parte.idx, m = idx.length / 3;
    if (m <= alvo || n < 4) return idx;
    // tamanho (para as tolerâncias)
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], P[i * 3 + c]); mx[c] = Math.max(mx[c], P[i * 3 + c]); }
    const diag = Math.hypot(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) || 1;
    // os LUGARES: os pontos no mesmo lugar (as costuras de textura e as quinas duras) são "cunhas" de um lugar só,
    // e o colapso é de lugar para lugar (cada cunha vai para a cunha vizinha do outro lado, então a costura continua)
    const q = diag * 1e-5, lugar = new Int32Array(n), porChave = new Map(), cunhas = [];
    for (let i = 0; i < n; i++) {
      const k = Math.round(P[i * 3] / q) + "," + Math.round(P[i * 3 + 1] / q) + "," + Math.round(P[i * 3 + 2] / q);
      let l = porChave.get(k);
      if (l === undefined) { l = cunhas.length; porChave.set(k, l); cunhas.push([]); }
      lugar[i] = l; cunhas[l].push(i);
    }
    const nL = cunhas.length;
    // o quanto custa mexer: as formas do rosto (o rosto sai por último)
    const peso = new Float32Array(nL).fill(1);
    for (const tg of parte.alvos) {
      if (!tg || !tg.POSITION) continue;
      const d = emFloat(tg.POSITION);
      for (let i = 0; i < n; i++) if (Math.abs(d[i * 3]) + Math.abs(d[i * 3 + 1]) + Math.abs(d[i * 3 + 2]) > diag * 0.0008) peso[lugar[i]] = 12;
    }
    // e os ossos: juntar pontos de ossos diferentes estraga as juntas
    const J = parte.atr.JOINTS_0 ? parte.atr.JOINTS_0.dados : null, W = parte.atr.WEIGHTS_0 ? emFloat(parte.atr.WEIGHTS_0) : null;
    const difOssos = (a, b) => {
      if (!J || !W) return 0;
      let s = 0;
      for (let x = 0; x < 4; x++) {
        const ja = J[a * 4 + x], wa = W[a * 4 + x];
        let wb = 0;
        for (let y = 0; y < 4; y++) if (J[b * 4 + y] === ja) wb = W[b * 4 + y];
        s += Math.abs(wa - wb);
      }
      for (let y = 0; y < 4; y++) { const jb = J[b * 4 + y]; let tem = false; for (let x = 0; x < 4; x++) if (J[a * 4 + x] === jb) tem = true; if (!tem) s += W[b * 4 + y]; }
      return s / 2;
    };
    // os triângulos de cada ponto
    const tri = Uint32Array.from(idx), vivo = new Uint8Array(m).fill(1);
    const dePonto = Array.from({ length: n }, () => []);
    for (let f = 0; f < m; f++) for (let c = 0; c < 3; c++) dePonto[tri[f * 3 + c]].push(f);
    // as quádricas de cada lugar (o erro de sair do plano dos triângulos em volta)
    const Q = new Float64Array(nL * 10);
    const somarPlano = (l, a, b, c, d, w) => {
      const o = l * 10;
      Q[o] += w * a * a; Q[o + 1] += w * a * b; Q[o + 2] += w * a * c; Q[o + 3] += w * a * d;
      Q[o + 4] += w * b * b; Q[o + 5] += w * b * c; Q[o + 6] += w * b * d;
      Q[o + 7] += w * c * c; Q[o + 8] += w * c * d; Q[o + 9] += w * d * d;
    };
    // a normal (sem dividir) de um triângulo pelos lugares, com o lugar `de` trocado pelo `para`
    const normal = (a, b, c, out) => {
      const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
      const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
      out[0] = uy * vz - uz * vy; out[1] = uz * vx - ux * vz; out[2] = ux * vy - uy * vx;
      return Math.hypot(out[0], out[1], out[2]);
    };
    const nrm = [0, 0, 0], nrm2 = [0, 0, 0];
    for (let f = 0; f < m; f++) {
      const a = tri[f * 3], b = tri[f * 3 + 1], c = tri[f * 3 + 2], area2 = normal(a, b, c, nrm);
      if (area2 < 1e-20) continue;
      const nx = nrm[0] / area2, ny = nrm[1] / area2, nz = nrm[2] / area2, d = -(nx * P[a * 3] + ny * P[a * 3 + 1] + nz * P[a * 3 + 2]);
      for (const v of [a, b, c]) somarPlano(lugar[v], nx, ny, nz, d, area2 / 2);
    }
    // as bordas (arestas de um triângulo só, contando as costuras como ligadas): um plano em pé segura a borda
    const chave = (a, b) => (a < b ? a * 4294967296 + b : b * 4294967296 + a);
    const usoAresta = new Map();
    for (let f = 0; f < m; f++) for (let c = 0; c < 3; c++) { const k = chave(lugar[tri[f * 3 + c]], lugar[tri[f * 3 + (c + 1) % 3]]); usoAresta.set(k, (usoAresta.get(k) || 0) + 1); }
    const borda = new Uint8Array(nL), bordaDe = new Map(); // lugar → Set(lugares vizinhos na borda)
    const ligarBorda = (a, b) => { (bordaDe.get(a) || bordaDe.set(a, new Set()).get(a)).add(b); (bordaDe.get(b) || bordaDe.set(b, new Set()).get(b)).add(a); };
    for (let f = 0; f < m; f++) for (let c = 0; c < 3; c++) {
      const va = tri[f * 3 + c], vb = tri[f * 3 + (c + 1) % 3], vc = tri[f * 3 + (c + 2) % 3], la = lugar[va], lb = lugar[vb];
      const uso = usoAresta.get(chave(la, lb));
      if (uso === 2) continue;
      borda[la] = borda[lb] = 1;
      if (uso !== 1) continue; // (aresta de mais de dois triângulos: os dois pontos ficam presos)
      ligarBorda(la, lb);
      const ar = normal(va, vb, vc, nrm);
      if (ar < 1e-20) continue;
      const ex = P[vb * 3] - P[va * 3], ey = P[vb * 3 + 1] - P[va * 3 + 1], ez = P[vb * 3 + 2] - P[va * 3 + 2], el = Math.hypot(ex, ey, ez) || 1;
      let px = ey * nrm[2] - ez * nrm[1], py = ez * nrm[0] - ex * nrm[2], pz = ex * nrm[1] - ey * nrm[0];
      const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
      const d = -(px * P[va * 3] + py * P[va * 3 + 1] + pz * P[va * 3 + 2]);
      for (const l of [la, lb]) somarPlano(l, px, py, pz, d, el * el * 20);
    }
    const versao = new Uint32Array(nL), vivoL = new Uint8Array(nL).fill(1);
    const vivoPonto = (v) => dePonto[v].some((f) => vivo[f]);
    const erro = (U, V) => {
      const ou = U * 10, ov = V * 10, rv = cunhas[V][0], x = P[rv * 3], y = P[rv * 3 + 1], z = P[rv * 3 + 2];
      const a = Q[ou] + Q[ov], b = Q[ou + 1] + Q[ov + 1], c = Q[ou + 2] + Q[ov + 2], d = Q[ou + 3] + Q[ov + 3];
      const e = Q[ou + 4] + Q[ov + 4], f = Q[ou + 5] + Q[ov + 5], g = Q[ou + 6] + Q[ov + 6], h = Q[ou + 7] + Q[ov + 7], i = Q[ou + 8] + Q[ov + 8], j = Q[ou + 9] + Q[ov + 9];
      const r = a * x * x + 2 * b * x * y + 2 * c * x * z + 2 * d * x + e * y * y + 2 * f * y * z + 2 * g * y + h * z * z + 2 * i * z + j;
      return Math.max(0, r) * Math.max(peso[U], peso[V] > 1 ? 2 : 1) + difOssos(cunhas[U][0], rv) * diag * diag * 0.002;
    };
    const pode = (U, V) => {
      if (U === V || !vivoL[U] || !vivoL[V]) return false;
      if (borda[U]) { const s = bordaDe.get(U); if (!s || !s.has(V)) return false; } // na borda, só ao longo dela
      return true;
    };
    /** Cada cunha de U → a cunha de V com quem divide uma aresta; null se alguma não tiver (o colapso rasgaria a textura). */
    const parear = (U, V) => {
      const pares = [];
      for (const u of cunhas[U]) {
        let achou = -1, usado = false;
        for (const f of dePonto[u]) {
          if (!vivo[f]) continue;
          usado = true;
          for (let c = 0; c < 3; c++) { const w = tri[f * 3 + c]; if (lugar[w] === V) { achou = w; break; } }
          if (achou >= 0) break;
        }
        if (!usado) continue;
        if (achou < 0) return null;
        pares.push([u, achou]);
      }
      return pares.length ? pares : null;
    };
    const vizinhos = (L, fora) => {
      const s = new Set();
      for (const v of cunhas[L]) for (const f of dePonto[v]) if (vivo[f]) for (let c = 0; c < 3; c++) { const w = lugar[tri[f * 3 + c]]; if (w !== L && w !== fora) s.add(w); }
      return s;
    };
    const monte = new Monte();
    const empurrar = (U, V) => { if (pode(U, V)) monte.por(erro(U, V), U, V, versao[U], versao[V]); };
    const vistas = new Set();
    for (let f = 0; f < m; f++) for (let c = 0; c < 3; c++) {
      const a = lugar[tri[f * 3 + c]], b = lugar[tri[f * 3 + (c + 1) % 3]], k = chave(a, b);
      if (a === b || vistas.has(k)) continue;
      vistas.add(k); empurrar(a, b); empurrar(b, a);
    }
    let vivos = m;
    const pv = [0, 0, 0];
    while (vivos > alvo && monte.tamanho) {
      const [, U, V, su, sv] = monte.tirar();
      if (su !== versao[U] || sv !== versao[V] || !pode(U, V)) continue;
      const pares = parear(U, V);
      if (!pares) continue;
      // não pode virar nenhum triângulo do avesso (nem deixar um quase sem área)
      const rv = cunhas[V][0];
      pv[0] = P[rv * 3]; pv[1] = P[rv * 3 + 1]; pv[2] = P[rv * 3 + 2];
      let ok = true, ligados = 0;
      for (const [u] of pares) {
        for (const f of dePonto[u]) {
          if (!vivo[f]) continue;
          const a = tri[f * 3], b = tri[f * 3 + 1], c = tri[f * 3 + 2];
          if (lugar[a] === V || lugar[b] === V || lugar[c] === V) { ligados++; continue; }
          const l0 = normal(a, b, c, nrm);
          // o mesmo triângulo com u no lugar de V
          const pp = (w, k) => (w === u ? pv[k] : P[w * 3 + k]);
          const ux = pp(b, 0) - pp(a, 0), uy = pp(b, 1) - pp(a, 1), uz = pp(b, 2) - pp(a, 2);
          const vx = pp(c, 0) - pp(a, 0), vy = pp(c, 1) - pp(a, 1), vz = pp(c, 2) - pp(a, 2);
          nrm2[0] = uy * vz - uz * vy; nrm2[1] = uz * vx - ux * vz; nrm2[2] = ux * vy - uy * vx;
          const l1 = Math.hypot(nrm2[0], nrm2[1], nrm2[2]);
          if (l1 < l0 * 0.02 || (nrm[0] * nrm2[0] + nrm[1] * nrm2[1] + nrm[2] * nrm2[2]) < 0.25 * l0 * l1) { ok = false; break; }
        }
        if (!ok) break;
      }
      if (!ok || !ligados) continue;
      // colapsa: cada cunha de U vai para cima da sua cunha em V
      for (const [u, v] of pares) {
        for (const f of dePonto[u]) {
          if (!vivo[f]) continue;
          const a = tri[f * 3], b = tri[f * 3 + 1], c = tri[f * 3 + 2];
          if (lugar[a] === V || lugar[b] === V || lugar[c] === V) { vivo[f] = 0; vivos--; continue; }
          for (let k = 0; k < 3; k++) if (tri[f * 3 + k] === u) tri[f * 3 + k] = v;
          dePonto[v].push(f);
        }
        dePonto[u] = [];
      }
      if (borda[U]) { const s = bordaDe.get(U); if (s) for (const w of s) if (w !== V) ligarBorda(V, w); }
      if (borda[U]) borda[V] = 1;
      vivoL[U] = 0;
      cunhas[U] = [];
      for (let k = 0; k < 10; k++) Q[V * 10 + k] += Q[U * 10 + k];
      if (peso[U] > peso[V]) peso[V] = peso[U];
      for (const v of cunhas[V]) dePonto[v] = dePonto[v].filter((f) => vivo[f]);
      cunhas[V] = cunhas[V].filter(vivoPonto).concat(cunhas[V].filter((v) => !vivoPonto(v)));
      versao[V]++;
      for (const w of vizinhos(V)) { versao[w]++; empurrar(V, w); empurrar(w, V); for (const x of vizinhos(w, V)) empurrar(w, x); }
    }
    const out = new Uint32Array(vivos * 3);
    let k = 0;
    for (let f = 0; f < m; f++) if (vivo[f]) { out[k++] = tri[f * 3]; out[k++] = tri[f * 3 + 1]; out[k++] = tri[f * 3 + 2]; }
    return out;
  }

  // ── imagens (abrir, diminuir, juntar no atlas, gravar) ───────────────────────────────────────────
  async function abrirImagem(bytes, mime) {
    const blob = new Blob([bytes], { type: mime || "image/png" });
    if (window.createImageBitmap) return createImageBitmap(blob);
    const url = URL.createObjectURL(blob);
    try { const im = new Image(); im.src = url; await im.decode(); return im; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  const emSRGB = (c) => c.map((v, i) => (i === 3 ? v : v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
  const tela = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
  function temTransparencia(c) {
    const g = c.getContext("2d"), d = g.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
    return false;
  }
  async function gravarTela(c, alfa) {
    const tipo = alfa ? "image/png" : "image/jpeg";
    const blob = await new Promise((ok) => c.toBlob(ok, tipo, 0.9));
    return { bytes: new Uint8Array(await blob.arrayBuffer()), mime: tipo };
  }
  /** Prateleiras: cada retângulo {w, h} ganha um {x, y}; devolve a altura usada (ou Infinity se não coube na largura). */
  function empacotar(rets, L) {
    const ordem = rets.map((r, i) => i).sort((a, b) => rets[b].h - rets[a].h);
    let x = 0, y = 0, alt = 0;
    for (const i of ordem) {
      const r = rets[i];
      if (r.w > L) return Infinity;
      if (x + r.w > L) { x = 0; y += alt; alt = 0; }
      r.x = x; r.y = y; x += r.w; alt = Math.max(alt, r.h);
    }
    return y + alt;
  }

  // ── otimizar ──────────────────────────────────────────────────────────────────────────────────────
  async function otimizar(blob, { triangulos = 10000, textura = 1024, atlas = true, semBalanco = false } = {}, progresso = () => {}) {
    const fonte = abrirGLB(await blob.arrayBuffer());
    const antes = medirJSON(fonte.json, fonte.bin);
    const json = JSON.parse(JSON.stringify(fonte.json)), bin = fonte.bin;
    const avisos = [];
    const usados = json.extensionsUsed || [];
    if (usados.includes("KHR_draco_mesh_compression") || usados.includes("EXT_meshopt_compression")) throw new Error(t("Esse .vrm tem as malhas comprimidas (Draco ou Meshopt): abra e salve sem compressão antes."));
    const ex = json.extensions || (json.extensions = {});
    const vrm0 = !!ex.VRM;
    if (!vrm0 && !ex.VRMC_vrm) avisos.push(t("O arquivo não tem os dados de VRM: sai como um modelo simples."));
    json.materials = json.materials || [];
    const imagens = []; // as novas imagens: {bytes, mime, nome}
    const mapaImagem = new Map(); // imagem antiga → nova
    const texturasNovas = []; // {source (nova imagem), sampler}
    const mapaTextura = new Map();
    const imagemNova = (bytes, mime, nome) => { imagens.push({ bytes, mime, nome }); return imagens.length - 1; };
    const texturaNova = (im, sampler) => { texturasNovas.push({ source: im, sampler }); return texturasNovas.length - 1; };
    const abertas = new Map(); // imagem antiga → ImageBitmap
    const abrirAntiga = async (i) => {
      if (abertas.has(i)) return abertas.get(i);
      const b = bytesDaImagem(fonte.json, bin, i);
      const im = b ? await abrirImagem(b, fonte.json.images[i].mimeType).catch(() => null) : null;
      abertas.set(i, im);
      return im;
    };

    // 1. as partes de cada malha
    progresso(t("Lendo as malhas..."));
    const partesDe = (json.meshes || []).map((malha) => malha.primitives.map((p) => {
      const modo = p.mode === undefined ? 4 : p.mode;
      return modo === 4 ? lerParte(fonte.json, bin, p) : { cru: p };
    }));
    if (atlas) juntarMalhas(json, bin, partesDe, ex, vrm0);

    // 2. o atlas: os materiais de cada tipo (opaco, recortado, transparente) numa textura só
    const novoMaterial = new Map(); // material antigo → novo
    const ajusteUV = new Map(); // material antigo → {x, y, w, h} (em 0..1 do atlas)
    const mtoon = (m) => (m.extensions && m.extensions.VRMC_materials_mtoon) || null;
    const props0 = (i) => (vrm0 ? (ex.VRM.materialProperties || [])[i] || null : null);
    const repete = (i) => {
      // o material repete a textura (as coordenadas passam de 0..1) ou mexe nela (anima, desloca): fica de fora
      const m = json.materials[i], b = m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture;
      if (b && ((b.texCoord || 0) !== 0 || (b.extensions && b.extensions.KHR_texture_transform))) return true;
      const mt = mtoon(m);
      if (mt && ((mt.uvAnimationScrollXSpeedFactor || 0) || (mt.uvAnimationScrollYSpeedFactor || 0) || (mt.uvAnimationRotationSpeedFactor || 0))) return true;
      const p0 = props0(i);
      if (p0) {
        const v = p0.vectorProperties || {}, f = p0.floatProperties || {};
        if (v._MainTex && (v._MainTex[0] || v._MainTex[1] || v._MainTex[2] !== 1 || v._MainTex[3] !== 1)) return true;
        if (f._UvAnimScrollX || f._UvAnimScrollY || f._UvAnimRotation) return true;
      }
      for (const partes of partesDe) for (const p of partes) {
        if (p.cru || p.material !== i) continue;
        const uv = p.atr.TEXCOORD_0;
        if (!uv) continue;
        const f = emFloat(uv);
        for (let k = 0; k < f.length; k++) if (f[k] < -0.02 || f[k] > 1.02) return true;
      }
      return false;
    };
    const tipoDe = (i) => { const m = json.materials[i]; return (m.alphaMode || "OPAQUE") + (m.doubleSided ? "|2" : "|1") + (mtoon(m) || props0(i) ? "|mtoon" : (m.extensions && m.extensions.KHR_materials_unlit ? "|unlit" : "|pbr")); };
    const materiaisUsados = new Set();
    for (const partes of partesDe) for (const p of partes) if (p.material !== undefined) materiaisUsados.add(p.cru ? p.cru.material : p.material);
    if (atlas) {
      const grupos = new Map();
      for (const i of materiaisUsados) {
        if (repete(i)) continue;
        const k = tipoDe(i);
        (grupos.get(k) || grupos.set(k, []).get(k)).push(i);
      }
      for (const [tipo, lista] of grupos) {
        if (lista.length < 2) continue;
        progresso(t("Juntando {n} materiais num atlas...", { n: lista.length }));
        // o pedaço de cada material: o tamanho da textura dele (ou um quadradinho da cor)
        const itens = [];
        for (const i of lista) {
          const m = json.materials[i], pbr = m.pbrMetallicRoughness || {};
          const ti = pbr.baseColorTexture ? (json.textures || [])[pbr.baseColorTexture.index] : null;
          const im = ti && ti.source !== undefined ? await abrirAntiga(ti.source) : null;
          const mt = mtoon(m), p0 = props0(i);
          let sombraTex = null;
          if (mt && mt.shadeMultiplyTexture) { const st = json.textures[mt.shadeMultiplyTexture.index]; sombraTex = st ? await abrirAntiga(st.source) : null; }
          else if (p0 && p0.textureProperties && p0.textureProperties._ShadeTexture !== undefined) { const st = json.textures[p0.textureProperties._ShadeTexture]; sombraTex = st ? await abrirAntiga(st.source) : null; }
          // as cores no espaço da imagem (sRGB): as do glTF e do MToon 1.0 são lineares; as do MToon 0.x já vêm em sRGB
          const vp = (p0 && p0.shader !== "VRM_USE_GLTFSHADER" && p0.vectorProperties) || null;
          const cor = vp && vp._Color ? vp._Color : emSRGB(pbr.baseColorFactor || [1, 1, 1, 1]);
          const sombra = mt ? emSRGB(mt.shadeColorFactor || [1, 1, 1]) : vp && vp._ShadeColor ? vp._ShadeColor : cor;
          itens.push({ i, im, sombraTex, cor, sombra, w: im ? im.width : 8, h: im ? im.height : 8 });
        }
        // o tamanho no atlas: a maior escala em que todos cabem (com 4 px de margem)
        const margem = 4;
        let L = 64;
        while (L < textura && empacotar(itens.map((x) => ({ w: x.w + margem * 2, h: x.h + margem * 2 })), L) > L) L *= 2;
        L = Math.min(L, textura);
        let esc = 1;
        for (let tentativa = 0; tentativa < 40; tentativa++) {
          const rets = itens.map((x) => ({ w: Math.max(4, Math.round(x.w * esc)) + margem * 2, h: Math.max(4, Math.round(x.h * esc)) + margem * 2 }));
          const alt = empacotar(rets, L);
          if (alt <= L) { itens.forEach((x, k) => Object.assign(x, { r: rets[k] })); break; }
          esc *= 0.85;
        }
        if (!itens[0].r) { avisos.push(t("Os materiais \"{tipo}\" não couberam num atlas: ficaram separados.", { tipo })); continue; }
        // desenha: a textura vezes a cor (e a da sombra vezes a cor da sombra)
        const ca = tela(L, L), cs = tela(L, L), ga = ca.getContext("2d"), gs = cs.getContext("2d");
        const pintar = (g, im, cor, r) => {
          const x = r.x + margem, y = r.y + margem, w = r.w - margem * 2, h = r.h - margem * 2;
          const pedaco = tela(w, h), gp = pedaco.getContext("2d");
          if (im) gp.drawImage(im, 0, 0, w, h); else { gp.fillStyle = "#fff"; gp.fillRect(0, 0, w, h); }
          gp.globalCompositeOperation = "multiply";
          gp.fillStyle = `rgb(${Math.round(cor[0] * 255)},${Math.round(cor[1] * 255)},${Math.round(cor[2] * 255)})`;
          gp.fillRect(0, 0, w, h);
          gp.globalCompositeOperation = "destination-in"; // devolve a transparência da textura (o multiply a perde)
          if (im) gp.drawImage(im, 0, 0, w, h); else gp.fillRect(0, 0, w, h);
          gp.globalCompositeOperation = "source-over";
          // a margem: o pedaço esticado por baixo (as bordas não sangram a cor do vizinho)
          g.globalAlpha = cor[3] === undefined ? 1 : cor[3];
          g.drawImage(pedaco, r.x, r.y, r.w, r.h);
          g.drawImage(pedaco, x, y, w, h);
          g.globalAlpha = 1;
        };
        for (const x of itens) {
          pintar(ga, x.im, x.cor, x.r);
          pintar(gs, x.sombraTex || x.im, x.sombra, x.r);
          ajusteUV.set(x.i, { x: (x.r.x + margem) / L, y: (x.r.y + margem) / L, w: (x.r.w - margem * 2) / L, h: (x.r.h - margem * 2) / L, solido: !x.im });
        }
        const alfa = !/^OPAQUE/.test(tipo) && temTransparencia(ca);
        const ga2 = await gravarTela(ca, alfa), gs2 = await gravarTela(cs, alfa);
        const amostra = (() => { const m0 = json.materials[lista[0]], b = m0.pbrMetallicRoughness && m0.pbrMetallicRoughness.baseColorTexture; return b && json.textures[b.index] ? json.textures[b.index].sampler : undefined; })();
        const texA = texturaNova(imagemNova(ga2.bytes, ga2.mime, "atlas"), amostra), texS = texturaNova(imagemNova(gs2.bytes, gs2.mime, "atlas_sombra"), amostra);
        // o material novo: o primeiro do grupo, com o atlas e as cores em branco
        const base = JSON.parse(JSON.stringify(json.materials[lista[0]]));
        base.name = `Atlas ${tipo.split("|")[0].toLowerCase()} (${lista.length})`;
        base.pbrMetallicRoughness = { ...(base.pbrMetallicRoughness || {}), baseColorFactor: [1, 1, 1, 1], baseColorTexture: { index: -1 - texA } };
        delete base.pbrMetallicRoughness.metallicRoughnessTexture;
        delete base.normalTexture; delete base.occlusionTexture; delete base.emissiveTexture;
        base.emissiveFactor = [0, 0, 0];
        const mt = mtoon(base);
        if (mt) {
          mt.shadeColorFactor = [1, 1, 1];
          mt.shadeMultiplyTexture = { index: -1 - texS };
          for (const k of ["shadingShiftTexture", "matcapTexture", "rimMultiplyTexture", "outlineWidthMultiplyTexture", "uvAnimationMaskTexture"]) delete mt[k];
          mt.matcapFactor = [0, 0, 0];
        }
        json.materials.push(base);
        const novo = json.materials.length - 1;
        if (vrm0) {
          const mp = JSON.parse(JSON.stringify(props0(lista[0]) || { name: base.name, shader: "VRM/MToon", floatProperties: {}, vectorProperties: {}, textureProperties: {}, keywordMap: {}, tagMap: {} }));
          mp.name = base.name;
          mp.textureProperties = { _MainTex: -1 - texA, _ShadeTexture: -1 - texS };
          mp.vectorProperties = { ...(mp.vectorProperties || {}), _Color: [1, 1, 1, 1], _ShadeColor: [1, 1, 1, 1], _EmissionColor: [0, 0, 0, 1], _MainTex: [0, 0, 1, 1], _ShadeTexture: [0, 0, 1, 1] };
          if (mp.keywordMap) { delete mp.keywordMap._NORMALMAP; }
          (ex.VRM.materialProperties = ex.VRM.materialProperties || [])[novo] = mp;
        }
        for (const i of lista) novoMaterial.set(i, novo);
      }
      // as coordenadas de textura das partes que foram para o atlas
      for (const partes of partesDe) for (const p of partes) {
        if (p.cru || !ajusteUV.has(p.material)) continue;
        const a = ajusteUV.get(p.material), n = p.atr.POSITION.quantos;
        const uv = p.atr.TEXCOORD_0 ? emFloat(p.atr.TEXCOORD_0) : new Float32Array(n * 2).fill(0.5);
        const out = new Float32Array(n * 2);
        for (let k = 0; k < n; k++) {
          const u = a.solido ? 0.5 : Math.min(1, Math.max(0, uv[k * 2])), v = a.solido ? 0.5 : Math.min(1, Math.max(0, uv[k * 2 + 1]));
          out[k * 2] = a.x + u * a.w; out[k * 2 + 1] = a.y + v * a.h;
        }
        p.atr.TEXCOORD_0 = { dados: out, n: 2, tipo: 5126, normalizado: false, quantos: n };
        p.material = novoMaterial.get(p.material);
      }
      // as partes de cada malha com o mesmo material viram uma
      for (let mi = 0; mi < partesDe.length; mi++) {
        const porMat = new Map(), outras = [];
        for (const p of partesDe[mi]) { if (p.cru) { outras.push(p); continue; } const k = p.material === undefined ? "x" : p.material; (porMat.get(k) || porMat.set(k, []).get(k)).push(p); }
        partesDe[mi] = [...[...porMat.values()].map(juntarPartes), ...outras];
      }
    }

    // 3. reduzir os triângulos até o alvo
    const total = partesDe.reduce((s, l) => s + l.reduce((x, p) => x + (p.cru ? 0 : p.idx.length / 3), 0), 0);
    if (triangulos > 0 && total > triangulos) {
      const fator = triangulos / total;
      let feitas = 0;
      const todas = partesDe.flat().filter((p) => !p.cru);
      for (const p of todas) {
        progresso(t("Reduzindo os triângulos ({a} de {b})...", { a: ++feitas, b: todas.length }));
        await new Promise((ok) => setTimeout(ok, 0)); // (a página respira entre as partes)
        const alvo = Math.max(4, Math.floor((p.idx.length / 3) * fator));
        p.idx = reduzir(p, alvo);
        Object.assign(p, compactar(p));
      }
      const depois = partesDe.reduce((s, l) => s + l.reduce((x, p) => x + (p.cru ? 0 : p.idx.length / 3), 0), 0);
      if (depois > triangulos * 1.05) avisos.push(t("Não deu para chegar a {alvo} triângulos sem estragar a forma: ficou em {n} (as bordas e as partes pequenas seguram a forma).", { alvo: triangulos.toLocaleString(), n: depois.toLocaleString() }));
    }

    // 4. o balanço
    if (semBalanco) {
      if (ex.VRM && ex.VRM.secondaryAnimation) ex.VRM.secondaryAnimation = { boneGroups: [], colliderGroups: [] };
      if (ex.VRMC_springBone) { delete ex.VRMC_springBone; json.extensionsUsed = (json.extensionsUsed || []).filter((x) => x !== "VRMC_springBone"); }
      for (const n of json.nodes || []) if (n.extensions && n.extensions.VRMC_node_constraint === undefined && n.extensions.VRMC_springBone_extended_collider) delete n.extensions.VRMC_springBone_extended_collider;
    }

    // 5. os materiais que sobraram (só os usados, renumerados) e as referências do VRM a eles
    const usadosAgora = new Set();
    for (const partes of partesDe) for (const p of partes) { const mm = p.cru ? p.cru.material : p.material; if (mm !== undefined) usadosAgora.add(mm); }
    const ordemMat = [...usadosAgora].sort((a, b) => a - b), novoIndiceMat = new Map(ordemMat.map((m, k) => [m, k]));
    const materiaisFinais = ordemMat.map((m) => json.materials[m]);
    if (vrm0) {
      const mps = ex.VRM.materialProperties || [];
      ex.VRM.materialProperties = ordemMat.map((m) => mps[m] || mps.find((x) => x && x.name === json.materials[m].name) || { name: json.materials[m].name, shader: "VRM_USE_GLTFSHADER", floatProperties: {}, vectorProperties: {}, textureProperties: {}, keywordMap: {}, tagMap: {} })
        .map((mp, k) => ({ ...mp, name: materiaisFinais[k].name }));
      const nomesFinais = new Set(materiaisFinais.map((x) => x.name));
      for (const g of (ex.VRM.blendShapeMaster || {}).blendShapeGroups || []) if (g.materialValues) g.materialValues = g.materialValues.filter((v) => nomesFinais.has(v.materialName));
    } else if (ex.VRMC_vrm && ex.VRMC_vrm.expressions) {
      const todas = [...Object.values(ex.VRMC_vrm.expressions.preset || {}), ...Object.values(ex.VRMC_vrm.expressions.custom || {})];
      for (const e of todas) for (const k of ["materialColorBinds", "textureTransformBinds"]) if (e[k]) e[k] = e[k].filter((b) => novoIndiceMat.has(b.material)).map((b) => ({ ...b, material: novoIndiceMat.get(b.material) }));
    }
    json.materials = materiaisFinais;

    // 6. as texturas e as imagens: só as usadas, diminuídas
    progresso(t("Diminuindo as texturas..."));
    const texturasAntigas = fonte.json.textures || [];
    const refTextura = async (i, max = textura) => {
      if (i < 0) return -1 - i; // (já é nova: o atlas)
      if (mapaTextura.has(i + ":" + max)) return mapaTextura.get(i + ":" + max);
      const tx = texturasAntigas[i];
      let src = tx ? tx.source : undefined;
      if (src === undefined && tx && tx.extensions) for (const e of Object.values(tx.extensions)) if (e && e.source !== undefined) src = e.source;
      const im = src === undefined ? -1 : await refImagem(src, max);
      const novo = texturaNova(im, tx ? tx.sampler : undefined);
      mapaTextura.set(i + ":" + max, novo);
      return novo;
    };
    const refImagem = async (i, max = textura) => {
      const chave = i + ":" + max;
      if (mapaImagem.has(chave)) return mapaImagem.get(chave);
      const b = bytesDaImagem(fonte.json, bin, i), info = fonte.json.images[i];
      let novo;
      const [w, h] = b ? tamanhoDaImagem(b) : [0, 0];
      if (b && (w > max || h > max) && /png|jpe?g|webp/i.test(info.mimeType || "image/png")) {
        const im = await abrirAntiga(i);
        if (im) {
          const e = max / Math.max(w, h), c = tela(Math.round(w * e), Math.round(h * e));
          c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
          const g = await gravarTela(c, /png|webp/i.test(info.mimeType || "") && temTransparencia(c));
          novo = imagemNova(g.bytes, g.mime, info.name);
        }
      }
      if (novo === undefined) novo = b ? imagemNova(b, info.mimeType, info.name) : (imagens.push({ uri: info.uri, nome: info.name }), imagens.length - 1);
      mapaImagem.set(chave, novo);
      return novo;
    };
    // nos materiais (os mapas que o Quest não precisa saem)
    for (const m of json.materials) {
      delete m.occlusionTexture;
      if (m.pbrMetallicRoughness) delete m.pbrMetallicRoughness.metallicRoughnessTexture;
      if (m.emissiveTexture && !(m.emissiveFactor || []).some((x) => x > 0)) delete m.emissiveTexture;
      const mt = mtoon(m);
      if (mt) for (const k of ["matcapTexture", "rimMultiplyTexture", "shadingShiftTexture"]) delete mt[k];
      for (const ti of texturasDoMaterial(m)) ti.index = await refTextura(ti.index);
    }
    if (vrm0) {
      for (const mp of ex.VRM.materialProperties) {
        const tp = mp.textureProperties || {};
        for (const k of ["_SphereAdd", "_RimTexture", "_BumpMap"]) delete tp[k];
        if (mp.keywordMap) delete mp.keywordMap._NORMALMAP;
        for (const k of Object.keys(tp)) tp[k] = await refTextura(tp[k]);
      }
      if (ex.VRM.meta && typeof ex.VRM.meta.texture === "number" && ex.VRM.meta.texture >= 0) ex.VRM.meta.texture = await refTextura(ex.VRM.meta.texture, 256);
    }
    if (ex.VRMC_vrm && ex.VRMC_vrm.meta && typeof ex.VRMC_vrm.meta.thumbnailImage === "number") ex.VRMC_vrm.meta.thumbnailImage = await refImagem(ex.VRMC_vrm.meta.thumbnailImage, 256);

    // 7. o arquivo novo: o bloco binário refeito só com o que é usado
    progresso(t("Gravando o .vrm..."));
    const pedacos = [], vistas = [], acessores = [];
    let tamanho = 0;
    const vista = (bytes, alvo) => {
      const sobra = (4 - (tamanho % 4)) % 4;
      if (sobra) { pedacos.push(new Uint8Array(sobra)); tamanho += sobra; }
      pedacos.push(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
      vistas.push({ buffer: 0, byteOffset: tamanho, byteLength: bytes.byteLength, ...(alvo ? { target: alvo } : {}) });
      tamanho += bytes.byteLength;
      return vistas.length - 1;
    };
    const TIPO_NOME = { 1: "SCALAR", 2: "VEC2", 3: "VEC3", 4: "VEC4", 16: "MAT4" };
    const acessor = (a, alvo, { minmax = false, tipoNome } = {}) => {
      const d = a.dados, o = { bufferView: vista(d, alvo), componentType: a.tipo, count: a.quantos, type: tipoNome || TIPO_NOME[a.n] };
      if (a.normalizado) o.normalized = true;
      if (minmax) {
        const mn = new Array(a.n).fill(Infinity), mx = new Array(a.n).fill(-Infinity);
        for (let k = 0; k < a.quantos; k++) for (let c = 0; c < a.n; c++) { const v = d[k * a.n + c]; if (v < mn[c]) mn[c] = v; if (v > mx[c]) mx[c] = v; }
        o.min = a.quantos ? mn : new Array(a.n).fill(0); o.max = a.quantos ? mx : new Array(a.n).fill(0);
      }
      acessores.push(o);
      return acessores.length - 1;
    };
    const copiarAcessor = (i) => {
      const a = lerAcessor(fonte.json, bin, i), velho = fonte.json.accessors[i];
      const novo = acessor(a, undefined, { tipoNome: velho.type });
      if (velho.min) acessores[novo].min = velho.min;
      if (velho.max) acessores[novo].max = velho.max;
      return novo;
    };
    const copiados = new Map();
    const copia = (i) => { if (!copiados.has(i)) copiados.set(i, copiarAcessor(i)); return copiados.get(i); };
    // as malhas
    json.meshes = (json.meshes || []).map((malha, mi) => {
      const primitives = partesDe[mi].map((p) => {
        if (p.cru) {
          const c = JSON.parse(JSON.stringify(p.cru));
          for (const k of Object.keys(c.attributes)) c.attributes[k] = copia(c.attributes[k]);
          if (c.indices !== undefined) c.indices = copia(c.indices);
          if (c.targets) c.targets = c.targets.map((tg) => Object.fromEntries(Object.entries(tg).map(([k, v]) => [k, copia(v)])));
          if (c.material !== undefined) c.material = novoIndiceMat.get(c.material);
          return c;
        }
        const n = p.atr.POSITION.quantos, attributes = {};
        for (const [nome, a] of Object.entries(p.atr)) {
          const pronto = a.tipo === 5126 || /^JOINTS_/.test(nome) || (a.normalizado && /^(COLOR_|WEIGHTS_|TEXCOORD_)/.test(nome)) ? a : { ...a, dados: emFloat(a), tipo: 5126, normalizado: false };
          attributes[nome] = acessor(pronto, 34962, { minmax: nome === "POSITION" });
        }
        const idx = n < 65536 ? Uint16Array.from(p.idx) : p.idx;
        const pr = { attributes, indices: acessor({ dados: idx, n: 1, tipo: idx instanceof Uint16Array ? 5123 : 5125, normalizado: false, quantos: idx.length }, 34963), mode: 4 };
        if (p.material !== undefined) pr.material = novoIndiceMat.get(p.material);
        if (p.alvos.length) pr.targets = p.alvos.map((tg) => (tg ? Object.fromEntries(Object.entries(tg).map(([k, a]) => [k, acessor({ ...a, dados: emFloat(a), tipo: 5126, normalizado: false }, undefined, { minmax: k === "POSITION" })]))
          : { POSITION: (acessores.push({ componentType: 5126, count: n, type: "VEC3", min: [0, 0, 0], max: [0, 0, 0] }), acessores.length - 1) })); // (sem bufferView: tudo zero)
        if (p.extras) pr.extras = p.extras;
        return pr;
      });
      return { ...malha, primitives };
    });
    // as peles, as animações e o que mais usar acessores
    for (const s of json.skins || []) {
      if (s._ibm) { s.inverseBindMatrices = acessor({ dados: s._ibm, n: 16, tipo: 5126, normalizado: false, quantos: s._ibm.length / 16 }, undefined, { tipoNome: "MAT4" }); delete s._ibm; }
      else if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = copia(s.inverseBindMatrices);
    }
    for (const an of json.animations || []) for (const sm of an.samplers || []) { sm.input = copia(sm.input); sm.output = copia(sm.output); }
    // as imagens e as texturas novas
    json.images = imagens.map((im) => (im.uri ? { uri: im.uri, ...(im.nome ? { name: im.nome } : {}) } : { bufferView: vista(im.bytes), mimeType: im.mime, ...(im.nome ? { name: im.nome } : {}) }));
    json.textures = texturasNovas.map((x) => ({ source: x.source, ...(x.sampler !== undefined ? { sampler: x.sampler } : {}) }));
    if (!json.images.length) delete json.images;
    if (!json.textures.length) delete json.textures;
    json.accessors = acessores;
    json.bufferViews = vistas;
    const binNovo = new Uint8Array(tamanho);
    let o = 0;
    for (const p of pedacos) { binNovo.set(p, o); o += p.byteLength; }
    json.buffers = [{ byteLength: tamanho }];
    json.asset = { ...(json.asset || {}), generator: "WEBC (otimizado para Meta Quest)" };
    // (o que usava as extensões de imagem que não vieram junto)
    json.extensionsUsed = (json.extensionsUsed || []).filter((e) => !/^(EXT_texture_webp|KHR_texture_basisu|KHR_materials_variants)$/.test(e) || JSON.stringify(json).includes(`"${e}"`));
    for (const ab of abertas.values()) if (ab && ab.close) ab.close();
    const vrm = fecharGLB(json, binNovo);
    const depois = medirJSON(json, binNovo);
    return { vrm, antes: { ...antes, classificacao: classificar(antes) }, depois: { ...depois, classificacao: classificar(depois) }, avisos };
  }

  C.quest = { medir, otimizar, classificar, NIVEIS, nomeDoNivel, LIMITES, reduzir, _abrirGLB: abrirGLB };
})();
