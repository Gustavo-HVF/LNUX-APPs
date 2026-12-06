/*
 * WEBC — partículas do Unity (ParticleSystem) no navegador: o leitor dos prefabs e cenas e o motor que desenha.
 *
 * Um efeito do Unity (fogo, faíscas, aura, pegadas, confete...) é um ou mais ParticleSystem, cada um uma lista de
 * "módulos" que se ligam e desligam. Aqui:
 *   1. o YAML do Unity (prefab ou cena, em texto) é lido: cada ParticleSystem (classe 198), o desenho dele
 *      (ParticleSystemRenderer, 199), o objeto (nome, ligado ou não) e o lugar (Transform), virando uma descrição
 *      simples em JSON (C.particulas.ler) — que dá para guardar, mandar para a sala e pôr nos "extras" de um .glb;
 *   2. o motor (C.particulas.Efeito) faz as partículas nascerem, andarem e morrerem como no Unity, com os módulos:
 *        Inicial (vida, velocidade, tamanho, giro, cor, gravidade, espaço local ou do mundo, duração, repetir,
 *        pré-aquecer, atraso), Emissão (por segundo, por distância e rajadas), Forma (esfera, meia esfera, cone,
 *        caixa, círculo, borda), Velocidade, Força, Limitar velocidade (frear e arrasto), Cor, Tamanho e Giro ao
 *        longo da vida, Ruído, Colisão (com o chão do mapa), Sub-emissores (ao nascer, ao bater e ao morrer) e a
 *        Folha de sprites (UV);
 *      e o desenho: virado para a câmera, esticado na direção do movimento, deitado no chão, em pé (vertical),
 *      malha (cubo, esfera, quadrado...) ou nenhum (só para gerar outras). Cada sistema é desenhado de uma vez só
 *      (instâncias), para pesar pouco também no óculos.
 * Cada número do Unity pode ser fixo, uma curva, aleatório entre dois números ou entre duas curvas; e cada cor fixa,
 * um degradê, aleatória entre duas cores ou entre dois degradês. As curvas são lidas com as tangentes (Hermite),
 * como no Unity, e guardadas numa tabela de 32 pontos para andar rápido.
 *
 * O Unity usa a mão esquerda (X para a direita, Z para a frente) e o three.js a direita: o X troca de sinal.
 * O material: a textura principal, a cor (o _TintColor dos shaders antigos de partícula vale o dobro, como no Unity)
 * e a mistura (somar, transparente, multiplicar ou opaco), pelo shader: os do Unity pelo número e o "_Mode", os
 * próprios do pacote pela linha "Blend" do .shader.
 * O que ainda não faz: rastros (Trail), luzes (Lights), forças externas, cor e tamanho pela velocidade, e os shaders
 * próprios que copiam a tela (distorção) — esses desenham como um material comum.
 *
 * C.particulas = {yaml(texto), ler(texto, {material}) → {sistemas: [...], raizes}, temParticulas(texto),
 *   materialDoUnity(textoMat, textoShader) → {mistura, cor, textura (guid), corte}, Efeito, avaliar, gradiente}.
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});

  // ── YAML do Unity (o pedaço que o Unity usa: mapas por recuo, listas no mesmo recuo da chave e {a: 1, b: 2}) ──
  function valorSimples(v) {
    v = v.trim();
    if (v === "" || v === "~") return null;
    if (v === "[]") return [];
    if (v === "{}") return {};
    if (v[0] === "{" && v[v.length - 1] === "}") return mapaEmLinha(v.slice(1, -1));
    if ((v[0] === "'" && v[v.length - 1] === "'") || (v[0] === '"' && v[v.length - 1] === '"')) return v.slice(1, -1);
    if (/^-?\d{16,}$/.test(v)) return v; // (os fileID do Unity passam do que um número do JavaScript guarda: ficam em texto)
    if (/^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(v)) return +v;
    if (v === "Infinity") return Infinity;
    if (v === "-Infinity") return -Infinity;
    if (v === "NaN") return NaN;
    return v;
  }
  function mapaEmLinha(s) {
    const r = {};
    let fundo = 0, ini = 0;
    const partes = [];
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === "{" || c === "[") fundo++;
      else if (c === "}" || c === "]") fundo--;
      else if (c === "," && !fundo) { partes.push(s.slice(ini, i)); ini = i + 1; }
    }
    partes.push(s.slice(ini));
    for (const p of partes) { const i = p.indexOf(":"); if (i > 0) r[p.slice(0, i).trim()] = valorSimples(p.slice(i + 1)); }
    return r;
  }
  /** Um documento do YAML do Unity (sem o cabeçalho "--- !u!") → objeto. */
  function yaml(texto) {
    const linhas = [];
    for (const l of texto.split(/\r?\n/)) {
      if (!l.trim() || /^\s*#/.test(l) || /^%/.test(l) || /^---/.test(l)) continue;
      const recuo = l.length - l.trimStart().length;
      linhas.push({ recuo, txt: l.slice(recuo) });
    }
    let i = 0;
    function bloco(recuo) {
      // uma lista (linhas começando com "- " neste recuo) ou um mapa
      if (i < linhas.length && linhas[i].recuo === recuo && linhas[i].txt.startsWith("- ")) {
        const lista = [];
        while (i < linhas.length && linhas[i].recuo === recuo && (linhas[i].txt.startsWith("- ") || linhas[i].txt === "-")) {
          const resto = linhas[i].txt.slice(2);
          const k = chaveDe(resto);
          if (!k) { lista.push(valorSimples(resto)); i++; continue; }
          // "- chave: valor" começa um mapa cujas outras chaves estão em recuo + 2
          linhas[i] = { recuo: recuo + 2, txt: resto };
          lista.push(mapa(recuo + 2));
        }
        return lista;
      }
      return mapa(recuo);
    }
    function chaveDe(t) { const m = /^([^\s:{}\[\]'"][^:]*?|'[^']*'|"[^"]*"):(\s|$)/.exec(t); return m ? m[1].replace(/^['"]|['"]$/g, "") : null; }
    function mapa(recuo) {
      const r = {};
      while (i < linhas.length && linhas[i].recuo === recuo && !linhas[i].txt.startsWith("- ")) {
        const t = linhas[i].txt, k = chaveDe(t);
        if (k === null) { i++; continue; }
        const resto = t.slice(t.indexOf(":") + 1).trim();
        i++;
        if (resto !== "") {
          let v = resto;
          // um texto que continua nas linhas de baixo (mais recuadas, sem "chave:")
          while (i < linhas.length && linhas[i].recuo > recuo && v[0] !== "{" && !chaveDe(linhas[i].txt)) { v += " " + linhas[i].txt; i++; }
          r[k] = valorSimples(v);
        } else if (i < linhas.length && (linhas[i].recuo > recuo || (linhas[i].recuo === recuo && linhas[i].txt.startsWith("- ")))) r[k] = bloco(linhas[i].recuo);
        else r[k] = null;
      }
      return r;
    }
    return linhas.length ? bloco(linhas[0].recuo) : {};
  }

  /** Os documentos de um arquivo do Unity: [{classe, id, despojado, corpo}]. */
  function documentos(texto) {
    const docs = [];
    for (const p of texto.split(/\r?\n--- !u!/).slice(1)) {
      const cab = /^(\d+) &(-?\d+)( stripped)?/.exec(p);
      if (cab) docs.push({ classe: +cab[1], id: cab[2], despojado: !!cab[3], corpo: p.slice(p.indexOf("\n") + 1) });
    }
    return docs;
  }
  const idDe = (r) => (r && typeof r === "object" && r.fileID !== undefined ? String(r.fileID) : "0");
  const num = (v, p = 0) => (typeof v === "number" && Number.isFinite(v) ? v : p);

  // ── curvas e degradês ───────────────────────────────────────────────
  const AMOSTRAS = 32;
  /** As chaves de uma AnimationCurve do Unity → tabela de AMOSTRAS valores entre 0 e 1 (Hermite com as tangentes). */
  function tabelaDaCurva(chaves) {
    const k = (chaves || []).map((c) => [num(c.time), num(c.value), c.inSlope, c.outSlope]).sort((a, b) => a[0] - b[0]);
    const out = new Array(AMOSTRAS);
    if (!k.length) return out.fill(0);
    for (let s = 0; s < AMOSTRAS; s++) {
      const t = s / (AMOSTRAS - 1);
      if (t <= k[0][0]) { out[s] = k[0][1]; continue; }
      if (t >= k[k.length - 1][0]) { out[s] = k[k.length - 1][1]; continue; }
      let j = 0;
      while (j < k.length - 2 && t > k[j + 1][0]) j++;
      const [t0, v0, , o0] = k[j], [t1, v1, i1] = k[j + 1], dt = t1 - t0 || 1e-6, u = (t - t0) / dt;
      if (!Number.isFinite(o0) || !Number.isFinite(i1)) { out[s] = u < 1 ? v0 : v1; continue; } // tangente "constante" (degrau)
      const u2 = u * u, u3 = u2 * u;
      out[s] = (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * dt * num(o0) + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * dt * num(i1);
    }
    return out.map((x) => +x.toFixed(5));
  }
  /** Uma MinMaxCurve do Unity → {m: modo, k: número (ou máximo), n: mínimo, c: tabela, d: tabela mínima}. */
  function curva(mm, padrao = 0) {
    if (mm === null || mm === undefined) return { m: 0, k: padrao };
    if (typeof mm === "number") return { m: 0, k: mm };
    const m = num(mm.minMaxState), k = num(mm.scalar, padrao);
    const r = { m, k };
    const chavesMax = mm.maxCurve && mm.maxCurve.m_Curve, chavesMin = mm.minCurve && mm.minCurve.m_Curve;
    if (m === 1 || m === 2) r.c = tabelaDaCurva(chavesMax);
    if (m === 2) r.d = tabelaDaCurva(chavesMin);
    if (m === 3) r.n = mm.minScalar !== undefined ? num(mm.minScalar) : num(chavesMin && chavesMin[0] && chavesMin[0].value) * k; // (os antigos guardavam o mínimo na curva)
    return r;
  }
  const amostra = (tab, t) => { const x = Math.min(1, Math.max(0, t)) * (AMOSTRAS - 1), i = Math.floor(x), f = x - i; return i >= AMOSTRAS - 1 ? tab[AMOSTRAS - 1] : tab[i] + (tab[i + 1] - tab[i]) * f; };
  /** O valor de uma curva no tempo t (0–1) com o sorteio r (0–1) da partícula. */
  function avaliar(c, t, r) {
    if (!c) return 0;
    switch (c.m) {
      case 1: return c.k * amostra(c.c, t);
      case 2: { const a = amostra(c.d, t), b = amostra(c.c, t); return c.k * (a + (b - a) * r); }
      case 3: return c.n + (c.k - c.n) * r;
      default: return c.k;
    }
  }
  const constante = (c) => !c || c.m === 0 || c.m === 3;
  const corDe = (c) => (c ? [num(c.r, 1), num(c.g, 1), num(c.b, 1), num(c.a, 1)] : [1, 1, 1, 1]);
  /** Um Gradient do Unity → {c: [[t, r, g, b]], a: [[t, alfa]], f: fixo (sem misturar)}. */
  function degrade(g) {
    if (!g) return { c: [[0, 1, 1, 1]], a: [[0, 1]] };
    const nc = Math.max(1, num(g.m_NumColorKeys, 2)), na = Math.max(1, num(g.m_NumAlphaKeys, 2)), cores = [], alfas = [];
    for (let i = 0; i < nc; i++) { const k = corDe(g["key" + i]); cores.push([num(g["ctime" + i]) / 65535, k[0], k[1], k[2]]); }
    for (let i = 0; i < na; i++) { const k = corDe(g["key" + i]); alfas.push([num(g["atime" + i]) / 65535, k[3]]); }
    cores.sort((a, b) => a[0] - b[0]); alfas.sort((a, b) => a[0] - b[0]);
    return { c: cores, a: alfas, ...(num(g.m_Mode) === 1 ? { f: 1 } : {}) };
  }
  function noDegrade(d, t, saida) {
    const procura = (lista, n) => {
      if (t <= lista[0][0]) return lista[0].slice(1);
      const ult = lista[lista.length - 1];
      if (t >= ult[0]) return ult.slice(1);
      let j = 0;
      while (j < lista.length - 2 && t > lista[j + 1][0]) j++;
      const a = lista[j], b = lista[j + 1];
      if (d.f) return b.slice(1); // fixo: a cor da próxima chave
      const u = (t - a[0]) / ((b[0] - a[0]) || 1e-6), r = [];
      for (let i = 1; i <= n; i++) r.push(a[i] + (b[i] - a[i]) * u);
      return r;
    };
    const c = procura(d.c, 3), a = procura(d.a, 1);
    saida[0] = c[0]; saida[1] = c[1]; saida[2] = c[2]; saida[3] = a[0];
    return saida;
  }
  /** Uma MinMaxGradient do Unity → {m, a: cor, b: cor, g: degradê, h: degradê mínimo}. */
  function gradiente(mm) {
    if (!mm) return { m: 0, a: [1, 1, 1, 1] };
    const m = num(mm.minMaxState), r = { m };
    if (m === 0 || m === 2) r.a = corDe(mm.maxColor);
    if (m === 2) r.b = corDe(mm.minColor);
    if (m === 1 || m === 3 || m === 4) r.g = degrade(mm.maxGradient);
    if (m === 3) r.h = degrade(mm.minGradient);
    return r;
  }
  const _c1 = [0, 0, 0, 0], _c2 = [0, 0, 0, 0];
  /** A cor de um gradiente do Unity no tempo t, com o sorteio r. */
  function corNo(g, t, r, saida) {
    if (!g) { saida[0] = saida[1] = saida[2] = saida[3] = 1; return saida; }
    switch (g.m) {
      case 1: return noDegrade(g.g, t, saida);
      case 2: for (let i = 0; i < 4; i++) saida[i] = g.b[i] + (g.a[i] - g.b[i]) * r; return saida;
      case 3: noDegrade(g.h, t, _c1); noDegrade(g.g, t, _c2); for (let i = 0; i < 4; i++) saida[i] = _c1[i] + (_c2[i] - _c1[i]) * r; return saida;
      case 4: return noDegrade(g.g, r, saida);
      default: saida[0] = g.a[0]; saida[1] = g.a[1]; saida[2] = g.a[2]; saida[3] = g.a[3]; return saida;
    }
  }

  // ── leitura dos módulos ─────────────────────────────────────────────
  const FORMAS = { 0: "esfera", 1: "esfera", 2: "meiaEsfera", 3: "meiaEsfera", 4: "cone", 7: "cone", 8: "coneVolume", 5: "caixa", 15: "caixa", 16: "caixa",
    10: "circulo", 11: "circulo", 12: "borda", 6: "esfera", 13: "esfera", 14: "esfera", 17: "circulo", 18: "esfera", 19: "esfera", 20: "esfera" };
  const DESENHOS = { 0: "virado", 1: "esticado", 2: "horizontal", 3: "vertical", 4: "malha", 5: "nenhum" };
  const SUBS = { 0: "nascer", 1: "colisao", 2: "morte", 3: "gatilho", 4: "manual" };
  const MALHAS_PRONTAS = { 10202: "cubo", 10207: "esfera", 10206: "cilindro", 10208: "capsula", 10209: "plano", 10210: "quadrado" };
  const ligado = (m) => m && num(m.enabled) === 1;
  const v3 = (v, p = [0, 0, 0]) => (v && typeof v === "object" ? [num(v.x, p[0]), num(v.y, p[1]), num(v.z, p[2])] : p);

  /** Um ParticleSystem (o objeto do YAML) → a descrição do sistema (sem o lugar e o desenho). */
  function lerSistema(ps) {
    const ini = ps.InitialModule || {}, emi = ps.EmissionModule || {}, forma = ps.ShapeModule, s = {};
    s.duracao = Math.max(0.05, num(ps.lengthInSec, 5));
    s.repetir = num(ps.looping, 1) === 1;
    s.preaquecer = num(ps.prewarm) === 1;
    s.atraso = curva(ps.startDelay, 0);
    s.velocidadeSim = num(ps.simulationSpeed, 1) || 1;
    s.espaco = num(ps.moveWithTransform, 0) === 1 ? "mundo" : "local"; // (o nome no YAML é antigo: 1 = mundo)
    s.escala = ["hierarquia", "local", "forma"][num(ps.scalingMode, 1)] || "local"; // o tamanho do objeto (e dos pais) muda o das partículas?
    s.vida = curva(ini.startLifetime, 5);
    s.velocidade = curva(ini.startSpeed, 5);
    s.tamanho = curva(ini.startSize, 1);
    if (num(ini.size3D)) { s.tamanhoY = curva(ini.startSizeY, 1); s.tamanhoZ = curva(ini.startSizeZ, 1); }
    s.giro = curva(ini.startRotation, 0);
    if (num(ini.rotation3D)) { s.giroX = curva(ini.startRotationX, 0); s.giroY = curva(ini.startRotationY, 0); }
    s.giroAleatorio = num(ini.randomizeRotationDirection);
    s.cor = gradiente(ini.startColor);
    s.gravidade = curva(ini.gravityModifier, 0);
    s.max = Math.max(1, Math.min(20000, num(ini.maxNumParticles, 1000)));
    // emissão
    s.taxa = ligado(emi) ? curva(emi.rateOverTime, 10) : { m: 0, k: 0 };
    s.porDistancia = ligado(emi) ? curva(emi.rateOverDistance, 0) : { m: 0, k: 0 };
    s.rajadas = [];
    if (ligado(emi)) {
      for (const b of [].concat(emi.m_Bursts || [])) {
        if (!b || typeof b !== "object") continue;
        const n = b.countCurve ? curva(b.countCurve, 30) : { m: 3, k: num(b.maxCount, 30), n: num(b.minCount, 30) };
        s.rajadas.push({ t: num(b.time), n, ciclos: num(b.cycleCount, 1), intervalo: Math.max(0.01, num(b.repeatInterval, 0.01)), prob: num(b.probability, 1) });
      }
    }
    // forma
    if (ligado(forma)) {
      const raio = forma.radius && typeof forma.radius === "object" ? num(forma.radius.value, 1) : num(forma.radius, 1);
      const arco = forma.arc && typeof forma.arc === "object" ? num(forma.arc.value, 360) : num(forma.arc, 360);
      s.forma = { tipo: FORMAS[num(forma.type)] || "esfera", casca: [1, 3, 7, 11].includes(num(forma.type)), raio, espessura: num(forma.radiusThickness, 1),
        angulo: num(forma.angle, 25), comprimento: num(forma.length, 5), arco, caixa: v3(forma.m_Scale, [1, 1, 1]),
        pos: v3(forma.m_Position), rot: v3(forma.m_Rotation), dirAleatoria: num(forma.randomDirectionAmount), esferica: num(forma.sphericalDirectionAmount),
        posAleatoria: num(forma.randomPositionAmount), alinhar: num(forma.alignToDirection) };
      if (num(forma.type) === 16 || num(forma.type) === 15) s.forma.borda = true;
    } else s.forma = null;
    const m = (nome) => (ligado(ps[nome]) ? ps[nome] : null);
    let x;
    if ((x = m("VelocityModule"))) s.velocidadeVida = { x: curva(x.x), y: curva(x.y), z: curva(x.z), mundo: num(x.inWorldSpace) === 1, radial: curva(x.radial), orbital: [curva(x.orbitalX), curva(x.orbitalY), curva(x.orbitalZ)], mult: curva(x.speedModifier, 1) };
    if ((x = m("ForceModule"))) s.forca = { x: curva(x.x), y: curva(x.y), z: curva(x.z), mundo: num(x.inWorldSpace) === 1 };
    if ((x = m("ClampVelocityModule"))) s.limite = { mag: curva(x.magnitude, 1), separado: num(x.separateAxis) === 1, x: curva(x.x, 1), y: curva(x.y, 1), z: curva(x.z, 1), amortecer: num(x.dampen, 1), arrasto: curva(x.drag, 0) };
    if ((x = m("ColorModule"))) s.corVida = gradiente(x.gradient);
    if ((x = m("SizeModule"))) s.tamanhoVida = { x: curva(x.curve, 1), ...(num(x.separateAxes) ? { y: curva(x.y, 1), z: curva(x.z, 1) } : {}) };
    if ((x = m("RotationModule"))) s.giroVida = curva(x.curve, 0);
    if ((x = m("NoiseModule"))) {
      const sep = num(x.separateAxes) === 1;
      s.ruido = { forca: curva(x.strength, 1), forcaY: sep ? curva(x.strengthY, 1) : null, forcaZ: sep ? curva(x.strengthZ, 1) : null, freq: Math.max(0.0001, num(x.frequency, 0.5)),
        rolar: curva(x.scrollSpeed, 0), amortecer: num(x.damping, 1) === 1, oitavas: Math.max(1, Math.min(4, num(x.octaves, 1))), multOitava: num(x.octaveMultiplier, 0.5), escalaOitava: num(x.octaveScale, 2),
        posicao: curva(x.positionAmount, 1), giro: curva(x.rotationAmount, 0), tamanho: curva(x.sizeAmount, 0) };
    }
    if ((x = m("TrailModule"))) s.rastro = { fita: num(x.mode) === 1, proporcao: num(x.ratio, 1), vida: curva(x.lifetime, 1), distMin: Math.max(0.001, num(x.minVertexDistance, 0.2)),
      textura: num(x.textureMode), escalaTextura: x.textureScale ? num(x.textureScale.x, 1) || 1 : 1, morreJunto: num(x.dieWithParticles, 1) === 1, tamLargura: num(x.sizeAffectsWidth, 1) === 1,
      tamVida: num(x.sizeAffectsLifetime) === 1, herdaCor: num(x.inheritParticleColor, 1) === 1, corVida: gradiente(x.colorOverLifetime), largura: curva(x.widthOverTrail, 1),
      corRastro: gradiente(x.colorOverTrail), fitas: Math.max(1, Math.min(8, num(x.ribbonCount, 1))) };
    if ((x = m("CollisionModule"))) s.colisao = { tipo: num(x.type) === 1 ? "mundo" : "planos", planos: [].concat(x.m_Planes || []).map(idDe).filter((p) => p !== "0"),
      quique: curva(x.m_Bounce, 1), amortecer: curva(x.m_Dampen, 0), perdaVida: curva(x.m_EnergyLossOnCollision, 0), velMin: num(x.minKillSpeed), raio: num(x.radiusScale, 1) };
    if ((x = m("UVModule")) && num(x.mode) === 0) s.uv = { x: Math.max(1, num(x.tilesX, 1)), y: Math.max(1, num(x.tilesY, 1)), quadro: curva(x.frameOverTime, 0), inicio: curva(x.startFrame, 0),
      ciclos: Math.max(1, num(x.cycles, 1)), linha: num(x.animationType) === 1, linhaAleatoria: num(x.randomRow, 1) === 1 || num(x.rowMode) === 1, linhaFixa: num(x.rowIndex) };
    if ((x = m("SubModule"))) {
      s.subs = [];
      const lista = x.subEmitters ? [].concat(x.subEmitters) : [];
      for (const se of lista) if (se && idDe(se.emitter) !== "0") s.subs.push({ tipo: SUBS[num(se.type)] || "nascer", alvo: idDe(se.emitter), prob: num(se.emitProbability, 1), herda: num(se.properties) });
      // (os antigos: subEmitterBirth, subEmitterCollision, subEmitterDeath)
      for (const [chave, tipo] of [["subEmitterBirth", "nascer"], ["subEmitterBirth1", "nascer"], ["subEmitterCollision", "colisao"], ["subEmitterCollision1", "colisao"], ["subEmitterDeath", "morte"], ["subEmitterDeath1", "morte"]])
        if (idDe(x[chave]) !== "0") s.subs.push({ tipo, alvo: idDe(x[chave]), prob: 1, herda: 0 });
      if (!s.subs.length) delete s.subs;
    }
    if ((x = m("LightsModule"))) s.luzes = { proporcao: num(x.ratio), aleatoria: num(x.randomDistribution, 1) === 1, usaCor: num(x.color, 1) === 1, tamAlcance: num(x.range, 1) === 1,
      alfaIntensidade: num(x.intensity, 1) === 1, alcance: curva(x.rangeCurve, 1), intensidade: curva(x.intensityCurve, 1), max: Math.max(0, num(x.maxLights, 20)), luz: idDe(x.light) };
    return s;
  }
  /** O desenho (ParticleSystemRenderer) → {modo, comprimento, escalaVel, malha, materiais: [guid], tamanhoMax, ordem}. */
  function lerDesenho(r) {
    if (!r) return { modo: "virado", materiais: [] };
    const malha = r.m_Mesh && typeof r.m_Mesh === "object" ? (MALHAS_PRONTAS[idDe(r.m_Mesh)] || (r.m_Mesh.guid ? "outra" : null)) : null;
    const mats = [].concat(r.m_Materials || []).map((m) => (m && m.guid) || null);
    return { modo: num(r.m_Enabled, 1) === 0 ? "nenhum" : DESENHOS[num(r.m_RenderMode)] || "virado", comprimento: num(r.m_LengthScale, 2), escalaVel: num(r.m_VelocityScale),
      malha: malha || "quadrado", malhaGuid: r.m_Mesh && r.m_Mesh.guid ? r.m_Mesh.guid : null, materiais: mats, tamanhoMax: num(r.m_MaxParticleSize, 0.5),
      ordem: num(r.m_SortingFudge), alinhamento: num(r.m_RenderAlignment) };
  }

  /** Se o texto (prefab ou cena) tem algum ParticleSystem. */
  const temParticulas = (texto) => /\n--- !u!198 &/.test(texto) && /\n\s*InitialModule:/.test(texto);

  /**
   * Lê os ParticleSystem de um prefab ou cena do Unity (texto YAML).
   * Devolve {sistemas: [{id, objeto, nome, caminho, pai (índice ou -1), lugar: {pos, rot, esc} (three.js, em relação ao
   * objeto pai), ativo, ...módulos, desenho}], objetos: Map id do objeto → índice do sistema}.
   * O lugar de cada sistema é relativo ao sistema pai (ou à raiz do prefab), já na mão direita.
   */
  function ler(texto) {
    const docs = documentos(texto);
    const objetos = new Map(), transformes = new Map(), transformeDe = new Map(), sistemasPorObjeto = new Map(), desenhos = new Map(), luzes = new Map();
    for (const d of docs) {
      if (d.despojado) continue;
      if (d.classe === 1) { const o = yaml(d.corpo); const g = o.GameObject || {}; objetos.set(d.id, { nome: String(g.m_Name ?? ""), ativo: num(g.m_IsActive, 1) === 1 }); }
      else if (d.classe === 4 || d.classe === 224) {
        const o = yaml(d.corpo), t = o.Transform || o.RectTransform || {};
        const tr = { id: d.id, objeto: idDe(t.m_GameObject), pai: idDe(t.m_Father), pos: v3(t.m_LocalPosition), rot: t.m_LocalRotation ? [num(t.m_LocalRotation.x), num(t.m_LocalRotation.y), num(t.m_LocalRotation.z), num(t.m_LocalRotation.w, 1)] : [0, 0, 0, 1], esc: v3(t.m_LocalScale, [1, 1, 1]) };
        transformes.set(d.id, tr); transformeDe.set(tr.objeto, tr);
      } else if (d.classe === 198) { const o = yaml(d.corpo).ParticleSystem; if (o) sistemasPorObjeto.set(idDe(o.m_GameObject), { id: d.id, ps: o }); }
      else if (d.classe === 199) { const o = yaml(d.corpo).ParticleSystemRenderer; if (o) desenhos.set(idDe(o.m_GameObject), o); }
      else if (d.classe === 108) { const o = yaml(d.corpo).Light; if (o) luzes.set(d.id, { tipo: num(o.m_Type, 2), cor: corDe(o.m_Color), intensidade: num(o.m_Intensity, 1), alcance: num(o.m_Range, 10) }); }
    }
    // a ordem: pais antes dos filhos; o lugar de cada um em relação ao sistema pai mais próximo (ou à raiz)
    const T = window.THREE;
    const matriz = (tr) => new T.Matrix4().compose(new T.Vector3(-tr.pos[0], tr.pos[1], tr.pos[2]), new T.Quaternion(tr.rot[0], -tr.rot[1], -tr.rot[2], tr.rot[3]).normalize(), new T.Vector3(...tr.esc));
    const cadeia = (objeto) => { const l = []; let tr = transformeDe.get(objeto), n = 0; while (tr && n++ < 64) { l.push(tr); tr = transformes.get(tr.pai); } return l; };
    const ativoNaCadeia = (objeto) => cadeia(objeto).every((tr) => (objetos.get(tr.objeto) || { ativo: true }).ativo);
    const lista = [...sistemasPorObjeto.keys()].map((obj) => ({ obj, prof: cadeia(obj).length })).sort((a, b) => a.prof - b.prof);
    const indice = new Map(), sistemas = [], idPorPs = new Map();
    for (const { obj } of lista) {
      const { id, ps } = sistemasPorObjeto.get(obj);
      const cad = cadeia(obj);
      // o sistema pai: o primeiro antepassado que também é um sistema
      let pai = -1, m = new T.Matrix4();
      for (let i = 0; i < cad.length; i++) {
        if (i > 0 && indice.has(cad[i].objeto)) { pai = indice.get(cad[i].objeto); break; }
        m.premultiply(matriz(cad[i]));
      }
      const pos = new T.Vector3(), q = new T.Quaternion(), e = new T.Vector3();
      m.decompose(pos, q, e);
      const caminho = cad.slice().reverse().map((tr) => (objetos.get(tr.objeto) || {}).nome || "").join("/");
      const s = { id, objeto: obj, nome: (objetos.get(obj) || {}).nome || "", caminho, pai, ativo: ativoNaCadeia(obj),
        lugar: { pos: pos.toArray().map((x) => +x.toFixed(5)), rot: q.toArray().map((x) => +x.toFixed(6)), esc: e.toArray().map((x) => +x.toFixed(5)) },
        ...lerSistema(ps), desenho: lerDesenho(desenhos.get(obj)) };
      if (!ligado(ps.InitialModule) && ps.InitialModule) s.ativo = false;
      indice.set(obj, sistemas.length); idPorPs.set(id, sistemas.length);
      sistemas.push(s);
    }
    // os sub-emissores apontam para o ParticleSystem (fileID): vira o índice
    for (const s of sistemas) if (s.subs) { s.subs = s.subs.map((x) => ({ ...x, alvo: idPorPs.has(x.alvo) ? idPorPs.get(x.alvo) : -1 })).filter((x) => x.alvo >= 0); if (!s.subs.length) delete s.subs; }
    for (const s of sistemas) for (const x of s.subs || []) sistemas[x.alvo].ehSub = true;
    // as luzes: o módulo aponta para um componente Light do prefab (a cor, a força e o alcance de cada uma)
    for (const s of sistemas) if (s.luzes) { const l = luzes.get(s.luzes.luz); if (l && s.luzes.proporcao > 0 && s.luzes.max > 0) s.luzes.luz = l; else delete s.luzes; }
    // os planos de colisão: o lugar de cada um (em relação à raiz), a normal é o "para cima" dele
    for (const s of sistemas) if (s.colisao && s.colisao.planos.length) {
      s.colisao.planos = s.colisao.planos.map((idT) => {
        const tr = transformes.get(idT); if (!tr) return null;
        const mm = new T.Matrix4(); for (const t of cadeia(tr.objeto)) mm.premultiply(matriz(t));
        const p = new T.Vector3().setFromMatrixPosition(mm), n = new T.Vector3(0, 1, 0).transformDirection(mm);
        return [+p.x.toFixed(4), +p.y.toFixed(4), +p.z.toFixed(4), +n.x.toFixed(4), +n.y.toFixed(4), +n.z.toFixed(4)];
      }).filter(Boolean);
    }
    return { sistemas, objetos: indice };
  }

  // ── material ────────────────────────────────────────────────────────
  const LEGADOS_SOMAR = new Set(["200", "10720", "10715", "10716"]); // Particles/Additive (e as versões "Mobile")
  const LEGADOS = new Set(["200", "201", "202", "203", "204", "205", "206", "207", "208", "209", "10720", "10721", "10722", "10715", "10716", "10717", "10718", "10719"]);
  const MODOS_STANDARD = { 0: "opaco", 1: "corte", 2: "alfa", 3: "alfa", 4: "somar", 5: "subtrair", 6: "multiplicar" };
  /**
   * A cor, a textura e a mistura de um material do Unity (o texto do .mat, já lido por C.avatar.lerMat) com o texto do
   * shader, se for um shader do pacote. → {mistura: "somar"|"alfa"|"multiplicar"|"opaco"|"corte", cor: [r,g,b,a], textura: guid|null, escala, deslocar, corte}.
   */
  function materialDoUnity(mat, textoShader) {
    const n = mat.numeros || {}, cores = mat.cores || {}, sh = mat.shader || {};
    let mistura = "alfa";
    const embutido = sh.guid === "0000000000000000f000000000000000" || !sh.guid;
    if (embutido && (sh.id === "210" || sh.id === "211" || sh.id === "212")) mistura = MODOS_STANDARD[n._Mode] || "alfa";
    else if (embutido && LEGADOS.has(sh.id)) mistura = LEGADOS_SOMAR.has(sh.id) ? "somar" : sh.id === "205" || sh.id === "206" ? "multiplicar" : "alfa";
    else if (textoShader && /\bGrabPass\b/.test(textoShader)) mistura = "distorcer"; // (entorta o que está atrás: ainda não desenha)
    else if (textoShader) {
      const b = /^\s*Blend\s+(\[?\w+\]?)\s+(\[?\w+\]?)/m.exec(textoShader.replace(/\/\/.*$/gm, ""));
      const fator = (x) => { const v = /^\[(\w+)\]$/.exec(x); if (!v) return x.toLowerCase(); const k = n[v[1]]; return ["zero", "one", "dstcolor", "srccolor", "oneminusdstcolor", "srcalpha", "oneminussrccolor", "dstalpha", "oneminusdstalpha", "srcalphasaturate", "oneminussrcalpha"][k] || "one"; };
      if (b) {
        const [src, dst] = [fator(b[1]), fator(b[2])];
        mistura = dst === "one" ? "somar" : src === "dstcolor" || (src === "zero" && dst === "srccolor") ? "multiplicar" : src === "one" && dst === "zero" ? "opaco" : "alfa";
      } else if (/"Queue"\s*=\s*"Transparent/i.test(textoShader)) mistura = "alfa";
      else mistura = /"RenderType"\s*=\s*"Opaque"/i.test(textoShader) ? "opaco" : "alfa";
      if (mistura === "opaco" && /clip\s*\(/.test(textoShader)) mistura = "corte";
    } else if (n._DstBlend !== undefined && n._SrcBlend !== undefined) {
      // sem o shader, mas o material guarda a mistura (os shaders feitos no Amplify e no Shader Graph: _SrcBlend/_DstBlend)
      const src = +n._SrcBlend, dst = +n._DstBlend;
      mistura = dst === 1 ? "somar" : src === 2 || (src === 0 && dst === 3) ? "multiplicar" : src === 1 && dst === 0 ? "opaco" : "alfa";
    } else {
      // sem o shader: pelo nome do material e do tipo
      const nome = String(mat.nome || "");
      mistura = /add|glow|additive|flare/i.test(nome) ? "somar" : /Opaque/.test(mat.tipo || "") ? "opaco" : "alfa";
    }
    // a cor: os shaders antigos de partícula usam _TintColor (e dobram, como no Unity)
    let cor = cores._TintColor ? cores._TintColor.map((x, i) => (i < 3 ? x * 2 : x * 2)) : cores._Color || cores._BaseColor || cores._MainColor || [1, 1, 1, 1];
    if (!cores._TintColor && !cores._Color && !cores._BaseColor && cores._EmissionColor && mistura === "somar") cor = cores._EmissionColor;
    // a textura principal: _MainTex, _BaseMap, ou a primeira que houver
    const tx = mat.texturas || {};
    const textura = tx._MainTex || tx._BaseMap || tx._MainTexture || tx._Albedo || tx._Tex || Object.values(tx)[0] || null;
    if (mistura === "distorcer") {
      // o vidro: a textura que entorta (o mapa de normal ou de ruído) e a força (os GrabPass costumam dar em pixels: _BumpAmt 10–128)
      const chaveMapa = Object.keys(tx).find((k) => tx[k] && /bump|normal|distort|refract|noise|flow/i.test(k));
      const chaveForca = Object.keys(n).find((k) => /^_?(distortion|distortionstrength|distort|bumpamt|refraction|strength|intensity|amount)$/i.test(k));
      const f = chaveForca ? Math.abs(+n[chaveForca]) : NaN;
      const forca = !Number.isFinite(f) ? 0.03 : Math.min(0.15, Math.max(0.004, f > 2 ? f * 0.0008 : f * 0.05));
      return { mistura, cor: [1, 1, 1, 1], textura: chaveMapa ? tx[chaveMapa] : textura, normal: !!chaveMapa && /bump|normal/i.test(chaveMapa), forca: +forca.toFixed(4), corte: 0.5 };
    }
    return { mistura, cor: cor.map((x) => +(+x).toFixed(4)), textura, corte: n._Cutoff ?? 0.5 };
  }

  // ── o motor ─────────────────────────────────────────────────────────
  const GRAVIDADE = 9.81;
  const SOMBREADOR_VERTICE = `
    attribute vec3 iPos; attribute vec3 iVel; attribute vec4 iCor; attribute vec4 iTam; attribute vec2 iExtra;
    uniform int modo; uniform float comprimento; uniform float escalaVel; uniform vec2 folha; uniform float tamanhoMax;
    varying vec2 vUv; varying vec4 vCor;
    void main() {
      vCor = iCor;
      float quadro = iExtra.y;
      vec2 uv0 = uv;
      if (folha.x * folha.y > 1.0) { float qx = mod(quadro, folha.x), qy = floor(quadro / folha.x); uv0 = vec2((uv.x + qx) / folha.x, 1.0 - (1.0 - uv.y + qy) / folha.y); }
      vUv = uv0;
      float c = cos(iTam.w), s = sin(iTam.w);
      vec2 canto = position.xy;
      vec4 centro = modelViewMatrix * vec4(iPos, 1.0);
      if (modo == 4) {
        // malha: gira em 3D (iExtra.x guarda o giro em X, iTam.w em Z)
        vec3 p = position * iTam.xyz;
        float cx = cos(iExtra.x), sx = sin(iExtra.x);
        p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
        p = vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(iPos + p, 1.0);
        return;
      }
      if (modo == 2) {
        // deitada no chão (olhando para cima)
        vec2 r = vec2(canto.x * c - canto.y * s, canto.x * s + canto.y * c) * iTam.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(iPos + vec3(r.x, 0.0, -r.y), 1.0);
        return;
      }
      if (modo == 3) {
        // em pé, virada para a câmera só em volta do eixo Y
        vec3 paraCam = cameraPosition - (modelMatrix * vec4(iPos, 1.0)).xyz;
        vec3 lado = normalize(cross(vec3(0.0, 1.0, 0.0), paraCam + vec3(1e-5, 0.0, 0.0)));
        vec2 r = vec2(canto.x * c - canto.y * s, canto.x * s + canto.y * c) * iTam.xy;
        vec3 mundo = (modelMatrix * vec4(iPos, 1.0)).xyz + lado * r.x + vec3(0.0, r.y, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(mundo, 1.0);
        return;
      }
      vec2 tam = iTam.xy;
      float lim = tamanhoMax * -centro.z * 2.0;
      if (lim > 0.0) tam = min(tam, vec2(lim));
      if (modo == 1) {
        // esticada na direção do movimento (na tela)
        vec3 v = (modelViewMatrix * vec4(iVel, 0.0)).xyz;
        float vel = length(v);
        vec2 eixo = length(v.xy) > 1e-5 ? normalize(v.xy) : vec2(0.0, 1.0);
        vec2 lado = vec2(-eixo.y, eixo.x);
        float compr = tam.y * comprimento + vel * escalaVel;
        vec2 off = lado * canto.x * tam.x + eixo * (canto.y - 0.5) * compr;
        gl_Position = projectionMatrix * (centro + vec4(off, 0.0, 0.0));
        return;
      }
      vec2 r = vec2(canto.x * c - canto.y * s, canto.x * s + canto.y * c) * tam;
      gl_Position = projectionMatrix * (centro + vec4(r, 0.0, 0.0));
    }`;
  const SOMBREADOR_PIXEL = `
    uniform sampler2D mapa; uniform bool temMapa; uniform bool luzAlfa; uniform vec4 tinta; uniform int mistura; uniform float corte;
    varying vec2 vUv; varying vec4 vCor;
    void main() {
      vec4 t = temMapa ? texture2D(mapa, vUv) : vec4(1.0, 1.0, 1.0, 1.0 - smoothstep(0.35, 0.5, length(vUv - 0.5)));
      // uma máscara sem alfa (fundo preto) num material transparente: a luz da imagem é o quanto aparece
      if (luzAlfa) { float l = max(t.r, max(t.g, t.b)); t = vec4(t.rgb / max(l, 0.001), l); }
      vec4 cor = t * vCor * tinta;
      if (mistura == 3 && cor.a < corte) discard;
      if (mistura == 0) { gl_FragColor = vec4(cor.rgb * cor.a, 1.0); }
      else if (mistura == 2) { gl_FragColor = vec4(mix(vec3(1.0), cor.rgb, cor.a), 1.0); }
      else gl_FragColor = cor;
      if (cor.a < 0.002 && mistura != 2) discard;
      #include <colorspace_fragment>
    }`;
  // o rastro (Trails): uma fita de pontos, virada para a câmera em volta do caminho (os dois lados de cada ponto)
  const SOMBREADOR_RASTRO = `
    attribute vec3 prox; attribute float lado; attribute vec4 cor; attribute float larg;
    varying vec2 vUv; varying vec4 vCor;
    void main() {
      vCor = cor; vUv = uv;
      vec4 a = modelViewMatrix * vec4(position, 1.0), b = modelViewMatrix * vec4(prox, 1.0);
      vec3 lat = cross(b.xyz - a.xyz, a.xyz);
      float l = length(lat);
      lat = l > 1e-12 ? lat / l : vec3(1.0, 0.0, 0.0);
      a.xyz += lat * lado * larg * 0.5;
      gl_Position = projectionMatrix * a;
    }`;
  // o vidro (os shaders com GrabPass): pega o que já foi desenhado atrás e desenha de novo, entortado pela textura
  const SOMBREADOR_VIDRO = `
    uniform sampler2D mapa; uniform bool temMapa; uniform bool normal; uniform sampler2D tela; uniform vec2 telaTam; uniform float forca; uniform bool ligado;
    varying vec2 vUv; varying vec4 vCor;
    void main() {
      if (!ligado) discard;
      vec2 c = vUv - 0.5;
      float borda = 1.0 - smoothstep(0.3, 0.5, length(c));
      vec2 off;
      if (temMapa) {
        vec4 t = texture2D(mapa, vUv);
        off = normal ? t.rg * 2.0 - 1.0 : (t.rg - 0.5) * 2.0;
        if (!normal) borda *= t.a;
      } else off = (length(c) > 1e-4 ? normalize(c) : vec2(0.0)) * sin(length(c) * 6.2832); // sem textura: uma lente
      float k = borda * vCor.a;
      if (k < 0.004) discard;
      vec2 uv = gl_FragCoord.xy / telaTam - off * forca * k;
      gl_FragColor = vec4(texture2D(tela, clamp(uv, vec2(0.001), vec2(0.999))).rgb, clamp(k * 3.0, 0.0, 1.0));
    }`;
  const MISTURAS = { somar: 0, alfa: 1, multiplicar: 2, corte: 3, opaco: 4, subtrair: 0 };
  const srgbParaLinear = (x) => (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));

  /** A geometria de uma partícula: o quadrado (de -0,5 a 0,5) ou a malha pronta. */
  function geometriaBase(desenho) {
    const T = window.THREE;
    if (desenho.modo !== "malha") {
      const g = new T.InstancedBufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
      g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      return g;
    }
    const base = { cubo: () => new T.BoxGeometry(1, 1, 1), esfera: () => new T.SphereGeometry(0.5, 12, 8), cilindro: () => new T.CylinderGeometry(0.5, 0.5, 2, 12), capsula: () => new T.CapsuleGeometry(0.5, 1, 4, 8),
      plano: () => new T.PlaneGeometry(10, 10).rotateX(-Math.PI / 2), quadrado: () => new T.PlaneGeometry(1, 1) }[desenho.malha] || (() => new T.PlaneGeometry(1, 1));
    const m = base();
    const g = new T.InstancedBufferGeometry();
    g.setAttribute("position", m.getAttribute("position"));
    g.setAttribute("uv", m.getAttribute("uv"));
    if (m.index) g.setIndex(m.index);
    m.dispose();
    return g;
  }

  /** O material de partícula (ou de rastro) de um material do Unity: a mistura, a cor e a textura. */
  function materialDe(mat, sombreadorVertice, extras = {}) {
    const T = window.THREE, mistura = MISTURAS[mat.mistura] ?? 1;
    const cor = mat.cor.map((x, i) => (i < 3 ? srgbParaLinear(Math.max(0, x)) : x));
    const m = new T.ShaderMaterial({
      uniforms: { mapa: { value: mat.mapa || null }, temMapa: { value: !!mat.mapa }, luzAlfa: { value: !!(mat.mapa && mat.mapa.userData.semAlfa && (mistura === 1 || mistura === 3)) },
        tinta: { value: new T.Vector4(...cor) }, mistura: { value: mistura }, corte: { value: mat.corte || 0.5 }, ...extras },
      vertexShader: sombreadorVertice, fragmentShader: SOMBREADOR_PIXEL,
      transparent: mistura !== 4 && mistura !== 3, depthWrite: mistura === 4 || mistura === 3, side: T.DoubleSide,
      blending: mistura === 2 ? T.MultiplyBlending : T.NormalBlending,
    });
    if (mistura === 0) { m.blending = T.CustomBlending; m.blendSrc = T.OneFactor; m.blendDst = T.OneFactor; if (mat.mistura === "subtrair") m.blendEquation = T.ReverseSubtractEquation; }
    if (mistura === 2) { m.blending = T.CustomBlending; m.blendSrc = T.DstColorFactor; m.blendDst = T.ZeroFactor; }
    return m;
  }

  // a cópia da tela para os vidros (uma por quadro e por renderizador: o "GrabPass" do Unity)
  const TELAS = new WeakMap();
  function pegarTela(renderer, u) {
    const T = window.THREE;
    // (no óculos a imagem é dos dois olhos, numa camada do próprio óculos: lá o vidro não aparece)
    if (!renderer || !renderer.copyFramebufferToTexture || (renderer.xr && renderer.xr.isPresenting)) { u.ligado.value = false; return; }
    let t = TELAS.get(renderer);
    if (!t) TELAS.set(renderer, (t = { tex: null, quadro: -1, alvo: null, tam: new T.Vector2() }));
    const alvo = renderer.getRenderTarget();
    if (alvo) t.tam.set(alvo.width, alvo.height); else renderer.getDrawingBufferSize(t.tam);
    const w = Math.max(1, Math.floor(t.tam.x)), h = Math.max(1, Math.floor(t.tam.y));
    if (!t.tex || t.tex.image.width !== w || t.tex.image.height !== h) { if (t.tex) t.tex.dispose(); t.tex = new T.FramebufferTexture(w, h); t.quadro = -1; }
    const quadro = renderer.info.render.frame;
    if (quadro !== t.quadro || alvo !== t.alvo) {
      try { renderer.copyFramebufferToTexture(t.tex); } catch (e) { u.ligado.value = false; return; }
      t.quadro = quadro; t.alvo = alvo;
    }
    u.tela.value = t.tex; u.telaTam.value.set(w, h); u.ligado.value = true;
  }
  function materialVidro(mat, extras) {
    const T = window.THREE;
    let mapa = mat.mapa || null;
    if (mapa && mat.normal) { mapa = mapa.clone(); mapa.colorSpace = T.NoColorSpace; mapa.needsUpdate = true; } // (o mapa de normal é dado, não cor)
    return new T.ShaderMaterial({
      uniforms: { mapa: { value: mapa }, temMapa: { value: !!mapa }, normal: { value: !!mat.normal }, tela: { value: null }, telaTam: { value: new T.Vector2(1, 1) },
        forca: { value: mat.forca || 0.03 }, ligado: { value: false }, ...extras },
      vertexShader: SOMBREADOR_VERTICE, fragmentShader: SOMBREADOR_VIDRO, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
    });
  }

  // as luzes das partículas (o módulo Lights): umas poucas luzes por cena, que ficam sempre lá (apagadas quando
  // ninguém usa) — trocar o número de luzes faria todos os materiais da cena recompilar
  const ehAparelhoFraco = () => /Android|iPhone|iPad|Quest|Mobile|OculusBrowser/i.test(navigator.userAgent || "");
  function luzesDaCena(cena) {
    if (!cena || !cena.isObject3D) return null;
    let l = cena.userData.luzesParticulas;
    if (!l) {
      const T = window.THREE, n = ehAparelhoFraco() ? 2 : 6;
      l = cena.userData.luzesParticulas = [];
      for (let k = 0; k < n; k++) {
        const luz = new T.PointLight(0xffffff, 0, 1, 2);
        luz.name = "luz de partícula"; luz.userData.daCompanhia = true; luz.userData.particula = true;
        cena.add(luz);
        l.push({ luz, dono: null });
      }
    }
    return l;
  }

  // ruído de valor em 3D, com oitavas (o módulo Noise: o Unity usa um ruído de Perlin; este é parecido e barato)
  const _hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
  function ruido3(x, y, z) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const l = (a, b, k) => a + (b - a) * k;
    const c = (dx, dy, dz) => _hash(xi + dx, yi + dy, zi + dz);
    return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
  }
  function ruidoOitavas(x, y, z, ru) {
    let soma = 0, amp = 1, f = 1, norma = 0;
    for (let o = 0; o < ru.oitavas; o++) { soma += ruido3(x * f, y * f, z * f) * amp; norma += amp; amp *= ru.multOitava; f *= ru.escalaOitava; }
    return norma ? soma / norma : 0;
  }
  const PONTOS_RASTRO = 24, RASTROS_MAX = 300, GRAU = Math.PI / 180;

  /** Números pseudoaleatórios (o mesmo efeito, o mesmo jeito, como o "random seed" do Unity). */
  function sorteador(semente) { let s = (semente >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }


  class Sistema {
    constructor(def, efeito, indice) {
      const T = window.THREE;
      this.def = def; this.efeito = efeito; this.indice = indice;
      this.no = new T.Object3D();
      this.no.name = def.nome || "sistema";
      this.no.position.fromArray(def.lugar.pos); this.no.quaternion.fromArray(def.lugar.rot); this.no.scale.fromArray(def.lugar.esc);
      this.n = 0;
      const max = Math.min(def.max, efeito.limite);
      this.max = max;
      // por partícula: posição, velocidade, idade, vida, tamanho inicial (3), giro, giro X, cor inicial (4), sorteios (4), velocidade "da vida" (3)
      this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3); this.idade = new Float32Array(max); this.vida = new Float32Array(max);
      this.tam = new Float32Array(max * 3); this.giro = new Float32Array(max * 2); this.cor = new Float32Array(max * 4); this.sorte = new Float32Array(max * 4);
      this.acumulado = 0; this.tempo = 0; this.emitindo = true; this.rajadaFeita = def.rajadas.map(() => 0);
      this.sortear = sorteador(efeito.semente + indice * 7919);
      this.ultimaPos = null;
      this.mundo = def.espaco === "mundo" || !!def.ehSub;
      this.atraso = avaliar(def.atraso, 0, this.sortear());
      this.nasc = new Float64Array(max); this.contador = 0; // a ordem de nascimento (as fitas ligam as partículas nessa ordem)
      this.sAgora = new Float32Array(max); this.cAgora = new Float32Array(max * 4); // o tamanho e a cor de agora (desenho, rastro, luzes)
      this.criarDesenho();
      this.criarRastro();
      // as luzes: pega emprestadas as da cena (as de partícula), até 3 por sistema
      if (def.luzes) {
        const livres = (luzesDaCena(efeito.cena) || []).filter((x) => !x.dono).slice(0, Math.min(3, def.luzes.max));
        for (const x of livres) x.dono = this;
        this.luzes = livres;
      }
    }
    criarDesenho() {
      const T = window.THREE, def = this.def, d = def.desenho;
      if (d.modo === "nenhum") return;
      if (!d.materiais[0] && def.rastro && d.materiais[1]) return; // (só o rastro tem material: as partículas não aparecem)
      const g = geometriaBase(d), max = this.max;
      this.aPos = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3); this.aVel = new T.InstancedBufferAttribute(new Float32Array(max * 3), 3);
      this.aCor = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.aTam = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4);
      this.aExtra = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2);
      for (const a of [this.aPos, this.aVel, this.aCor, this.aTam, this.aExtra]) a.setUsage(T.DynamicDrawUsage);
      g.setAttribute("iPos", this.aPos); g.setAttribute("iVel", this.aVel); g.setAttribute("iCor", this.aCor); g.setAttribute("iTam", this.aTam); g.setAttribute("iExtra", this.aExtra);
      g.instanceCount = 0;
      const mat = this.efeito.material(d.materiais[0]);
      const desenho = { modo: { value: { virado: 0, esticado: 1, horizontal: 2, vertical: 3, malha: 4 }[d.modo] ?? 0 }, comprimento: { value: d.comprimento || 2 }, escalaVel: { value: d.escalaVel || 0 },
        folha: { value: new T.Vector2(def.uv ? def.uv.x : 1, def.uv ? def.uv.y : 1) }, tamanhoMax: { value: d.modo === "virado" ? d.tamanhoMax || 0.5 : 0 } };
      const vidro = mat.mistura === "distorcer";
      this.material = vidro ? materialVidro(mat, desenho) : materialDe(mat, SOMBREADOR_VERTICE, desenho);
      this.malha = new T.Mesh(g, this.material);
      this.malha.frustumCulled = false;
      this.malha.renderOrder = vidro ? 60 : 10 + (d.ordem ? -Math.sign(d.ordem) : 0); // (o vidro por último: entorta também as outras partículas)
      if (vidro) { const u = this.material.uniforms; this.malha.onBeforeRender = (renderer) => pegarTela(renderer, u); }
      this.malha.name = "partículas: " + (def.nome || "");
      this.malha.userData.webc = { colide: false }; // (não é parede: a colisão e a luz calculada passam por ela)
      this.malha.userData.animado = true;
      // no espaço do mundo, as partículas ficam na cena (não andam com o objeto); no local, andam com ele
      (this.mundo ? this.efeito.cena : this.no).add(this.malha);
    }
    /** O rastro (Trails): um rastro atrás de cada partícula, ou uma fita ligando as partículas (modo Ribbon). */
    criarRastro() {
      const T = window.THREE, def = this.def, ra = def.rastro;
      if (!ra || def.desenho.modo === "nenhum" && !def.desenho.materiais[1]) return;
      const guid = def.desenho.materiais[1];
      if (!guid) return; // (o Unity não desenha rastro sem o material dele)
      this.rastro = ra;
      const nv = ra.fita ? (this.max + ra.fitas) * 2 : Math.min(this.max, RASTROS_MAX) * (PONTOS_RASTRO + 1) * 2;
      this.rv = nv;
      if (!ra.fita) { // os pontos de cada partícula (um anel: o mais velho em rh, quantos em rc)
        this.rp = new Float32Array(this.max * PONTOS_RASTRO * 3); this.rt = new Float32Array(this.max * PONTOS_RASTRO);
        this.rc = new Uint8Array(this.max); this.rh = new Uint8Array(this.max);
      }
      const g = new T.BufferGeometry();
      const at = (nome, k) => { const a = new T.BufferAttribute(new Float32Array(nv * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(nome, a); return a; };
      this.rPos = at("position", 3); this.rProx = at("prox", 3); this.rLado = at("lado", 1); this.rCor = at("cor", 4); this.rLarg = at("larg", 1); this.rUv = at("uv", 2);
      for (let v = 0; v < nv; v++) this.rLado.array[v] = v % 2 ? 1 : -1;
      const ind = new T.BufferAttribute(new Uint32Array(nv * 3), 1); ind.setUsage(T.DynamicDrawUsage); g.setIndex(ind);
      g.setDrawRange(0, 0);
      this.rMaterial = materialDe(this.efeito.material(guid), SOMBREADOR_RASTRO);
      this.rMalha = new T.Mesh(g, this.rMaterial);
      this.rMalha.frustumCulled = false; this.rMalha.renderOrder = 9;
      this.rMalha.name = "rastro: " + (def.nome || "");
      this.rMalha.userData.webc = { colide: false }; this.rMalha.userData.animado = true;
      (this.mundo ? this.efeito.cena : this.no).add(this.rMalha);
    }
    /** Cria uma partícula na posição (já no espaço da simulação) com a velocidade dada. */
    nascer(px, py, pz, vx, vy, vz, tSis) {
      if (this.n >= this.max) return -1;
      const def = this.def, i = this.n++, r = this.sortear, s = this.sorte;
      for (let k = 0; k < 4; k++) s[i * 4 + k] = r();
      this.pos[i * 3] = px; this.pos[i * 3 + 1] = py; this.pos[i * 3 + 2] = pz;
      this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
      this.idade[i] = 0;
      this.nasc[i] = ++this.contador;
      if (this.rc) { this.rc[i] = 0; this.rh[i] = 0; }
      this.vida[i] = Math.max(0.01, avaliar(def.vida, tSis, r()));
      // a escala do objeto: na "hierarquia" a dele e a dos pais, no "local" só a dele (o desenho virado não pega a da matriz)
      const k = this.escalaAgora || 1;
      if (k !== 1 && this.mundo) { this.vel[i * 3] *= k; this.vel[i * 3 + 1] *= k; this.vel[i * 3 + 2] *= k; }
      const t0 = avaliar(def.tamanho, tSis, r()) * k;
      this.tam[i * 3] = t0; this.tam[i * 3 + 1] = def.tamanhoY ? avaliar(def.tamanhoY, tSis, r()) * k : t0; this.tam[i * 3 + 2] = def.tamanhoZ ? avaliar(def.tamanhoZ, tSis, r()) * k : t0;
      let g = avaliar(def.giro, tSis, r());
      if (def.giroAleatorio && r() < def.giroAleatorio * 0.5) g = -g;
      this.giro[i * 2] = -g; this.giro[i * 2 + 1] = def.giroX ? avaliar(def.giroX, tSis, r()) : 0;
      const c = corNo(def.cor, tSis, r(), _c1);
      this.cor[i * 4] = c[0]; this.cor[i * 4 + 1] = c[1]; this.cor[i * 4 + 2] = c[2]; this.cor[i * 4 + 3] = c[3];
      return i;
    }
    /** Onde e para onde nasce uma partícula (pela Forma), no espaço do objeto do Unity → já na mão direita. */
    pontoDaForma(saidaP, saidaD) {
      const f = this.def.forma, r = this.sortear;
      let x = 0, y = 0, z = 0, dx = 0, dy = 0, dz = 1;
      if (f) {
        const raio = f.raio, esp = f.espessura, arco = (f.arco / 360) * Math.PI * 2;
        const raioSorteado = () => raio * (f.casca ? 1 : 1 - esp * (1 - Math.cbrt(r())));
        switch (f.tipo) {
          case "esfera": case "meiaEsfera": {
            const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
            dx = s * Math.cos(a); dy = s * Math.sin(a); dz = u;
            if (f.tipo === "meiaEsfera") dz = Math.abs(dz);
            const rr = raioSorteado(); x = dx * rr; y = dy * rr; z = dz * rr;
            break;
          }
          case "cone": case "coneVolume": {
            const a = r() * arco, rr = raio * (f.casca ? 1 : 1 - esp * (1 - Math.sqrt(r()))), ang = (Math.min(89.9, f.angulo) * Math.PI) / 180;
            const bx = Math.cos(a), by = Math.sin(a);
            x = bx * rr; y = by * rr; z = 0;
            // a direção abre com o ângulo, mais aberta na borda
            const k = raio > 0 ? rr / raio : 1, inc = Math.tan(ang) * k;
            dx = bx * inc; dy = by * inc; dz = 1;
            const n = Math.hypot(dx, dy, dz); dx /= n; dy /= n; dz /= n;
            if (f.tipo === "coneVolume") { const L = r() * f.comprimento; x += dx * L; y += dy * L; z += dz * L; }
            break;
          }
          case "caixa": {
            const [sx, sy, sz] = f.caixa;
            x = (r() - 0.5) * sx; y = (r() - 0.5) * sy; z = (r() - 0.5) * sz;
            dx = 0; dy = 0; dz = 1;
            break;
          }
          case "circulo": {
            const a = r() * arco, rr = raioSorteado();
            x = Math.cos(a) * rr; y = Math.sin(a) * rr; z = 0;
            dx = Math.cos(a); dy = Math.sin(a); dz = 0;
            break;
          }
          case "borda": { x = (r() - 0.5) * 2 * raio; dx = 0; dy = 1; dz = 0; break; }
        }
        if (f.esferica > 0) { const n = Math.hypot(x, y, z) || 1; dx += (x / n - dx) * f.esferica; dy += (y / n - dy) * f.esferica; dz += (z / n - dz) * f.esferica; }
        if (f.dirAleatoria > 0) { const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u); dx += (s * Math.cos(a) - dx) * f.dirAleatoria; dy += (s * Math.sin(a) - dy) * f.dirAleatoria; dz += (u - dz) * f.dirAleatoria; }
        const n = Math.hypot(dx, dy, dz) || 1; dx /= n; dy /= n; dz /= n;
        // o lugar da forma (posição, giro e tamanho do módulo)
        if (f.rot[0] || f.rot[1] || f.rot[2] || f.caixa[0] !== 1 || f.caixa[1] !== 1 || f.caixa[2] !== 1 || f.pos[0] || f.pos[1] || f.pos[2]) {
          const T = window.THREE, e = this._e || (this._e = new T.Euler()), q = this._q || (this._q = new T.Quaternion()), v = this._v || (this._v = new T.Vector3()), w = this._w || (this._w = new T.Vector3());
          e.set((f.rot[0] * Math.PI) / 180, (f.rot[1] * Math.PI) / 180, (f.rot[2] * Math.PI) / 180, "YXZ"); // (o Unity gira Z, X, Y)
          q.setFromEuler(e);
          if (f.tipo !== "caixa") v.set(x * f.caixa[0], y * f.caixa[1], z * f.caixa[2]); else v.set(x, y, z);
          v.applyQuaternion(q); w.set(dx, dy, dz).applyQuaternion(q);
          x = v.x + f.pos[0]; y = v.y + f.pos[1]; z = v.z + f.pos[2]; dx = w.x; dy = w.y; dz = w.z;
        }
      }
      // mão esquerda → direita
      saidaP[0] = -x; saidaP[1] = y; saidaP[2] = z;
      saidaD[0] = -dx; saidaD[1] = dy; saidaD[2] = dz;
    }
    /** Emite n partículas pela forma (no espaço da simulação). */
    emitir(n, tSis, origem = null) {
      const T = window.THREE, p = this._p || (this._p = [0, 0, 0]), d = this._d || (this._d = [0, 0, 0]);
      const mw = this.no.matrixWorld, v = this._vv || (this._vv = new T.Vector3()), dv = this._dv || (this._dv = new T.Vector3());
      for (let k = 0; k < n; k++) {
        this.pontoDaForma(p, d);
        const vel = avaliar(this.def.velocidade, tSis, this.sortear());
        if (origem) { // um sub-emissor: nasce onde a mãe estava (no mundo)
          dv.set(d[0], d[1], d[2]).transformDirection(mw);
          this.nascer(origem[0], origem[1], origem[2], dv.x * vel, dv.y * vel, dv.z * vel, tSis);
          continue;
        }
        if (this.mundo) {
          v.set(p[0], p[1], p[2]).applyMatrix4(mw);
          dv.set(d[0], d[1], d[2]).transformDirection(mw);
          this.nascer(v.x, v.y, v.z, dv.x * vel, dv.y * vel, dv.z * vel, tSis);
        } else this.nascer(p[0], p[1], p[2], d[0] * vel, d[1] * vel, d[2] * vel, tSis);
      }
    }
    morrer(i) {
      const ult = --this.n;
      if (i === ult) return;
      const cp = (a, k) => { for (let j = 0; j < k; j++) a[i * k + j] = a[ult * k + j]; };
      cp(this.pos, 3); cp(this.vel, 3); cp(this.tam, 3); cp(this.giro, 2); cp(this.cor, 4); cp(this.sorte, 4);
      this.idade[i] = this.idade[ult]; this.vida[i] = this.vida[ult]; this.nasc[i] = this.nasc[ult];
      if (this.rc) { this.rc[i] = this.rc[ult]; this.rh[i] = this.rh[ult]; this.rp.copyWithin(i * PONTOS_RASTRO * 3, ult * PONTOS_RASTRO * 3, (ult + 1) * PONTOS_RASTRO * 3); this.rt.copyWithin(i * PONTOS_RASTRO, ult * PONTOS_RASTRO, (ult + 1) * PONTOS_RASTRO); }
    }
    /** Os sub-emissores de um tipo, numa posição do mundo. */
    disparar(tipo, x, y, z, mw) {
      const subs = this.def.subs; if (!subs) return;
      for (const se of subs) {
        if (se.tipo !== tipo || (se.prob < 1 && this.sortear() > se.prob)) continue;
        const alvo = this.efeito.sistemas[se.alvo]; if (!alvo || alvo === this) continue;
        let px = x, py = y, pz = z;
        if (!this.mundo && mw) { const v = this._sv || (this._sv = new window.THREE.Vector3()); v.set(x, y, z).applyMatrix4(mw); px = v.x; py = v.y; pz = v.z; }
        let n = 0;
        let chance = false;
        for (const b of alvo.def.rajadas) { if (b.prob < 1) chance = true; if (b.prob >= 1 || alvo.sortear() < b.prob) n += Math.round(avaliar(b.n, 0, alvo.sortear())); }
        if (!n && !chance) n = Math.max(1, Math.round(avaliar(alvo.def.taxa, 0, 0) * 0.05));
        if (!n) continue;
        alvo.emitir(n, 0, [px, py, pz]);
      }
    }
    /** Anda dt segundos. */
    atualizar(dt, ctx) {
      const def = this.def, T = window.THREE;
      dt *= def.velocidadeSim;
      if (def.escala === "hierarquia") { const e = this.no.matrixWorld.elements; this.escalaAgora = (Math.hypot(e[0], e[1], e[2]) + Math.hypot(e[4], e[5], e[6]) + Math.hypot(e[8], e[9], e[10])) / 3; }
      else if (def.escala === "local") { const l = def.lugar.esc; this.escalaAgora = (Math.abs(l[0]) + Math.abs(l[1]) + Math.abs(l[2])) / 3; }
      else this.escalaAgora = 1;
      // ── emissão (os sub-emissores só emitem quando a mãe manda)
      if (!def.ehSub && this.efeito.emitindo && this.emitindo) {
        if (this.atraso > 0) this.atraso -= dt;
        else {
          const antes = this.tempo;
          this.tempo += dt;
          if (this.tempo >= def.duracao) {
            if (def.repetir) { this.tempo -= def.duracao; this.rajadaFeita = def.rajadas.map(() => 0); }
            else { this.emitindo = false; this.tempo = def.duracao; }
          }
          const tSis = this.tempo / def.duracao;
          const taxa = avaliar(def.taxa, tSis, this.sortear()) * (this.efeito.forcaEmissao ?? 1);
          this.acumulado += taxa * dt;
          // por distância (o objeto andou)
          if (def.porDistancia.k) {
            const pw = this._pw || (this._pw = new T.Vector3());
            pw.setFromMatrixPosition(this.no.matrixWorld);
            if (this.ultimaPos) this.acumulado += pw.distanceTo(this.ultimaPos) * avaliar(def.porDistancia, tSis, this.sortear());
            (this.ultimaPos || (this.ultimaPos = new T.Vector3())).copy(pw);
          }
          const n = Math.floor(this.acumulado);
          if (n > 0) { this.acumulado -= n; this.emitir(Math.min(n, this.max), tSis); }
          // rajadas
          def.rajadas.forEach((b, k) => {
            const ciclos = b.ciclos || Infinity;
            while (this.rajadaFeita[k] < ciclos) {
              const quando = b.t + this.rajadaFeita[k] * b.intervalo;
              if (quando > this.tempo && !(this.tempo < antes)) break;
              if (quando > def.duracao) { this.rajadaFeita[k] = ciclos; break; }
              this.rajadaFeita[k]++;
              if (b.prob >= 1 || this.sortear() < b.prob) this.emitir(Math.round(avaliar(b.n, tSis, this.sortear())), tSis);
              if (ciclos === Infinity && this.rajadaFeita[k] > 1000) break;
            }
          });
        }
      }
      // ── as partículas
      const mw = this.no.matrixWorld;
      // gravidade e forças no espaço da simulação
      const g = this._g || (this._g = new T.Vector3()), inv = this._inv || (this._inv = new T.Quaternion()), qw = this._qw || (this._qw = new T.Quaternion());
      const tSisAgora = this.tempo / def.duracao;
      const gm = avaliar(def.gravidade, tSisAgora, 0.5);
      g.set(0, -GRAVIDADE * gm, 0);
      this.no.getWorldQuaternion(qw); inv.copy(qw).invert(); // (do mundo para o espaço do objeto)
      if (!this.mundo) { g.applyQuaternion(inv); const e = this.no.getWorldScale(this._es || (this._es = new T.Vector3())); g.divide(e); }
      const escala = 1;
      const tamMundo = (this._tw || (this._tw = new T.Vector3()));
      this.no.getWorldScale(tamMundo);
      const kTam = (Math.abs(tamMundo.x) + Math.abs(tamMundo.y) + Math.abs(tamMundo.z)) / 3;
      const vv = def.velocidadeVida, fo = def.forca, li = def.limite, ru = def.ruido, co = def.colisao, tv = def.tamanhoVida;
      const temSubNascer = def.subs && def.subs.some((x) => x.tipo === "nascer");
      const centro = (this._centro || (this._centro = new T.Vector3())); // o centro do sistema no espaço da simulação (para o orbital e o radial)
      if (this.mundo) centro.setFromMatrixPosition(mw); else centro.set(0, 0, 0);
      const local = this._lv || (this._lv = new T.Vector3());
      const corV = _c2;
      let i = 0;
      while (i < this.n) {
        const vida = this.vida[i];
        this.idade[i] += dt;
        if (this.idade[i] >= vida) { this.disparar("morte", this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2], mw); this.morrer(i); continue; }
        const t = this.idade[i] / vida, r0 = this.sorte[i * 4], r1 = this.sorte[i * 4 + 1], r2 = this.sorte[i * 4 + 2], r3 = this.sorte[i * 4 + 3];
        const j = i * 3;
        let vx = this.vel[j], vy = this.vel[j + 1], vz = this.vel[j + 2];
        vx += g.x * dt; vy += g.y * dt; vz += g.z * dt;
        if (fo) {
          let fx = -avaliar(fo.x, t, r0), fy = avaliar(fo.y, t, r1), fz = avaliar(fo.z, t, r2);
          if (fo.mundo !== this.mundo) { local.set(fx, fy, fz); if (fo.mundo) local.applyQuaternion(inv); else local.applyQuaternion(qw); fx = local.x; fy = local.y; fz = local.z; }
          vx += fx * dt; vy += fy * dt; vz += fz * dt;
        }
        if (li) {
          const vel = Math.hypot(vx, vy, vz), lim = avaliar(li.mag, t, r3);
          if (vel > lim && vel > 0) { const k = 1 - li.amortecer * (1 - lim / vel); vx *= k; vy *= k; vz *= k; }
          const arr = avaliar(li.arrasto, t, r3);
          if (arr) { const k = Math.max(0, 1 - arr * dt); vx *= k; vy *= k; vz *= k; }
        }
        this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz;
        // a velocidade "da vida" soma sem acumular
        let ax = 0, ay = 0, az = 0;
        if (vv) {
          ax = -avaliar(vv.x, t, r0); ay = avaliar(vv.y, t, r1); az = avaliar(vv.z, t, r2);
          if (vv.mundo !== this.mundo && (ax || ay || az)) { local.set(ax, ay, az); if (vv.mundo) local.applyQuaternion(inv); else local.applyQuaternion(qw); ax = local.x; ay = local.y; az = local.z; }
          // orbital (gira em volta do centro do sistema, em radianos por segundo) e radial (afasta ou aproxima do centro)
          if (vv.orbital || vv.radial) {
            const wx = vv.orbital ? avaliar(vv.orbital[0], t, r0) : 0, wy = vv.orbital ? -avaliar(vv.orbital[1], t, r1) : 0, wz = vv.orbital ? -avaliar(vv.orbital[2], t, r2) : 0; // (mão esquerda → direita)
            const rr = vv.radial ? avaliar(vv.radial, t, r3) : 0;
            if (wx || wy || wz || rr) {
              const px = this.pos[j] - centro.x, py = this.pos[j + 1] - centro.y, pz = this.pos[j + 2] - centro.z;
              ax += wy * pz - wz * py; ay += wz * px - wx * pz; az += wx * py - wy * px;
              if (rr) { const d = Math.hypot(px, py, pz); if (d > 1e-6) { ax += (px / d) * rr; ay += (py / d) * rr; az += (pz / d) * rr; } }
            }
          }
          const mult = avaliar(vv.mult, t, r3);
          if (mult !== 1) { vx *= mult; vy *= mult; vz *= mult; }
        }
        if (ru) {
          // o campo de ruído no lugar da partícula, rolando com o tempo; a força (por eixo, se separados) vezes o "quanto mexe a posição"
          const fx = avaliar(ru.forca, t, r0), fy = ru.forcaY ? avaliar(ru.forcaY, t, r0) : fx, fz = ru.forcaZ ? avaliar(ru.forcaZ, t, r0) : fx;
          const rolar = this.efeito.relogio * avaliar(ru.rolar, t, 0), fr = ru.freq;
          const px = this.pos[j] * fr + rolar, py = this.pos[j + 1] * fr, pz = this.pos[j + 2] * fr;
          const kp = avaliar(ru.posicao, t, r2) * (ru.amortecer ? 1 / Math.max(0.05, fr) : 1);
          if (kp) { ax -= ruidoOitavas(px, py, pz, ru) * fx * kp; ay += ruidoOitavas(py + 31.4, pz, px + 17.1, ru) * fy * kp; az += ruidoOitavas(pz + 47.9, px + 5.3, py, ru) * fz * kp; }
          const kg = avaliar(ru.giro, t, r2);
          if (kg) this.giro[i * 2] -= ruidoOitavas(px + 11.7, py + 3.3, pz + 23.5, ru) * kg * GRAU * Math.max(Math.abs(fx), Math.abs(fy), Math.abs(fz)) * dt;
        }
        let nx = this.pos[j] + (vx + ax) * dt * escala, ny = this.pos[j + 1] + (vy + ay) * dt * escala, nz = this.pos[j + 2] + (vz + az) * dt * escala;
        // colisão com o chão (e os planos do prefab)
        if (co && ctx && ctx.chao) {
          let wy = ny, wx = nx, wz = nz;
          if (!this.mundo) { local.set(nx, ny, nz).applyMatrix4(mw); wx = local.x; wy = local.y; wz = local.z; }
          const chao = ctx.chao(wx, wy, wz), raio = co.raio * 0.5 * this.tam[j] * kTam * 0.5;
          const vyMundo = this.mundo ? this.vel[j + 1] : local.set(this.vel[j], this.vel[j + 1], this.vel[j + 2]).applyQuaternion(qw).y;
          if (chao !== null && wy - raio < chao && vyMundo <= 0.0001) {
            const q = avaliar(co.quique, t, r0), a = avaliar(co.amortecer, t, r1);
            if (this.mundo) {
              ny = chao + raio;
              this.vel[j + 1] = -this.vel[j + 1] * q; this.vel[j] *= 1 - a; this.vel[j + 2] *= 1 - a;
            } else { // no espaço local: inverte a velocidade no mundo e volta
              local.set(this.vel[j], this.vel[j + 1], this.vel[j + 2]).applyQuaternion(qw);
              local.y = -local.y * q; local.x *= 1 - a; local.z *= 1 - a;
              local.applyQuaternion(inv);
              this.vel[j] = local.x; this.vel[j + 1] = local.y; this.vel[j + 2] = local.z;
              local.set(wx, chao + raio, wz).applyMatrix4((this._minv || (this._minv = new T.Matrix4())).copy(mw).invert());
              nx = local.x; ny = local.y; nz = local.z;
            }
            this.idade[i] += avaliar(co.perdaVida, t, r2) * vida;
            this.disparar("colisao", nx, ny, nz, mw);
            if (Math.hypot(this.vel[j], this.vel[j + 1], this.vel[j + 2]) < co.velMin) { this.morrer(i); continue; }
          }
        }
        this.pos[j] = nx; this.pos[j + 1] = ny; this.pos[j + 2] = nz;
        if (this.rc && r3 < this.rastro.proporcao) this.pontoDoRastro(i, nx, ny, nz, vida);
        if (def.giroVida) this.giro[i * 2] -= avaliar(def.giroVida, t, r1) * dt;
        if (temSubNascer) {
          // os filhos que acompanham a partícula (rastros de faíscas, fogos): emitem pela taxa deles a cada quadro
          for (const se of def.subs) if (se.tipo === "nascer") {
            const alvo = this.efeito.sistemas[se.alvo]; if (!alvo) continue;
            alvo._accFilho = (alvo._accFilho || 0) + avaliar(alvo.def.taxa, t, 0.5) * dt;
            if (alvo._accFilho >= 1) {
              const k = Math.floor(alvo._accFilho); alvo._accFilho -= k;
              let px = nx, py = ny, pz = nz;
              if (!this.mundo) { local.set(nx, ny, nz).applyMatrix4(mw); px = local.x; py = local.y; pz = local.z; }
              alvo.emitir(Math.min(k, 8), t, [px, py, pz]);
            }
          }
        }
        i++;
      }
      // ── a cor e o tamanho de agora (para o desenho, os rastros e as luzes)
      const temLuzes = this.luzes && this.luzes.length;
      if (!this.malha && !this.rMalha && !temLuzes) return;
      const temMalha = !!this.malha;
      const P = temMalha ? this.aPos.array : null, V = temMalha ? this.aVel.array : null, Cc = temMalha ? this.aCor.array : null, S = temMalha ? this.aTam.array : null, X = temMalha ? this.aExtra.array : null, uv = def.uv;
      const quadros = uv ? uv.x * uv.y : 1;
      const ruTam = ru && (ru.tamanho.k || ru.tamanho.n || ru.tamanho.m === 1 || ru.tamanho.m === 2) ? ru : null;
      for (let k = 0; k < this.n; k++) {
        const j = k * 3, t = this.idade[k] / this.vida[k], r0 = this.sorte[k * 4], r1 = this.sorte[k * 4 + 1];
        let sx = this.tam[j], sy = this.tam[j + 1], sz = this.tam[j + 2];
        if (tv) { const a = avaliar(tv.x, t, r0); sx *= a; sy *= tv.y ? avaliar(tv.y, t, r0) : a; sz *= tv.z ? avaliar(tv.z, t, r0) : a; }
        if (ruTam) { const a = 1 + ruidoOitavas(this.pos[j] * ruTam.freq + 71.3, this.pos[j + 1] * ruTam.freq, this.pos[j + 2] * ruTam.freq + this.efeito.relogio, ruTam) * avaliar(ruTam.tamanho, t, r1); sx *= a; sy *= a; sz *= a; }
        const kk = this.mundo ? kTam : 1;
        const c = this.cor;
        let cr = c[k * 4], cg = c[k * 4 + 1], cb = c[k * 4 + 2], ca = c[k * 4 + 3];
        if (def.corVida) { corNo(def.corVida, t, r1, corV); cr *= corV[0]; cg *= corV[1]; cb *= corV[2]; ca *= corV[3]; }
        this.sAgora[k] = sx * kk; this.cAgora[k * 4] = cr; this.cAgora[k * 4 + 1] = cg; this.cAgora[k * 4 + 2] = cb; this.cAgora[k * 4 + 3] = ca;
        if (!temMalha) continue;
        P[j] = this.pos[j]; P[j + 1] = this.pos[j + 1]; P[j + 2] = this.pos[j + 2];
        V[j] = this.vel[j]; V[j + 1] = this.vel[j + 1]; V[j + 2] = this.vel[j + 2];
        S[k * 4] = sx * kk; S[k * 4 + 1] = sy * kk; S[k * 4 + 2] = sz * kk; S[k * 4 + 3] = this.giro[k * 2];
        Cc[k * 4] = srgbParaLinear(Math.max(0, cr)); Cc[k * 4 + 1] = srgbParaLinear(Math.max(0, cg)); Cc[k * 4 + 2] = srgbParaLinear(Math.max(0, cb)); Cc[k * 4 + 3] = ca;
        X[k * 2] = this.giro[k * 2 + 1];
        if (uv) {
          let f = avaliar(uv.quadro, t, r0) * quadros;
          f = Math.floor((f * uv.ciclos) % quadros);
          if (uv.linha) { const linha = uv.linhaAleatoria ? Math.floor(r1 * uv.y) : uv.linhaFixa; f = linha * uv.x + Math.floor(avaliar(uv.quadro, t, r0) * uv.ciclos * uv.x) % uv.x; }
          X[k * 2 + 1] = Math.max(0, Math.min(quadros - 1, f));
        } else X[k * 2 + 1] = 0;
      }
      if (temMalha) {
        for (const a of [this.aPos, this.aVel, this.aCor, this.aTam, this.aExtra]) { a.clearUpdateRanges ? (a.clearUpdateRanges(), a.addUpdateRange(0, this.n * a.itemSize)) : null; a.needsUpdate = true; }
        this.malha.geometry.instanceCount = this.n;
      }
      if (this.rMalha) this.desenharRastro();
      if (temLuzes) this.acenderLuzes(mw);
    }
    /** Guarda um ponto do rastro da partícula i (quando ela andou o bastante) e esquece os mais velhos que a vida do rastro. */
    pontoDoRastro(i, x, y, z, vida) {
      const ra = this.rastro, N = PONTOS_RASTRO, agora = this.efeito.relogio, base = i * N;
      let o = this.rh[i], c = this.rc[i];
      const vidaR = avaliar(ra.vida, 0, this.sorte[i * 4]) * vida * (ra.tamVida ? Math.max(0.05, this.sAgora[i] || this.tam[i * 3]) : 1);
      while (c > 0 && agora - this.rt[base + o] > vidaR) { o = (o + 1) % N; c--; }
      let novo = c === 0;
      if (!novo) {
        const u = (base + ((o + c - 1) % N)) * 3, dx = x - this.rp[u], dy = y - this.rp[u + 1], dz = z - this.rp[u + 2];
        novo = dx * dx + dy * dy + dz * dz >= ra.distMin * ra.distMin;
      }
      if (novo) {
        let slot;
        if (c < N) { slot = (o + c) % N; c++; } else { slot = o; o = (o + 1) % N; }
        this.rp[(base + slot) * 3] = x; this.rp[(base + slot) * 3 + 1] = y; this.rp[(base + slot) * 3 + 2] = z; this.rt[base + slot] = agora;
      }
      this.rh[i] = o; this.rc[i] = c;
    }
    /** Monta a fita do rastro: cada ponto vira dois vértices (os lados), do rabo (mais velho) até a partícula. */
    desenharRastro() {
      const ra = this.rastro, Pp = this.rPos.array, Pr = this.rProx.array, Co = this.rCor.array, La = this.rLarg.array, Uv = this.rUv.array, Ix = this.rMalha.geometry.index.array;
      const lin = srgbParaLinear, corT = _c1, corL = this._corL || (this._corL = [0, 0, 0, 0]);
      let v = 0, q = 0;
      const pts = this._pts || (this._pts = []), quem = this._quem || (this._quem = []); // os pontos de uma fita: [x, y, z] e de qual partícula
      const fita = (n) => {
        if (n < 2 || v + n * 2 > this.rv) return;
        // o comprimento (para a textura esticada ou repetida)
        let total = 0; const dist = this._dist || (this._dist = []);
        dist[n - 1] = 0;
        for (let k = n - 2; k >= 0; k--) { const a = pts[k], b = pts[k + 1]; total += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); dist[k] = total; }
        for (let k = 0; k < n; k++) {
          const p = pts[k], i = quem[k];
          const fr = n > 1 ? (n - 1 - k) / (n - 1) : 0; // 0 na partícula, 1 no fim do rastro
          const u = ra.textura === 0 ? (total > 0 ? dist[k] / total : fr) : ra.textura === 1 ? dist[k] * ra.escalaTextura : ra.textura === 2 ? fr : n - 1 - k;
          const prox = k < n - 1 ? pts[k + 1] : null, ant = k > 0 ? pts[k - 1] : p;
          const larg = avaliar(ra.largura, fr, 0.5) * (ra.tamLargura ? this.sAgora[i] : 1);
          let cr = 1, cg = 1, cb = 1, ca = 1;
          if (ra.herdaCor) { cr = this.cAgora[i * 4]; cg = this.cAgora[i * 4 + 1]; cb = this.cAgora[i * 4 + 2]; ca = this.cAgora[i * 4 + 3]; }
          corNo(ra.corVida, this.idade[i] / this.vida[i], this.sorte[i * 4 + 1], corL); corNo(ra.corRastro, fr, 0.5, corT);
          cr *= corL[0] * corT[0]; cg *= corL[1] * corT[1]; cb *= corL[2] * corT[2]; ca *= corL[3] * corT[3];
          for (let lado = 0; lado < 2; lado++, v++) {
            Pp[v * 3] = p[0]; Pp[v * 3 + 1] = p[1]; Pp[v * 3 + 2] = p[2];
            if (prox) { Pr[v * 3] = prox[0]; Pr[v * 3 + 1] = prox[1]; Pr[v * 3 + 2] = prox[2]; }
            else { Pr[v * 3] = 2 * p[0] - ant[0]; Pr[v * 3 + 1] = 2 * p[1] - ant[1]; Pr[v * 3 + 2] = 2 * p[2] - ant[2]; }
            Co[v * 4] = lin(Math.max(0, cr)); Co[v * 4 + 1] = lin(Math.max(0, cg)); Co[v * 4 + 2] = lin(Math.max(0, cb)); Co[v * 4 + 3] = ca;
            La[v] = larg; Uv[v * 2] = u; Uv[v * 2 + 1] = lado;
          }
          if (k < n - 1) { const b = v - 2; Ix[q++] = b; Ix[q++] = b + 1; Ix[q++] = b + 2; Ix[q++] = b + 1; Ix[q++] = b + 3; Ix[q++] = b + 2; }
        }
      };
      const ponto = (k, x, y, z, i) => { const a = pts[k] || (pts[k] = [0, 0, 0]); a[0] = x; a[1] = y; a[2] = z; quem[k] = i; };
      if (ra.fita) {
        // as partículas em fila, pela ordem em que nasceram (várias fitas: uma a cada "fitas" partículas)
        const ordem = this._ordem || (this._ordem = []);
        ordem.length = 0;
        for (let i = 0; i < this.n; i++) ordem.push(i);
        ordem.sort((a, b) => this.nasc[a] - this.nasc[b]);
        for (let f = 0; f < ra.fitas; f++) {
          let n = 0;
          for (const i of ordem) if (ra.fitas === 1 || this.nasc[i] % ra.fitas === f) ponto(n++, this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2], i);
          fita(n);
        }
      } else {
        const N = PONTOS_RASTRO;
        for (let i = 0, feitos = 0; i < this.n && feitos < RASTROS_MAX; i++) {
          const c = this.rc[i]; if (!c) continue;
          feitos++;
          const o = this.rh[i], base = i * N;
          let n = 0;
          for (let k = 0; k < c; k++) { const u = (base + ((o + k) % N)) * 3; ponto(n++, this.rp[u], this.rp[u + 1], this.rp[u + 2], i); }
          const x = this.pos[i * 3], y = this.pos[i * 3 + 1], z = this.pos[i * 3 + 2], ul = pts[n - 1];
          if (Math.hypot(x - ul[0], y - ul[1], z - ul[2]) > 1e-5) ponto(n++, x, y, z, i); // e a partícula, na ponta
          fita(n);
        }
      }
      for (const a of [this.rPos, this.rProx, this.rCor, this.rLarg, this.rUv]) { a.clearUpdateRanges ? (a.clearUpdateRanges(), a.addUpdateRange(0, v * a.itemSize)) : null; a.needsUpdate = true; }
      const ind = this.rMalha.geometry.index; ind.clearUpdateRanges ? (ind.clearUpdateRanges(), ind.addUpdateRange(0, q)) : null; ind.needsUpdate = true;
      this.rMalha.geometry.setDrawRange(0, q);
      this.rastrosFeitos = q / 6;
    }
    /** As luzes do módulo Lights: nas partículas escolhidas (pela proporção), com a cor e o tamanho delas. */
    acenderLuzes(mw) {
      const L = this.def.luzes, base = L.luz, v = this._lp || (this._lp = new window.THREE.Vector3());
      const lim = L.aleatoria ? Infinity : Math.ceil(this.n * L.proporcao);
      let k = 0;
      for (let i = 0; i < this.n && k < this.luzes.length; i++) {
        if (L.aleatoria ? this.sorte[i * 4 + 2] >= L.proporcao : i >= lim) continue;
        const luz = this.luzes[k++].luz, t = this.idade[i] / this.vida[i], r = this.sorte[i * 4 + 3];
        v.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
        if (!this.mundo) v.applyMatrix4(mw);
        luz.position.copy(v);
        const pc = L.usaCor ? this.cAgora.subarray(i * 4, i * 4 + 4) : null;
        luz.color.setRGB(srgbParaLinear(base.cor[0] * (pc ? pc[0] : 1)), srgbParaLinear(base.cor[1] * (pc ? pc[1] : 1)), srgbParaLinear(base.cor[2] * (pc ? pc[2] : 1)));
        luz.intensity = Math.max(0, base.intensidade * avaliar(L.intensidade, t, r) * (L.alfaIntensidade ? this.cAgora[i * 4 + 3] : 1));
        luz.distance = Math.max(0.01, base.alcance * avaliar(L.alcance, t, r) * (L.tamAlcance ? this.sAgora[i] : 1));
      }
      for (; k < this.luzes.length; k++) this.luzes[k].luz.intensity = 0;
    }
    descartar() {
      if (this.malha) { this.malha.removeFromParent(); this.malha.geometry.dispose(); this.material.dispose(); }
      if (this.rMalha) { this.rMalha.removeFromParent(); this.rMalha.geometry.dispose(); this.rMaterial.dispose(); }
      if (this.luzes) { for (const x of this.luzes) { x.dono = null; x.luz.intensity = 0; } this.luzes = null; }
      this.no.removeFromParent();
    }
  }

  /**
   * Um efeito vivo: os sistemas montados na hierarquia (como no prefab), presos a um objeto do three.js.
   * new Efeito(def, {cena, texturas: Map chave → Texture, materiais: Map guid → {mistura, cor, textura}, limite, semente})
   *   .raiz (Object3D: ponha onde o efeito fica) · .atualizar(dt, {chao(x,y,z) → altura | null}) · .ligar(sim) ·
   *   .parar() (para de emitir; as que existem terminam) · .vivas · .descartar()
   */
  /** Os efeitos guardados antes do ruído de verdade e das luzes (o formato antigo): completa ou tira o que falta. */
  function atualizarDef(s) {
    if (s.ruido && s.ruido.oitavas === undefined) s.ruido = { ...s.ruido, forcaY: null, forcaZ: null, freq: Math.max(0.0001, s.ruido.freq || 0.5), oitavas: 1, multOitava: 0.5, escalaOitava: 2, posicao: { m: 0, k: 1 }, giro: { m: 0, k: 0 }, tamanho: { m: 0, k: 0 } };
    if (s.luzes && (!s.luzes.luz || typeof s.luzes.luz !== "object")) delete s.luzes;
    return s;
  }

  class Efeito {
    constructor(def, { cena, texturas = new Map(), materiais = {}, limite = 4000, semente = 12345 } = {}) {
      const T = window.THREE;
      this.def = def; this.cena = cena; this.texturas = texturas; this.materiais = materiais; this.limite = limite; this.semente = semente;
      this.raiz = new T.Group();
      this.raiz.name = "efeito: " + (def.nome || "");
      this.emitindo = true; this.relogio = 0; this.forcaEmissao = 1;
      this._materiais = new Map();
      // o total de partículas fica num teto (para não travar no celular e no óculos)
      const soma = def.sistemas.reduce((a, s) => a + s.max, 0) || 1;
      const fator = Math.min(1, limite / soma);
      this.sistemas = def.sistemas.map((s, i) => new Sistema(atualizarDef({ ...s, max: Math.max(Math.min(8, s.max), Math.floor(s.max * fator)) }), this, i));
      this.sistemas.forEach((s, i) => { const pai = def.sistemas[i].pai; (pai >= 0 ? this.sistemas[pai].no : this.raiz).add(s.no); s.no.visible = def.sistemas[i].ativo !== false; });
      this.raiz.updateMatrixWorld(true);
      // pré-aquecer: anda uma duração antes de aparecer
      this.raiz.updateMatrixWorld();
      if (def.sistemas.some((s) => s.preaquecer)) for (const s of this.sistemas) if (s.def.preaquecer && !s.def.ehSub) { for (let t = 0; t < Math.min(s.def.duracao, 5); t += 1 / 20) s.atualizar(1 / 20, null); }
    }
    /** O material de um guid (da tabela do efeito), com a textura pronta. */
    material(guid) {
      if (this._materiais.has(guid)) return this._materiais.get(guid);
      const m = (guid && this.materiais[guid]) || { mistura: "somar", cor: [1, 1, 1, 1], textura: null };
      const r = { ...m, mapa: m.textura ? this.texturas.get(m.textura) || null : null };
      this._materiais.set(guid, r);
      return r;
    }
    get vivas() { return this.sistemas.reduce((a, s) => a + s.n, 0); }
    ligar(sim) { this.emitindo = !!sim; if (sim) for (const s of this.sistemas) if (!s.def.repetir && !s.emitindo) { s.emitindo = true; s.tempo = 0; s.rajadaFeita = s.def.rajadas.map(() => 0); s.atraso = avaliar(s.def.atraso, 0, s.sortear()); } }
    parar() { this.emitindo = false; }
    /** Recomeça (os de uma vez só, como uma explosão, tocam de novo). */
    reiniciar() { for (const s of this.sistemas) { s.emitindo = true; s.tempo = 0; s.acumulado = 0; s.rajadaFeita = s.def.rajadas.map(() => 0); s.atraso = avaliar(s.def.atraso, 0, s.sortear()); } this.emitindo = true; }
    atualizar(dt, ctx = {}) {
      this.relogio += dt;
      this.raiz.updateMatrixWorld();
      for (const s of this.sistemas) if (s.no.visible || s.n || s.luzes) s.atualizar(dt, ctx);
    }
    descartar() { for (const s of this.sistemas) s.descartar(); this.raiz.removeFromParent(); }
  }

  C.particulas = { yaml, documentos, ler, temParticulas, materialDoUnity, Efeito, avaliar, curva, gradiente, corNo, tabelaDaCurva };
})();
