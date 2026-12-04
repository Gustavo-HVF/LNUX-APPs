/*
 * Companhia — o CÉU (skybox) do Unity no cenário: o material de céu de um .unitypackage (o shader, o .mat e as
 * texturas) vira o céu em volta de quem anda.
 *
 * De onde vem o céu:
 *   - de um pacote só de céu (como os "skybox shader" do BOOTH): o material cujo shader é "Skybox/..." (ou marcado com
 *     PreviewType = Skybox). Entra na lista de céus e passa a ser o céu do cenário;
 *   - de um mundo do Unity convertido: o céu da cena (RenderSettings › m_SkyboxMaterial) vai junto no .glb
 *     (userData.webc.ceu) e aparece quando o mapa abre — numa sala, para todos;
 *   - de uma imagem panorâmica solta (2:1) ou em cruz (4:3).
 * Como ele é desenhado:
 *   - um shader de céu próprio roda de verdade (o código HLSL traduzido por js/shader-unity.js, com os valores do .mat,
 *     as texturas e as palavras-chave ligadas, como _IS_BLOOM_ON): numa esfera que acompanha a câmera, atrás de tudo;
 *   - os céus prontos do Unity: "Skybox/6 Sided" (seis imagens) e "Skybox/Cubemap" (cubo, em cruz, em tira ou
 *     panorâmica) viram o fundo da cena (um cubo); "Skybox/Panoramic" (a foto 360°) também; "Skybox/Procedural" (o céu
 *     padrão do Unity, com o sol) é refeito aqui. Exposição, giro e cor (Tint) do .mat valem.
 *   - se o shader não traduz, fica a textura dele como panorama (ou o degradê de sempre), com o motivo.
 * O céu fica guardado neste navegador (LNUX.guardado); a escolha ("automático", "degradê" ou um da lista) é uma
 * preferência ("companhia.ceu").
 *
 * C.ceus = { lerPacote(arquivos) → {ceus, daCena}, importar(arquivos) → {novos, erros}, pacoteSoDeCeu(arquivos),
 *            lista(), ler(id), guardar(desc), apagar(id), escolha(), escolher(valor, palco), receber(arquivos, palco),
 *            paraOMundo(mundo), mostrar(palco, desc|{ref}), estado(palco) }
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const LISTA = "companhia-ceus", chave = (id) => "companhia-ceu-" + id, PREF = "companhia.ceu";
  const GUID_EMBUTIDO = "0000000000000000f000000000000000";
  // os shaders de céu que vêm com o Unity (Built-in), pelo fileID
  const EMBUTIDOS = { 103: "cubo", 104: "6lados", 106: "procedural", 108: "panorama" };
  const LADOS = ["_LeftTex", "_RightTex", "_UpTex", "_DownTex", "_FrontTex", "_BackTex"]; // +X, -X, +Y, -Y, +Z, -Z (o "Left" do Unity é o +X)
  const IMAGEM = /\.(png|jpe?g|webp|bmp|gif|tga|psd|asset)$/i;

  // ── ler o pacote ────────────────────────────────────────────────────

  /** guid → caminho: os do .unitypackage e os das fichas .meta soltas (um ZIP da pasta Assets). */
  async function guidsDe(arquivos) {
    const guids = new Map(arquivos.guids || []), metas = new Map(arquivos.metas || []);
    for (const [n, b] of arquivos) {
      if (!/\.meta$/i.test(n) || b.size > 200000) continue;
      const texto = await b.text(), g = (/^guid:\s*([0-9a-f]{32})/m.exec(texto) || [])[1];
      if (g) { const alvo = n.replace(/\.meta$/i, ""); guids.set(g, alvo); metas.set(alvo, texto); }
    }
    return { guids, metas };
  }
  /** O que o shader é: {nome, codigo, ceu (é um céu)}. */
  function fichaDoShader(codigo) {
    const nome = (/\bShader\s+"([^"]+)"/.exec(codigo) || [])[1] || "";
    return { nome, codigo, ceu: /^Skybox\//i.test(nome) || /"PreviewType"\s*=\s*"Skybox"/i.test(codigo) };
  }
  /** O tipo de céu de um material, pelas propriedades (quando o shader não veio). */
  function tipoPelasPropriedades(mat) {
    const t = mat.texturas, n = mat.numeros;
    if (t._FrontTex || t._UpTex || t._LeftTex) return "6lados";
    if (n._SunSize !== undefined || n._AtmosphereThickness !== undefined || n._SunDisk !== undefined) return "procedural";
    if (t._MainTex && (n._Mapping !== undefined || n._ImageType !== undefined || n._MirrorOnBack !== undefined)) return "panorama";
    if (t._Tex && n._Rotation !== undefined) return "cubo";
    return null;
  }
  const palavrasDe = (texto) => {
    const p = new Set();
    const linha = /^\s*m_ShaderKeywords:[ \t]*(.*)$/m.exec(texto);
    if (linha) for (const x of linha[1].split(/\s+/)) if (/^[A-Za-z_]\w*$/.test(x)) p.add(x);
    const validas = /^\s*m_ValidKeywords:\s*\r?\n((?:\s*-\s*\S+\s*\r?\n?)+)/m.exec(texto);
    if (validas) for (const m of validas[1].matchAll(/-\s*(\S+)/g)) p.add(m[1]);
    return [...p];
  };

  /** A imagem de uma textura do pacote num canvas (PNG, JPEG, TGA, PSD ou a Texture2D .asset do Unity), ou null. */
  async function telaDe(arquivos, caminho) {
    const blob = arquivos.get(caminho);
    if (!blob) return null;
    try {
      if (/\.asset$/i.test(caminho)) {
        const r = C.unityTextura ? await C.unityTextura.imagem(await blob.text(), (arquivos.previas || new Map()).get(caminho), { maior: 4096 }) : null;
        return r ? r.tela : null;
      }
      const tela = document.createElement("canvas");
      if (/\.(tga|psd)$/i.test(caminho)) {
        const d = new Uint8Array(await blob.arrayBuffer()), dd = /\.psd$/i.test(caminho) ? C.avatar.lerPSD(d) : C.avatar.lerTGA(d);
        tela.width = dd.width; tela.height = dd.height; tela.getContext("2d").putImageData(dd, 0, 0);
      } else {
        const bmp = await createImageBitmap(blob);
        tela.width = bmp.width; tela.height = bmp.height; tela.getContext("2d").drawImage(bmp, 0, 0); bmp.close();
      }
      return tela;
    } catch (e) { return null; }
  }
  /** Canvas → data URL, no máximo "maior" px (as fotos grandes em WebP; as pequenas, como ruído, sem perda). */
  function paraUrl(tela, maior) {
    let t = tela;
    const k = Math.min(1, maior / Math.max(tela.width, tela.height));
    if (k < 1) {
      t = document.createElement("canvas");
      t.width = Math.max(1, Math.round(tela.width * k)); t.height = Math.max(1, Math.round(tela.height * k));
      const g = t.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(tela, 0, 0, t.width, t.height);
    }
    return t.width * t.height > 512 * 512 ? t.toDataURL("image/webp", 0.92) : t.toDataURL("image/png");
  }

  /**
   * Os céus de um pacote. arquivos: Map caminho → Blob (de C.lerUnityPackage, com .guids e .metas; ou um ZIP com as
   * fichas .meta). → {ceus: [desc], daCena: Map(caminho do .unity → desc), avisos}.
   * desc: {nome, tipo (shader | 6lados | cubo | panorama | procedural), shader, codigo, numeros, cores, palavras,
   *        texturas: {propriedade: {url, linear}}, origem}
   */
  async function lerPacote(arquivos) {
    const { guids, metas } = await guidsDe(arquivos), avisos = [];
    const shaders = new Map(); // guid → ficha
    const porNome = new Map(); // nome do shader → ficha (o .mat de outro pacote que aponta para um shader pelo nome não existe, mas o guid pode faltar)
    for (const [g, c] of guids) {
      if (!/\.shader$/i.test(c) || !arquivos.has(c)) continue;
      const f = fichaDoShader(await arquivos.get(c).text());
      shaders.set(g, f); porNome.set(f.nome, f);
    }
    for (const [c, b] of arquivos) if (/\.shader$/i.test(c) && ![...guids.values()].includes(c)) { const f = fichaDoShader(await b.text()); porNome.set(f.nome, f); }
    const lidos = new Map(); // caminho do .mat → desc (ou null)
    const descrever = async (caminho) => {
      if (lidos.has(caminho)) return lidos.get(caminho);
      let desc = null;
      try {
        const texto = await arquivos.get(caminho).text();
        const mat = C.avatar.lerMat(texto);
        const sh = mat.shader || {};
        const ficha = sh.guid ? shaders.get(sh.guid) : null;
        let tipo = null;
        if (ficha && ficha.ceu) tipo = "shader";
        else if (sh.guid === GUID_EMBUTIDO && EMBUTIDOS[sh.id]) tipo = EMBUTIDOS[sh.id];
        else if (!ficha) tipo = tipoPelasPropriedades(mat);
        if (tipo) {
          const usadas = tipo === "6lados" ? LADOS : tipo === "cubo" ? ["_Tex"] : tipo === "panorama" ? ["_MainTex"] : tipo === "procedural" ? [] : Object.keys(mat.texturas);
          const texturas = {};
          for (const prop of usadas) {
            const alvo = guids.get(mat.texturas[prop]);
            if (!alvo) continue;
            if (/\.(hdr|exr)$/i.test(alvo)) { avisos.push(C.t("A textura {nome} é .hdr/.exr (o navegador não abre): o céu fica sem ela.", { nome: alvo.split("/").pop() })); continue; }
            const tela = await telaDe(arquivos, alvo);
            if (!tela) continue;
            const meta = metas.get(alvo) || "";
            texturas[prop] = { url: paraUrl(tela, tipo === "shader" ? 2048 : 4096), linear: /sRGBTexture:\s*0\b/.test(meta), nome: alvo.split("/").pop() };
          }
          desc = { nome: mat.nome || caminho.split("/").pop().replace(/\.mat$/i, ""), tipo, shader: ficha ? ficha.nome : "", codigo: tipo === "shader" ? ficha.codigo : "",
            numeros: mat.numeros, cores: mat.cores, palavras: palavrasDe(texto), texturas, origem: caminho.split("/").pop() };
        }
      } catch (e) { desc = null; }
      lidos.set(caminho, desc);
      return desc;
    };
    const ceus = [], daCena = new Map();
    // o céu de cada cena (RenderSettings)
    for (const [c, b] of arquivos) {
      if (!/\.unity$/i.test(c)) continue;
      const texto = await b.text();
      const rs = /--- !u!104 &\d+[^\n]*\n[\s\S]*?m_SkyboxMaterial:\s*\{([^}]*)\}/.exec(texto);
      if (!rs) continue;
      const g = (/guid:\s*([0-9a-f]{32})/.exec(rs[1]) || [])[1], id = (/fileID:\s*(-?\d+)/.exec(rs[1]) || [])[1];
      let desc = null;
      if (g === GUID_EMBUTIDO && id === "10304") desc = { nome: "Default-Skybox", tipo: "procedural", shader: "Skybox/Procedural", codigo: "", numeros: {}, cores: {}, palavras: [], texturas: {}, origem: "Unity" };
      else if (g && guids.has(g) && /\.mat$/i.test(guids.get(g))) desc = await descrever(guids.get(g));
      if (desc) { daCena.set(c, desc); if (!ceus.includes(desc)) ceus.push(desc); }
    }
    // os materiais de céu soltos
    for (const c of arquivos.keys()) if (/\.mat$/i.test(c)) { const d = await descrever(c); if (d && !ceus.includes(d)) ceus.push(d); }
    return { ceus, daCena, avisos };
  }

  /** É um pacote só de céu (tem material de céu e nenhum modelo, cena, avatar ou animação)? */
  function pacoteSoDeCeu(arquivos) {
    const nomes = [...arquivos.keys()];
    if (!nomes.some((n) => /\.mat$/i.test(n))) return false;
    if (nomes.some((n) => /\.(fbx|obj|glb|gltf|dae|blend|vrm|unity|prefab|anim|controller)$/i.test(n))) return false;
    // um shader de céu, ou um .mat com as texturas de céu do Unity
    return nomes.some((n) => /\.shader$/i.test(n)) ? true : nomes.length < 40;
  }

  // ── a lista (guardada no aparelho) ──────────────────────────────────

  const resumo = (d) => { let h = 0; const s = JSON.stringify([d.tipo, d.shader, d.codigo.length, d.numeros, d.cores, Object.values(d.texturas).map((t) => t.url.length)]); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  async function lista() { return (await LNUX.guardado.ler(LISTA)) || []; }
  async function guardar(desc) {
    const l = await lista(), r = resumo(desc), igual = l.find((x) => x.resumo === r);
    if (igual) return igual;
    const reg = { id: LNUX.id("c"), nome: desc.nome, tipo: desc.tipo, shader: desc.shader || "", resumo: r, criado: Date.now() };
    await LNUX.guardado.gravar(chave(reg.id), desc);
    l.push(reg);
    await LNUX.guardado.gravar(LISTA, l);
    return reg;
  }
  const cacheDesc = new Map();
  async function ler(id) {
    if (!cacheDesc.has(id)) cacheDesc.set(id, (await LNUX.guardado.ler(chave(id))) || null);
    return cacheDesc.get(id);
  }
  async function apagar(id) {
    cacheDesc.delete(id);
    await LNUX.guardado.apagar(chave(id));
    await LNUX.guardado.gravar(LISTA, (await lista()).filter((x) => x.id !== id));
    if (escolha() === id) LNUX.preferencia.gravar(PREF, "");
  }

  /**
   * Arquivos escolhidos (.unitypackage, ZIP, .mat + .shader + texturas, ou uma foto panorâmica) → os céus guardados.
   * → {novos: [reg], erros: [texto]}
   */
  async function importar(entrada) {
    const novos = [], erros = [];
    const juntos = new Map();
    juntos.guids = new Map(); juntos.metas = new Map(); juntos.previas = new Map();
    for (const [nome, blob] of entrada) {
      try {
        if (/\.unitypackage$/i.test(nome)) {
          const p = await C.lerUnityPackage(blob);
          for (const [c, b] of p) juntos.set(c, b);
          for (const k of ["guids", "metas", "previas"]) for (const [a, b] of p[k] || []) juntos[k].set(a, b);
        } else if (/\.(zip|7z|rar)$/i.test(nome)) {
          const z = await C.pacoteDoZip(blob);
          for (const [c, b] of z) {
            if (/\.unitypackage$/i.test(c)) { const p = await C.lerUnityPackage(b); for (const [x, y] of p) juntos.set(x, y); for (const k of ["guids", "metas", "previas"]) for (const [a, bb] of p[k] || []) juntos[k].set(a, bb); }
            else juntos.set(c, b);
          }
        } else juntos.set(nome, blob);
      } catch (e) { erros.push(nome + ": " + ((e && e.message) || e)); }
    }
    const r = await lerPacote(juntos);
    erros.push(...r.avisos);
    for (const d of r.ceus) novos.push(await guardar(d));
    // sem material de céu: uma imagem panorâmica (2:1) ou em cruz (4:3, 3:4) solta vira um céu
    if (!r.ceus.length) {
      for (const [c] of juntos) {
        if (!IMAGEM.test(c) || /\.asset$/i.test(c)) continue;
        const tela = await telaDe(juntos, c);
        if (!tela) continue;
        const prop = Math.abs(tela.width / tela.height - 2) < 0.05 ? "panorama" : layoutDoCubo(tela.width, tela.height) ? "cubo" : null;
        if (!prop) continue;
        const nome = c.split("/").pop().replace(/\.[^.]+$/, "");
        const url = paraUrl(tela, 4096);
        novos.push(await guardar(prop === "panorama" ? { nome, tipo: "panorama", shader: "", codigo: "", numeros: {}, cores: {}, palavras: [], texturas: { _MainTex: { url, linear: false, nome: c } }, origem: c }
          : { nome, tipo: "cubo", shader: "", codigo: "", numeros: {}, cores: {}, palavras: [], texturas: { _Tex: { url, linear: false, nome: c } }, origem: c }));
      }
      if (!novos.length && !erros.length) erros.push(C.t("Não achei um céu nesses arquivos: um material de céu do Unity (shader \"Skybox/...\") ou uma imagem panorâmica (2:1) ou em cruz (4:3)."));
    }
    return { novos, erros };
  }

  // ── a escolha ───────────────────────────────────────────────────────

  /** "" (automático: o do cenário, se tiver), "padrao" (o degradê) ou o id de um céu da lista. */
  const escolha = () => LNUX.preferencia.ler(PREF, "");
  function escolher(valor, palco) {
    LNUX.preferencia.gravar(PREF, valor || "");
    if (palco && palco.mundo) palco.mundo.atualizarCeu();
  }
  /** O céu que vale para o mundo agora: o escolhido da lista, ou o do mapa (no automático). */
  function paraOMundo(mundo) {
    const e = escolha();
    if (e === "padrao") return null;
    if (e) return { ref: e };
    return (mundo.webc && mundo.webc.ceu && mundo.webc.ceu.tipo) ? mundo.webc.ceu : null;
  }
  /** Importa e passa a usar (o primeiro céu novo). Avisa o que aconteceu. → a lista de novos. */
  async function receber(entrada, palco) {
    const r = await importar(entrada);
    if (r.novos.length) {
      escolher(r.novos[0].id, palco);
      const m = palco && palco.mundo, aparece = m && (m.mapa || m.andando);
      LNUX.aviso(C.t("Céu \"{nome}\" guardado e escolhido{onde}.", { nome: r.novos[0].nome, onde: aparece ? "" : C.t(" (aparece no cenário: abra um mapa ou ande)") }) + (r.erros.length ? " " + r.erros.join(" ") : ""), r.erros.length ? "alerta" : "ok", 9000);
    } else LNUX.aviso(r.erros.join(" "), "alerta", 9000);
    return r.novos;
  }

  // ── desenhar ────────────────────────────────────────────────────────

  /** As cruzes e tiras de um cubo do Unity: [coluna, linha] de cada face (+X, -X, +Y, -Y, +Z, -Z) e a grade. */
  function layoutDoCubo(w, h) {
    const r = w / h, perto = (x) => Math.abs(r - x) < 0.03;
    if (perto(4 / 3)) return { grade: [4, 3], faces: [[2, 1], [0, 1], [1, 0], [1, 2], [1, 1], [3, 1]] };
    if (perto(3 / 4)) return { grade: [3, 4], faces: [[2, 1], [0, 1], [1, 0], [1, 2], [1, 1], [1, 3]], viraUltima: true };
    if (perto(6)) return { grade: [6, 1], faces: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0]] };
    if (perto(1 / 6)) return { grade: [1, 6], faces: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5]] };
    return null;
  }
  const carregarImagem = (url) => new Promise((ok, falha) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => falha(new Error("imagem do céu ilegível")); i.src = url; });
  async function texturaDe(t, linear) {
    const T = window.THREE, tex = new T.Texture(await carregarImagem(t.url));
    tex.colorSpace = linear ? T.NoColorSpace : T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }
  async function cuboDe(imagens) {
    const T = window.THREE, tex = new T.CubeTexture(imagens);
    tex.colorSpace = T.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }
  /** Corta a imagem de um cubo (cruz ou tira) nas seis faces. */
  function facesDoCubo(img, layout) {
    const [gc, gl] = layout.grade, lado = Math.floor(img.width / gc);
    return layout.faces.map(([c, l], i) => {
      const t = document.createElement("canvas");
      t.width = t.height = lado;
      const g = t.getContext("2d");
      if (layout.viraUltima && i === 5) { g.translate(lado, lado); g.rotate(Math.PI); }
      g.drawImage(img, c * lado, l * Math.floor(img.height / gl), lado, lado, 0, 0, lado, lado);
      return t;
    });
  }
  const graus = (n) => ((+n || 0) * Math.PI) / 180;
  /** A força e a cor (Tint) dos céus prontos: o Unity multiplica pela cor e por 2 (cinza 0.5 = como veio). */
  const forcaDe = (d) => (d.numeros._Exposure ?? 1) * (d.cores._Tint ? Math.max(0.05, ((d.cores._Tint[0] + d.cores._Tint[1] + d.cores._Tint[2]) / 3) * 2) : 1);

  /** O céu procedural do Unity (Skybox/Procedural): azul em cima, o horizonte claro, o chão e o sol. */
  const PROCEDURAL_VS = "varying vec3 vDir;\nvoid main() { vDir = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }";
  const PROCEDURAL_FS = `uniform vec3 uSol; uniform vec3 uTom; uniform vec3 uChao; uniform float uExposicao; uniform float uTamSol; uniform float uEspessura; uniform float uComSol;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir), s = normalize(uSol);
  float alto = clamp(s.y, -0.2, 1.0), h = d.y;
  vec3 zenite = mix(vec3(0.02, 0.03, 0.08), uTom * vec3(0.25, 0.45, 0.95), smoothstep(-0.15, 0.25, alto));
  vec3 horizonte = mix(vec3(0.05, 0.05, 0.1), mix(vec3(1.0, 0.55, 0.3), uTom * vec3(0.8, 0.88, 1.0), smoothstep(0.0, 0.35, alto)), smoothstep(-0.2, 0.1, alto));
  vec3 cor = mix(horizonte, zenite, pow(clamp(h, 0.0, 1.0), 0.45 / max(0.2, uEspessura)));
  vec3 chao = uChao * (0.25 + 0.75 * smoothstep(-0.2, 0.3, alto));
  cor = h < 0.0 ? mix(horizonte * 0.8, chao, smoothstep(0.0, 0.08, -h)) : cor;
  float c = max(dot(d, s), 0.0);
  cor += uComSol * (smoothstep(1.0 - 0.0015 * (1.0 + uTamSol * 25.0), 1.0, c) * 8.0 + pow(c, 64.0) * 0.4) * mix(vec3(1.0, 0.6, 0.3), vec3(1.0, 0.95, 0.85), smoothstep(0.0, 0.3, alto));
  gl_FragColor = linearToOutputTexel(vec4(cor * uExposicao, 1.0));
}`;

  /** Uma esfera em volta da câmera, atrás de tudo, com o material do céu. */
  function esferaDoCeu(material) {
    const T = window.THREE;
    const malha = new T.Mesh(new T.SphereGeometry(1, 48, 24), material);
    malha.name = "Céu";
    malha.frustumCulled = false;
    malha.renderOrder = -1e6;
    malha.raycast = () => {};
    malha.userData.ceuProprio = true;
    material.depthTest = false; material.depthWrite = false; material.side = T.DoubleSide; material.transparent = false;
    malha.onBeforeRender = (r, cena, camera) => { malha.position.copy(camera.getWorldPosition(new T.Vector3())); malha.updateMatrixWorld(); };
    return malha;
  }

  /** Monta o céu: {malha} (uma esfera) ou {fundo} (uma textura para cena.background), e {aviso}. */
  async function montar(d, palco) {
    const T = window.THREE, avisos = [];
    const tex = d.texturas || {};
    if (d.tipo === "shader" && C.shaderUnity) {
      const tr = C.shaderUnity.traduzir(d.codigo, { ceu: true, palavras: d.palavras });
      if (tr.ok) {
        const valores = { ...d.numeros };
        for (const [k, v] of Object.entries(d.cores || {})) valores[k] = v;
        for (const [k, t] of Object.entries(tex)) { try { valores[k] = await texturaDe(t, t.linear); } catch (e) { /* fica a padrão */ } }
        const m = C.shaderUnity.criarMaterial(tr, null, valores);
        const erro = palco && palco.renderer ? C.shaderUnity.validar(m, palco.renderer) : "";
        if (!erro) { m.name = d.nome + " (céu do Unity)"; return { malha: esferaDoCeu(m) }; }
        avisos.push(C.t("O shader do céu \"{nome}\" não compilou aqui ({erro}).", { nome: d.shader || d.nome, erro: erro.slice(0, 160) }));
        m.dispose();
      } else avisos.push(C.t("O shader do céu \"{nome}\" não traduz ({erro}).", { nome: d.shader || d.nome, erro: tr.erro }));
      // a textura principal dele como panorama, ou nada (fica o degradê)
      const t = tex._MainTex || Object.values(tex)[0];
      if (!t) return { aviso: avisos.join(" ") };
      const p = await texturaDe(t, false);
      p.mapping = T.EquirectangularReflectionMapping;
      return { fundo: p, giro: Math.PI, aviso: avisos.join(" ") };
    }
    if (d.tipo === "procedural") {
      const n = d.numeros, c = d.cores, lin = (v, p) => new T.Color().setRGB(...(v || p).slice(0, 3), T.SRGBColorSpace);
      const m = new T.ShaderMaterial({ vertexShader: PROCEDURAL_VS, fragmentShader: PROCEDURAL_FS,
        uniforms: { uSol: { value: new T.Vector3(0.4, 0.5, 0.3) }, uTom: { value: lin(c._SkyTint, [0.5, 0.5, 0.5]).multiplyScalar(2) }, uChao: { value: lin(c._GroundColor, [0.369, 0.349, 0.341]) },
          uExposicao: { value: n._Exposure ?? 1.3 }, uTamSol: { value: n._SunSize ?? 0.04 }, uEspessura: { value: n._AtmosphereThickness ?? 1 }, uComSol: { value: n._SunDisk === 0 ? 0 : 1 } } });
      const malha = esferaDoCeu(m);
      // o sol do céu é o sol da cena (o da luz realista), quando há um
      const antes = malha.onBeforeRender;
      malha.onBeforeRender = (r, cena, camera, ...x) => { const s = palco && palco.luzSol && palco.luz; if (s) m.uniforms.uSol.value.copy(s.position).sub(s.target.position).normalize(); antes(r, cena, camera, ...x); };
      return { malha };
    }
    if (d.tipo === "panorama") {
      const t = tex._MainTex;
      if (!t) return { aviso: C.t("O céu \"{nome}\" não trouxe a imagem.", { nome: d.nome }) };
      const p = await texturaDe(t, false);
      p.mapping = T.EquirectangularReflectionMapping;
      return { fundo: p, giro: Math.PI - graus(d.numeros._Rotation), forca: forcaDe(d) };
    }
    if (d.tipo === "6lados") {
      const faltam = LADOS.filter((l) => !tex[l]);
      if (faltam.length === 6) return { aviso: C.t("O céu \"{nome}\" não trouxe as imagens.", { nome: d.nome }) };
      const imgs = [];
      let lado = 256;
      for (const l of LADOS) { const i = tex[l] ? await carregarImagem(tex[l].url) : null; if (i) lado = Math.max(lado, i.width); imgs.push(i); }
      // as faces que faltam ficam pretas (do tamanho das outras)
      const faces = imgs.map((i) => { if (i) return i; const t = document.createElement("canvas"); t.width = t.height = lado; t.getContext("2d").fillRect(0, 0, lado, lado); return t; });
      return { fundo: await cuboDe(faces), giro: -graus(d.numeros._Rotation), forca: forcaDe(d) };
    }
    if (d.tipo === "cubo") {
      const t = tex._Tex;
      if (!t) return { aviso: C.t("O céu \"{nome}\" não trouxe a imagem do cubo.", { nome: d.nome }) };
      const img = await carregarImagem(t.url), layout = layoutDoCubo(img.width, img.height);
      if (!layout) { // um cubo guardado como panorâmica (2:1)
        const p = await texturaDe(t, false);
        p.mapping = T.EquirectangularReflectionMapping;
        return { fundo: p, giro: Math.PI - graus(d.numeros._Rotation), forca: forcaDe(d) };
      }
      return { fundo: await cuboDe(facesDoCubo(img, layout)), giro: -graus(d.numeros._Rotation), forca: forcaDe(d) };
    }
    return { aviso: C.t("Não sei desenhar o céu \"{nome}\".", { nome: d.nome }) };
  }

  const estados = new WeakMap(); // cena do palco → {chave, malha, fundo, aviso, pedido} (pela cena: o "palco" do app é um Proxy)
  const chaveDe = (d) => (!d ? "" : d.ref ? "ref:" + d.ref : "desc:" + resumo(d));
  function soltar(palco, e) {
    const cena = palco.cena;
    if (e.malha) { cena.remove(e.malha); e.malha.geometry.dispose(); e.malha.material.dispose(); }
    if (e.fundo) { if (cena.background === e.fundo) { cena.background = null; cena.backgroundIntensity = 1; cena.backgroundRotation.set(0, 0, 0); } e.fundo.dispose(); }
    e.malha = e.fundo = null;
  }
  /**
   * Põe (ou tira, com null) o céu no palco. desc: o céu (de um mapa) ou {ref: id} (um da lista). Só refaz quando muda.
   * Devolve uma Promise que termina quando o céu está na tela.
   */
  async function mostrar(palco, desc) {
    if (!palco || !palco.cena) return;
    let e = estados.get(palco.cena);
    if (!e) { e = { chave: "", pedido: 0 }; estados.set(palco.cena, e); }
    const k = chaveDe(desc);
    if (k === e.chave || "falhou:" + k === e.chave) return e.pronto;
    e.chave = k;
    const pedido = ++e.pedido;
    soltar(palco, e);
    e.aviso = "";
    if (!desc) { e.pronto = Promise.resolve(); return; }
    e.pronto = (async () => {
      try {
        const d = desc.ref ? await ler(desc.ref) : desc;
        if (!d) { e.aviso = C.t("O céu escolhido não está mais guardado."); return; }
        const r = await montar(d, palco);
        if (pedido !== e.pedido) { soltar(palco, { malha: r.malha, fundo: r.fundo }); return; }
        e.aviso = r.aviso || "";
        e.nome = d.nome;
        if (r.malha) {
          e.malha = r.malha;
          palco.cena.add(r.malha);
          const bg = palco.cena.background;
          if (bg && bg.userData && bg.userData.ceuDoMundo) palco.cena.background = null; // (o degradê de enquanto carregava)
        }
        if (r.fundo) {
          e.fundo = r.fundo;
          r.fundo.userData.ceuProprio = true;
          palco.cena.background = r.fundo;
          palco.cena.backgroundRotation.set(0, r.giro || 0, 0);
          palco.cena.backgroundIntensity = r.forca ?? 1;
        }
        if (e.aviso) console.warn("céu:", e.aviso);
        // sem nada (não deu para desenhar): volta o degradê
        if (!r.malha && !r.fundo) { e.chave = "falhou:" + k; if (palco.mundo) palco.mundo.atualizarCeu(); }
        palco.emit && palco.emit("ceu", { nome: d.nome, aviso: e.aviso });
      } catch (erro) { e.aviso = (erro && erro.message) || String(erro); console.warn("céu:", erro); }
    })();
    return e.pronto;
  }
  /** O que está no céu agora: {ativo, nome, aviso, malha, fundo}. */
  function estado(palco) {
    const e = (palco && palco.cena && estados.get(palco.cena)) || {};
    return { ativo: !!(e.malha || e.fundo), nome: e.nome || "", aviso: e.aviso || "", malha: e.malha || null, fundo: e.fundo || null, chave: e.chave || "" };
  }

  C.ceus = { lerPacote, importar, pacoteSoDeCeu, lista, ler, guardar, apagar, escolha, escolher, receber, paraOMundo, mostrar, estado, layoutDoCubo, LADOS };
})();
