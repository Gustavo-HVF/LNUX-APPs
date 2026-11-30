/*
 * WEBC — o conversor de ROUPAS: veste uma roupa ou um acessório (.fbx, .glb, ZIP ou .unitypackage, como os do VRChat
 * e do Booth) numa personagem .vrm e devolve o .vrm vestido.
 *
 *   - Roupa com os ossos do corpo (Hips, Spine, UpperArm.L...): cada osso da roupa é trocado pelo osso igual do avatar
 *     (pelo nome igual, ou pelo papel: quadril, peito, braço esquerdo...), e cada ponto da roupa vai junto com o osso
 *     dele (a roupa se ajusta ao corpo, como o "Merge Armature" do Unity).
 *   - Acessório só com ossos próprios (um rabo, orelhas, asas): ele é preso num osso do avatar (o rabo no quadril, as
 *     orelhas na cabeça...) e ajustado ao tamanho dele; dá para mudar o osso, o tamanho, a altura e a frente.
 *   - Os ossos que a roupa traz e o avatar não tem (o rabo, a saia, as fitas) ganham BALANÇO (spring bone do VRM).
 *   - A textura: a do arquivo ou uma das imagens que vieram junto (as cores: "Black and White", "Colorful"...).
 * O .vrm do avatar não é refeito: as partes da roupa (malha, materiais, texturas, ossos novos) são acrescentadas ao
 * arquivo, e todo o resto (o esqueleto de pessoa, as expressões, os materiais, o balanço que já tinha) fica igual.
 *
 * C.roupa = {ler(arquivos), lerAvatar(blob), ajustePadrao(roupa, avatar), vestir(roupa, avatar, ajuste, opcoes)}
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const ext = (n) => (String(n).toLowerCase().match(/\.([a-z0-9]+)$/) || [, ""])[1];
  const base = (n) => String(n).split("/").pop();
  const semExt = (n) => base(n).replace(/\.[^.]+$/, "");
  const IMAGEM = /\.(png|jpe?g|webp|tga|psd)$/i;

  // ── os ossos de pessoa, pelo nome ─────────────────────────────────────

  const PAPEIS = [
    ["hips", /^(hips?|pelvis|quadril)$/], ["spine", /^(spine|spine0|abdomen)$/], ["chest", /^(chest|spine1|torso)$/], ["upperChest", /^(upperchest|spine2)$/],
    ["neck", /^(neck|pescoco)$/], ["head", /^(head|cabeca)$/],
    ["Shoulder", /^(shoulder|clavicle|collar)$/], ["UpperArm", /^(upperarm|arm|uparm)$/], ["LowerArm", /^(lowerarm|forearm|elbow)$/], ["Hand", /^(hand|wrist|mao)$/],
    ["UpperLeg", /^(upperleg|thigh|upleg)$/], ["LowerLeg", /^(lowerleg|knee|calf|shin|leg)$/], ["Foot", /^(foot|ankle|pe)$/], ["Toes", /^(toes?|toebase)$/],
  ];
  /** O papel de pessoa de um osso pelo nome ("J_Bip_L_UpperArm", "mixamorig:LeftArm", "Thigh.R" → leftUpperArm...) ou null. */
  function papelDoNome(nome) {
    let n = String(nome || "").replace(/^.*:/, "");
    let lado = "";
    const bip = /^j_bip_([clr])_/i.exec(n); // (VRoid: J_Bip_L_UpperArm, o lado vem no começo)
    if (bip) { lado = { l: "left", r: "right", c: "" }[bip[1].toLowerCase()]; n = n.slice(bip[0].length); }
    n = n.replace(/^(bip0?1[ _]|def[-_]|b[-_])/i, "");
    if (lado) { /* já sabe o lado */ } else if (/left/i.test(n) || /(^|[._\s-])l([._\s-]|$)/i.test(n)) lado = "left";
    else if (/right/i.test(n) || /(^|[._\s-])r([._\s-]|$)/i.test(n)) lado = "right";
    n = n.replace(/left|right/ig, "").replace(/(^|[._\s-])[lr]([._\s-]|$)/ig, "$1$2").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (/end$/.test(n)) return null;
    for (const [papel, re] of PAPEIS) {
      if (!re.test(n)) continue;
      if (papel[0] === papel[0].toUpperCase()) return lado ? lado + papel : null; // (os de lado precisam do lado)
      return lado ? null : papel;
    }
    return null;
  }
  C.papelDoOsso = papelDoNome;
  /** Onde prender um acessório, pelo nome dos ossos dele. */
  function ossoPeloNome(nomes) {
    const t = nomes.join(" ").toLowerCase();
    if (/tail|cauda|rabo|skirt|saia/.test(t)) return "hips";
    if (/ear|orelha|hair|cabelo|hat|chapeu|horn|chifre|halo|glass|oculos|bow|laco|ahoge/.test(t)) return "head";
    if (/wing|asa|cape|capa|backpack|mochila/.test(t)) return "upperChest";
    return "hips";
  }

  // ── ler a roupa ───────────────────────────────────────────────────────

  /**
   * Lê a roupa: arquivos = Map(caminho → Blob) (um .fbx, um .glb, ou o que veio num ZIP ou .unitypackage).
   * → {nome, objeto (THREE), malhas, ossos, imagens: [{nome, blob}], texturaDoArquivo}
   */
  async function ler(arquivos) {
    await C.prepararVRM();
    const T = window.THREE, V = window.CompanhiaVRM;
    const nomes = [...arquivos.keys()].filter((n) => !/(^|\/)(__MACOSX|\.)/.test(n));
    const modelos = nomes.filter((n) => /\.(fbx|glb|gltf|vrm)$/i.test(n)).sort((a, b) => arquivos.get(b).size - arquivos.get(a).size);
    if (!modelos.length) throw new Error(C.t("Não achei o modelo da roupa (.fbx ou .glb) nesse arquivo."));
    const principal = modelos[0];
    const imagens = nomes.filter((n) => IMAGEM.test(n)).sort().map((n) => ({ nome: n, blob: arquivos.get(n) }));
    // as texturas que o modelo pede: pelo nome do arquivo, entre as que vieram junto (as outras ficam em branco, sem erro)
    const urls = new Map(), vazia = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
    for (const im of imagens) if (/\.(png|jpe?g|webp)$/i.test(im.nome)) urls.set(base(im.nome).toLowerCase(), URL.createObjectURL(im.blob));
    let pediu = null;
    const gerente = new T.LoadingManager();
    gerente.setURLModifier((u) => { const b = base(decodeURIComponent(u)).toLowerCase(); if (!pediu && !/^data:/.test(u)) pediu = base(decodeURIComponent(u)); return urls.get(b) || (/^(data|blob):/.test(u) ? u : vazia); });
    let objeto;
    try {
      if (ext(principal) === "fbx") objeto = new V.FBXLoader(gerente).parse(await arquivos.get(principal).arrayBuffer(), "");
      else { const g = await new V.GLTFLoader(gerente).parseAsync(await arquivos.get(principal).arrayBuffer(), ""); objeto = g.scene; }
      await new Promise((ok) => { let feito = false; gerente.onLoad = () => { if (!feito) { feito = true; ok(); } }; setTimeout(() => { if (!feito) { feito = true; ok(); } }, 1500); });
    } finally { setTimeout(() => urls.forEach((u) => URL.revokeObjectURL(u)), 4000); }
    objeto.updateMatrixWorld(true);
    const malhas = [];
    objeto.traverse((o) => { if (o.isMesh) malhas.push(o); });
    if (!malhas.length) throw new Error(C.t("Esse modelo não tem nenhuma malha."));
    const ossos = [];
    for (const m of malhas) if (m.isSkinnedMesh) for (const b of m.skeleton.bones) if (!ossos.includes(b)) ossos.push(b);
    const texturaDoArquivo = pediu && urls.has(pediu.toLowerCase()) ? pediu : null;
    return { nome: semExt(principal), objeto, malhas, ossos, imagens, texturaDoArquivo };
  }

  // ── ler o avatar (.vrm) ─────────────────────────────────────────────────

  function abrirGLB(buffer) {
    const v = new DataView(buffer), tj = v.getUint32(12, true), ib = 20 + tj;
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

  /** O avatar: o glTF por dentro, onde cada nó está (no arquivo) e os ossos de pessoa. */
  async function lerAvatar(blob) {
    await C.prepararVRM();
    const T = window.THREE, V = window.CompanhiaVRM;
    const buffer = await blob.arrayBuffer();
    const { json, bin } = abrirGLB(buffer);
    const g = await new V.GLTFLoader().parseAsync(buffer.slice(0), "");
    g.scene.updateMatrixWorld(true);
    const mundo = new Map(); // índice do nó → Matrix4 (no espaço do arquivo)
    g.scene.traverse((o) => { const a = g.parser.associations.get(o); if (a && a.nodes !== undefined && !mundo.has(a.nodes)) mundo.set(a.nodes, o.matrixWorld.clone()); });
    const vrm0 = !!(json.extensions && json.extensions.VRM), humanos = {};
    if (vrm0) for (const h of (json.extensions.VRM.humanoid || {}).humanBones || []) humanos[h.bone] = h.node;
    else for (const [k, h] of Object.entries(((json.extensions && json.extensions.VRMC_vrm) || {}).humanoid ? json.extensions.VRMC_vrm.humanoid.humanBones : {})) humanos[k] = h.node;
    if (humanos.hips === undefined) throw new Error(C.t("Esse .vrm não tem o esqueleto de pessoa (o quadril)."));
    const pos = (i) => new T.Vector3().setFromMatrixPosition(mundo.get(i) || new T.Matrix4());
    const chao = Math.min(...["leftFoot", "rightFoot"].filter((b) => humanos[b] !== undefined).map((b) => pos(humanos[b]).y), pos(humanos.hips).y) - 0.08;
    const pelosNomes = new Map((json.nodes || []).map((n, i) => [n.name, i]));
    g.scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) m.dispose(); } });
    return { json, bin, mundo, vrm0, humanos, chao, pelosNomes, pos };
  }

  // ── o encaixe ──────────────────────────────────────────────────────────

  /** O que liga cada osso da roupa no avatar: o mesmo nome, ou o mesmo papel de pessoa. → Map(osso → índice do nó) */
  function ligarOssos(roupa, avatar) {
    const mapa = new Map();
    for (const b of roupa.ossos) {
      if (avatar.pelosNomes.has(b.name)) { mapa.set(b, avatar.pelosNomes.get(b.name)); continue; }
      const papel = papelDoNome(b.name);
      if (papel && avatar.humanos[papel] !== undefined) mapa.set(b, avatar.humanos[papel]);
    }
    return mapa;
  }
  /** O ajuste inicial: o osso onde prender, o tamanho e a escala do arquivo (centímetros ou metros). */
  function ajustePadrao(roupa, avatar) {
    const T = window.THREE;
    const ligados = ligarOssos(roupa, avatar);
    const caixa = new T.Box3().setFromObject(roupa.objeto), alto = caixa.max.y - caixa.min.y;
    const unidade = alto > 30 ? 0.01 : 1; // (os .fbx do Unity e do Blender costumam vir em centímetros)
    const raizes = roupa.ossos.filter((b) => !b.parent || !b.parent.isBone || !roupa.ossos.includes(b.parent));
    return { prender: ossoPeloNome(raizes.map((b) => b.name)), tamanho: 1, altura: 0, frente: 0, unidade, ligados: ligados.size,
      modo: ligados.size >= 2 ? "corpo" : "acessorio" };
  }

  /**
   * Monta a roupa no lugar do avatar: os pontos (no espaço do arquivo do avatar), os ossos novos e o esqueleto.
   * → {cena (THREE.Scene só com a roupa), alvos (Map índice do nó do avatar → placeholder), novos: [ossos novos], cadeias}
   */
  function montar(roupa, avatar, ajuste) {
    const T = window.THREE;
    const ligados = ajuste.modo === "corpo" ? ligarOssos(roupa, avatar) : new Map();
    const R = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), avatar.vrm0 ? Math.PI : 0); // (o VRM 0.x olha para −Z)
    const frente = new T.Vector3(0, 0, 1).applyQuaternion(R);
    const mundoDe = (b) => b.getWorldPosition(new T.Vector3());
    // a escala: no modo corpo, pela distância quadril → cabeça; no acessório, pela altura do osso onde ele prende
    const naRoupa = new Map(), noAvatar = new Map();
    for (const [b, i] of ligados) { const p = papelDoNome(b.name) || Object.keys(avatar.humanos).find((k) => avatar.humanos[k] === i); if (p) { naRoupa.set(p, mundoDe(b)); noAvatar.set(p, avatar.pos(i)); } }
    let s;
    const raizes = roupa.ossos.filter((b) => !roupa.ossos.includes(b.parent));
    const prender = avatar.humanos[ajuste.prender] !== undefined ? ajuste.prender : avatar.humanos.chest !== undefined && ajuste.prender === "upperChest" ? "chest" : "hips";
    const ancoraAvatar = avatar.pos(avatar.humanos[prender]);
    let ancoraRoupa;
    if (naRoupa.has("hips") && naRoupa.has("head")) s = noAvatar.get("hips").distanceTo(noAvatar.get("head")) / Math.max(1e-6, naRoupa.get("hips").distanceTo(naRoupa.get("head")));
    else if (naRoupa.has("hips")) s = (noAvatar.get("hips").y - avatar.chao) / Math.max(1e-6, naRoupa.get("hips").y * ajuste.unidade) * ajuste.unidade;
    else {
      // acessório: o osso de cima dele fica na altura do osso do avatar (o rabo no quadril), com o que ele tinha para a
      // frente e para os lados (o rabo atrás do corpo)
      const alturas = raizes.length ? raizes.map((b) => mundoDe(b).y) : [new T.Box3().setFromObject(roupa.objeto).getCenter(new T.Vector3()).y];
      const y = alturas.reduce((a, b) => a + b, 0) / alturas.length;
      ancoraRoupa = new T.Vector3(0, y, 0);
      s = ((ancoraAvatar.y - avatar.chao) / Math.max(1e-6, y * ajuste.unidade)) * ajuste.unidade;
    }
    if (!Number.isFinite(s) || s <= 0) s = ajuste.unidade;
    s *= ajuste.tamanho || 1;
    const deslocar = new T.Vector3(0, ajuste.altura || 0, 0).addScaledVector(frente, ajuste.frente || 0);
    // a transformação de um ponto da roupa, presa a um osso: (ponto − onde o osso estava) × s, girado, + onde o osso fica
    const novoLugar = new Map(); // osso da roupa → onde fica no avatar
    const lugarDe = (b) => {
      if (novoLugar.has(b)) return novoLugar.get(b);
      let p;
      if (ligados.has(b)) p = avatar.pos(ligados.get(b));
      else if (b.parent && roupa.ossos.includes(b.parent)) p = lugarDe(b.parent).clone().add(mundoDe(b).sub(mundoDe(b.parent)).multiplyScalar(s).applyQuaternion(R));
      else if (ancoraRoupa) p = ancoraAvatar.clone().add(mundoDe(b).sub(ancoraRoupa).multiplyScalar(s).applyQuaternion(R)).add(deslocar);
      else p = ancoraAvatar.clone().add(deslocar); // (modo corpo, um osso solto: no osso de prender)
      novoLugar.set(b, p);
      return p;
    };
    const transformar = (v, b) => {
      if (!b) return ancoraRoupa ? ancoraAvatar.clone().add(v.clone().sub(ancoraRoupa).multiplyScalar(s).applyQuaternion(R)).add(deslocar) : v.clone().multiplyScalar(s).applyQuaternion(R);
      return lugarDe(b).clone().add(v.clone().sub(mundoDe(b)).multiplyScalar(s).applyQuaternion(R));
    };
    // ── a cena para exportar: os placeholders dos ossos do avatar, os ossos novos e as malhas
    const cena = new T.Scene(), raiz = new T.Group();
    raiz.name = "__webc_raiz__";
    cena.add(raiz);
    const alvos = new Map(), noDoOsso = new Map(); // índice do avatar → placeholder; osso da roupa → Bone novo (ou placeholder)
    const alvo = (i) => {
      if (alvos.has(i)) return alvos.get(i);
      const o = new T.Bone();
      o.name = "__webc_alvo__" + i;
      avatar.mundo.get(i).decompose(o.position, o.quaternion, o.scale);
      raiz.add(o);
      o.updateMatrixWorld(true);
      alvos.set(i, o);
      return o;
    };
    const rotMundo = (b) => b.getWorldQuaternion(new T.Quaternion());
    const criarOsso = (b) => {
      if (noDoOsso.has(b)) return noDoOsso.get(b);
      if (ligados.has(b)) { const o = alvo(ligados.get(b)); noDoOsso.set(b, o); return o; }
      const pai = b.parent && roupa.ossos.includes(b.parent) ? criarOsso(b.parent) : alvo(avatar.humanos[prender]);
      const o = new T.Bone();
      o.name = b.name;
      o.userData.webcOsso = noDoOsso.size + 1; // (para achar o nó depois de exportar, mesmo com nomes repetidos)
      // o lugar e o giro no mundo (o giro da roupa, girado junto), em relação ao pai
      const m = new T.Matrix4().compose(lugarDe(b), R.clone().multiply(rotMundo(b)), new T.Vector3(1, 1, 1));
      pai.updateMatrixWorld(true);
      m.premultiply(pai.matrixWorld.clone().invert()).decompose(o.position, o.quaternion, o.scale);
      pai.add(o);
      o.updateMatrixWorld(true);
      noDoOsso.set(b, o);
      return o;
    };
    for (const b of roupa.ossos) criarOsso(b);
    const malhasNovas = [];
    const v = new T.Vector3(), n = new T.Vector3();
    for (const m of roupa.malhas) {
      const g = m.geometry, pos = g.attributes.position, nor = g.attributes.normal, cont = pos.count;
      const novaPos = new Float32Array(cont * 3), novaNor = nor ? new Float32Array(cont * 3) : null;
      const pele = m.isSkinnedMesh && g.attributes.skinIndex ? { idx: g.attributes.skinIndex, peso: g.attributes.skinWeight } : null;
      const normal = new T.Matrix3().getNormalMatrix(m.matrixWorld);
      for (let k = 0; k < cont; k++) {
        v.fromBufferAttribute(pos, k);
        if (pele) m.applyBoneTransform(k, v);
        v.applyMatrix4(m.matrixWorld); // o ponto no mundo, na pose de descanso
        let r;
        if (pele) {
          r = new T.Vector3();
          let total = 0;
          for (let c = 0; c < 4; c++) {
            const w = pele.peso.getComponent(k, c);
            if (w <= 0) continue;
            r.addScaledVector(transformar(v, m.skeleton.bones[pele.idx.getComponent(k, c)]), w);
            total += w;
          }
          r = total > 0 ? r.multiplyScalar(1 / total) : transformar(v, null);
        } else r = transformar(v, null);
        novaPos[k * 3] = r.x; novaPos[k * 3 + 1] = r.y; novaPos[k * 3 + 2] = r.z;
        if (nor) { n.fromBufferAttribute(nor, k).applyMatrix3(normal).applyQuaternion(R).normalize(); novaNor[k * 3] = n.x; novaNor[k * 3 + 1] = n.y; novaNor[k * 3 + 2] = n.z; }
      }
      const ng = new T.BufferGeometry();
      ng.setAttribute("position", new T.BufferAttribute(novaPos, 3));
      if (novaNor) ng.setAttribute("normal", new T.BufferAttribute(novaNor, 3));
      if (g.attributes.uv) ng.setAttribute("uv", g.attributes.uv.clone());
      if (g.index) ng.setIndex(g.index.clone());
      for (const gr of g.groups) ng.addGroup(gr.start, gr.count, gr.materialIndex);
      let nova;
      const mats = [].concat(m.material).map((x) => materialDaRoupa(x));
      if (pele) {
        // a pele: os mesmos pesos, nos ossos novos (ou nos do avatar)
        const ossos = m.skeleton.bones.map((b) => criarOsso(b));
        const lista = [...new Set(ossos)], indice = new Map(lista.map((o, i) => [o, i]));
        const novoIdx = new Uint16Array(cont * 4);
        for (let k = 0; k < cont; k++) for (let c = 0; c < 4; c++) novoIdx[k * 4 + c] = indice.get(ossos[pele.idx.getComponent(k, c)]) || 0;
        ng.setAttribute("skinIndex", new T.Uint16BufferAttribute(novoIdx, 4));
        ng.setAttribute("skinWeight", pele.peso.clone());
        nova = new T.SkinnedMesh(ng, Array.isArray(m.material) ? mats : mats[0]);
        raiz.updateMatrixWorld(true);
        nova.bind(new T.Skeleton(lista), new T.Matrix4());
      } else {
        // sem pele: presa no osso de prender
        nova = new T.SkinnedMesh(ng, Array.isArray(m.material) ? mats : mats[0]);
        const cnt = ng.attributes.position.count;
        ng.setAttribute("skinIndex", new T.Uint16BufferAttribute(new Uint16Array(cnt * 4), 4));
        const pesos = new Float32Array(cnt * 4);
        for (let k = 0; k < cnt; k++) pesos[k * 4] = 1;
        ng.setAttribute("skinWeight", new T.BufferAttribute(pesos, 4));
        raiz.updateMatrixWorld(true);
        nova.bind(new T.Skeleton([alvo(avatar.humanos[prender])]), new T.Matrix4());
      }
      nova.name = m.name || roupa.nome;
      raiz.add(nova);
      malhasNovas.push(nova);
    }
    // as cadeias de ossos novos (para o balanço): de cada osso novo preso num osso do avatar, descendo pelo primeiro filho
    const cadeias = [];
    for (const b of roupa.ossos) {
      const o = noDoOsso.get(b);
      if (!o || String(o.name).startsWith("__webc_alvo__")) continue;
      const pai = o.parent;
      if (!pai || !String(pai.name).startsWith("__webc_alvo__")) continue;
      const lista = [o];
      for (let x = o; x.children.find((c) => c.isBone);) { x = x.children.find((c) => c.isBone); lista.push(x); }
      if (lista.length >= 2) cadeias.push(lista);
    }
    return { cena, raiz, alvos, malhasNovas, cadeias, escala: s, prender };
  }

  /** O material da roupa para exportar: a cor e a textura (a escolhida, ou a do arquivo). */
  function materialDaRoupa(m) {
    const T = window.THREE;
    const novo = new T.MeshStandardMaterial({ name: m.name || "Roupa", color: m.color ? m.color.clone() : new T.Color(0xffffff), roughness: 0.9, metalness: 0,
      transparent: !!m.transparent, alphaTest: m.alphaTest || 0, side: m.side === T.DoubleSide ? T.DoubleSide : T.FrontSide });
    novo.userData.mapaOriginal = m.map || null;
    return novo;
  }

  // ── juntar no .vrm ─────────────────────────────────────────────────────

  /**
   * Veste: monta a roupa, exporta só ela e acrescenta no .vrm do avatar (sem refazer o resto).
   * opcoes: {textura: Blob | null (a do arquivo), maior (px), formato ("auto" | "jpeg" | "png"), balanco (true)}
   * → {vrm: Blob, cadeias, escala, prender}
   */
  async function vestir(roupa, avatar, ajuste, { textura = null, maior = 2048, formato = "auto", balanco = true } = {}) {
    await C.prepararVRM();
    const T = window.THREE, V = window.CompanhiaVRM;
    const m = montar(roupa, avatar, ajuste);
    // a textura escolhida vai nos materiais que tinham textura (os outros ficam só com a cor)
    let tex = null;
    if (textura) {
      const bmp = await createImageBitmap(textura, { imageOrientation: "none" }).catch(() => null);
      if (bmp) {
        const cv = document.createElement("canvas");
        const k = Math.min(1, maior / Math.max(bmp.width, bmp.height));
        cv.width = Math.max(1, Math.round(bmp.width * k)); cv.height = Math.max(1, Math.round(bmp.height * k));
        cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
        tex = new T.CanvasTexture(cv);
        tex.flipY = false; tex.colorSpace = T.SRGBColorSpace;
        if (formato === "jpeg") tex.userData.mimeType = "image/jpeg";
      }
    }
    // (se nenhum material tinha textura, a escolhida vai em todos: é a pessoa que pediu)
    const algumComTextura = m.malhasNovas.some((x) => [].concat(x.material).some((mat) => mat.userData.mapaOriginal));
    for (const malha of m.malhasNovas) for (const mat of [].concat(malha.material)) {
      const orig = mat.userData.mapaOriginal;
      if (tex && (orig || !algumComTextura)) mat.map = tex;
      else if (orig && orig.image && (orig.image.width || 0) > 1) { mat.map = orig; }
      if (mat.map) mat.color.set(0xffffff);
    }
    const saida = await new V.GLTFExporter().parseAsync(m.cena, { binary: true, maxTextureSize: maior, onlyVisible: false });
    const R = abrirGLB(saida);
    const J = JSON.parse(JSON.stringify(avatar.json));
    // o binário: o do avatar e, depois (alinhado em 4), o da roupa
    const pad = (4 - (avatar.bin.length % 4)) % 4, deslocamento = avatar.bin.length + pad;
    const bin = new Uint8Array(deslocamento + R.bin.length);
    bin.set(avatar.bin, 0); bin.set(R.bin, deslocamento);
    const add = (chave, lista) => { J[chave] = J[chave] || []; const b0 = J[chave].length; J[chave].push(...lista); return b0; };
    const r = R.json;
    const bv0 = add("bufferViews", (r.bufferViews || []).map((x) => ({ ...x, buffer: 0, byteOffset: (x.byteOffset || 0) + deslocamento })));
    const ac0 = add("accessors", (r.accessors || []).map((x) => ({ ...x, ...(x.bufferView !== undefined ? { bufferView: x.bufferView + bv0 } : {}) })));
    const im0 = add("images", (r.images || []).map((x) => ({ ...x, ...(x.bufferView !== undefined ? { bufferView: x.bufferView + bv0 } : {}) })));
    const sa0 = add("samplers", r.samplers || []);
    const tx0 = add("textures", (r.textures || []).map((x) => ({ ...x, ...(x.source !== undefined ? { source: x.source + im0 } : {}), ...(x.sampler !== undefined ? { sampler: x.sampler + sa0 } : {}) })));
    const reTex = (t) => (t ? { ...t, index: t.index + tx0 } : t);
    const mats = (r.materials || []).map((x) => {
      const y = { ...x };
      if (y.pbrMetallicRoughness) y.pbrMetallicRoughness = { ...y.pbrMetallicRoughness, baseColorTexture: reTex(y.pbrMetallicRoughness.baseColorTexture), metallicRoughnessTexture: reTex(y.pbrMetallicRoughness.metallicRoughnessTexture) };
      for (const k of ["normalTexture", "occlusionTexture", "emissiveTexture"]) if (y[k]) y[k] = reTex(y[k]);
      for (const k of Object.keys(y.pbrMetallicRoughness || {})) if (y.pbrMetallicRoughness[k] === undefined) delete y.pbrMetallicRoughness[k];
      // no jeito das personagens (MToon), como as convertidas
      if (!avatar.vrm0) {
        const pbr = y.pbrMetallicRoughness || {}, cor = pbr.baseColorFactor || [1, 1, 1, 1];
        y.extensions = { ...(y.extensions || {}), VRMC_materials_mtoon: { specVersion: "1.0", transparentWithZWrite: false, renderQueueOffsetNumber: 0,
          shadeColorFactor: [cor[0] * 0.84, cor[1] * 0.8, cor[2] * 0.86].map((c) => +Math.min(1, c).toFixed(4)),
          ...(pbr.baseColorTexture ? { shadeMultiplyTexture: { index: pbr.baseColorTexture.index } } : {}),
          shadingShiftFactor: -0.05, shadingToonyFactor: 0.9, giEqualizationFactor: 0.9, outlineWidthMode: "none" } };
      }
      return y;
    });
    const ma0 = add("materials", mats);
    const me0 = add("meshes", (r.meshes || []).map((x) => ({ ...x, primitives: x.primitives.map((p) => {
      const q = { ...p, attributes: Object.fromEntries(Object.entries(p.attributes).map(([k, v]) => [k, v + ac0])) };
      if (p.indices !== undefined) q.indices = p.indices + ac0;
      if (p.material !== undefined) q.material = p.material + ma0;
      if (p.targets) q.targets = p.targets.map((t) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, v + ac0])));
      return q;
    }) })));
    // os nós: os placeholders viram os nós do avatar; os outros entram (os de cima, presos no osso do avatar)
    const mapa = new Map(), novos = [];
    (r.nodes || []).forEach((no, i) => {
      if (no.name === "__webc_raiz__") return;
      const alvo = /^__webc_alvo__(\d+)$/.exec(no.name || "");
      if (alvo) { mapa.set(i, +alvo[1]); return; }
      mapa.set(i, (J.nodes = J.nodes || []).length + novos.length);
      novos.push(i);
    });
    const sk0 = (J.skins || []).length;
    J.skins = [...(J.skins || []), ...(r.skins || []).map((x) => ({ ...x, joints: x.joints.map((j) => mapa.get(j)), ...(x.inverseBindMatrices !== undefined ? { inverseBindMatrices: x.inverseBindMatrices + ac0 } : {}),
      ...(x.skeleton !== undefined ? { skeleton: mapa.get(x.skeleton) } : {}) }))];
    for (const i of novos) {
      const no = { ...r.nodes[i] };
      if (no.mesh !== undefined) no.mesh += me0;
      if (no.skin !== undefined) no.skin += sk0;
      if (no.children) no.children = no.children.map((c) => mapa.get(c)).filter((c) => c !== undefined); // (os filhos de um osso novo são ossos novos)
      J.nodes.push(no);
    }
    // os filhos: de um placeholder → o nó do avatar ganha o filho; da raiz → a cena
    const cenaRaiz = J.scenes[J.scene || 0];
    (r.nodes || []).forEach((no, i) => {
      if (!no.children) return;
      const pai = no.name === "__webc_raiz__" ? "cena" : /^__webc_alvo__/.test(no.name || "") ? mapa.get(i) : null;
      if (pai === null) return;
      for (const c of no.children) {
        if (/^__webc_alvo__/.test(r.nodes[c].name || "")) continue;
        const nc = mapa.get(c);
        if (pai === "cena") cenaRaiz.nodes.push(nc);
        else { const p = J.nodes[pai]; p.children = [...(p.children || []), nc]; }
      }
    });
    // o balanço dos ossos novos (o rabo, a saia, as fitas)
    const porId = new Map();
    (r.nodes || []).forEach((no, i) => { if (no.extras && no.extras.webcOsso) porId.set(no.extras.webcOsso, i); });
    const cadeias = m.cadeias.map((lista) => lista.map((o) => mapa.get(porId.get(o.userData.webcOsso))).filter((x) => x !== undefined));
    for (const i of novos) { const no = J.nodes[mapa.get(i)]; if (no.extras) { delete no.extras.webcOsso; if (!Object.keys(no.extras).length) delete no.extras; } }
    if (balanco && cadeias.length) {
      if (avatar.vrm0) {
        const sec = (J.extensions.VRM.secondaryAnimation = J.extensions.VRM.secondaryAnimation || { boneGroups: [], colliderGroups: [] });
        sec.boneGroups = sec.boneGroups || [];
        for (const c of cadeias) sec.boneGroups.push({ comment: roupa.nome, stiffiness: 1.2, gravityPower: 0.15, gravityDir: { x: 0, y: -1, z: 0 }, dragForce: 0.4, center: -1, hitRadius: 0.02, bones: [c[0]], colliderGroups: [] });
      } else {
        const sb = (J.extensions.VRMC_springBone = J.extensions.VRMC_springBone || { specVersion: "1.0", springs: [] });
        sb.springs = sb.springs || [];
        for (const c of cadeias) sb.springs.push({ name: roupa.nome, joints: c.map((node) => ({ node, hitRadius: 0.02, stiffness: 1.2, gravityPower: 0.15, gravityDir: [0, -1, 0], dragForce: 0.4 })) });
        J.extensionsUsed = [...new Set([...(J.extensionsUsed || []), "VRMC_springBone", "VRMC_materials_mtoon"])];
      }
    } else if (!avatar.vrm0) J.extensionsUsed = [...new Set([...(J.extensionsUsed || []), "VRMC_materials_mtoon"])];
    J.buffers = [{ byteLength: bin.length }];
    if (r.extensionsUsed) J.extensionsUsed = [...new Set([...(J.extensionsUsed || []), ...r.extensionsUsed])];
    m.cena.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    return { vrm: fecharGLB(J, bin), cadeias: cadeias.length, escala: m.escala, prender: m.prender };
  }

  C.roupa = { ler, lerAvatar, ajustePadrao, vestir, papelDoNome };
})();
