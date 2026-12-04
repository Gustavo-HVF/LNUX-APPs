/*
 * WEBC — rodar o CÓDIGO dos shaders do Unity no navegador: um tradutor de HLSL/CG (o que o Unity usa) para GLSL (o
 * que o navegador usa), com as peças do Unity imitadas (UnityCG: as matrizes, _Time, a câmera, a luz, a profundidade...).
 *
 * Entende dois jeitos de shader:
 *   - "surface shader" (#pragma surface surf ...), o do Amplify Shader Editor e de muitos shaders de loja: a função
 *     surf() roda de verdade, e a luz é feita aqui (Standard, Lambert, BlinnPhong) ou pela função de luz do próprio
 *     shader (LightingXxx, como o "StandardCustomLighting" do Amplify e o "Unlit");
 *   - vértice + fragmento (#pragma vertex / #pragma fragment), o do Shader Forge e dos shaders feitos à mão: a primeira
 *     passada que desenha (as de sombra e de lightmap ficam de fora).
 * O resultado é um THREE.ShaderMaterial com as propriedades do shader (Properties) como uniforms, que funciona em
 * personagens com ossos (skinning) e com formas do rosto. As regras soltas do HLSL (cortar o vetor maior, número virando
 * vetor, float no lugar de bool, % com float, switch/for de float...) são acertadas aqui. O AudioLink é de mentira (uma
 * música que pulsa sozinha), a profundidade e o GrabPass viram cores neutras. O que não traduz (shaders gigantes com
 * muitos arquivos e variantes, como lilToon e Poiyomi; geometry shader) dá erro e fica com o efeito parecido
 * (js/efeitos.js).
 *
 * C.shaderUnity = { traduzir(codigo) → {ok, tipo, props, vertex, fragment, estado, erro},
 *                   criarMaterial(traducao, base), validar(material, renderer), preparar(chaves), criar(chave, base) }
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});

  // ── a parte de texto ──────────────────────────────────────────────────

  const semComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\/\/[^\n]*/g, "");
  /** O bloco entre chaves que começa em "ini" (o índice da "{"). */
  function bloco(s, ini) {
    let n = 0;
    for (let i = ini; i < s.length; i++) {
      if (s[i] === "{") n++;
      else if (s[i] === "}" && --n === 0) return [ini, i];
    }
    return [ini, s.length - 1];
  }
  /** As Properties: [{nome, tipo: "float"|"cor"|"vetor"|"textura", valor, padrao}] */
  function lerPropriedades(s) {
    const i = s.search(/\bProperties\s*\{/);
    if (i < 0) return [];
    const [a, b] = bloco(s, s.indexOf("{", i));
    const props = [];
    for (const m of s.slice(a + 1, b).matchAll(/^\s*(?:\[[^\]]*\]\s*)*(_\w+)\s*\(\s*"[^"]*"\s*,\s*([A-Za-z0-9]+)\s*(?:\([^)]*\))?\s*\)\s*=\s*([^\n]+)/gm)) {
      const nome = m[1], t = m[2].toLowerCase(), v = m[3].trim();
      if (t === "2d" || t === "3d" || t === "cube" || t === "2darray") props.push({ nome, tipo: "textura", padrao: (/"(\w*)"/.exec(v) || [, "white"])[1] || "white" });
      else if (t === "color") props.push({ nome, tipo: "cor", valor: (v.match(/-?[\d.]+/g) || [1, 1, 1, 1]).slice(0, 4).map(Number) });
      else if (t === "vector") props.push({ nome, tipo: "vetor", valor: (v.match(/-?[\d.]+/g) || [0, 0, 0, 0]).slice(0, 4).map(Number) });
      else props.push({ nome, tipo: "float", valor: parseFloat(v) || 0 });
    }
    return props;
  }
  /** O estado de desenho do SubShader/Pass: Blend, ZWrite, Cull, a fila. */
  function lerEstado(s) {
    const blend = (/^\s*Blend\s+([^\n]+)/mi.exec(s) || [])[1] || "";
    const zwrite = (/^\s*ZWrite\s+(\w+)/mi.exec(s) || [])[1] || "";
    const cull = (/^\s*Cull\s+(\w+)/mi.exec(s) || [])[1] || "Back";
    const fila = (/"Queue"\s*=\s*"([^"]+)"/i.exec(s) || [])[1] || "";
    return { blend: blend.trim(), zwrite: zwrite.toLowerCase(), cull: cull.toLowerCase(), transparente: /transparent/i.test(fila) || /SrcAlpha|One\s+One/i.test(blend) };
  }

  // as palavras do GLSL que um shader do Unity pode usar como nome de variável
  const RESERVADAS = ["input", "output", "sample", "filter", "active", "common", "partition", "smooth", "flat", "packed", "noise", "texture", "superp", "resource",
    "namespace", "union", "enum", "typedef", "template", "this", "goto", "inline", "noinline", "volatile", "public", "external", "interface", "long", "short",
    "double", "unsigned", "cast", "sizeof", "highp", "mediump", "lowp", "precision", "invariant", "centroid", "patch", "subroutine", "buffer", "shared", "coherent", "readonly", "writeonly"];

  /** Troca as chamadas de uma função f(a, b, ...) por outra coisa, respeitando os parênteses de dentro. */
  function trocarChamadas(s, nome, fazer) {
    const re = new RegExp("\\b" + nome + "\\s*\\(", "g");
    let saida = "", ultimo = 0, m;
    while ((m = re.exec(s))) {
      const ini = m.index, abre = re.lastIndex - 1;
      let n = 0, j = abre, args = [], ultArg = abre + 1;
      for (; j < s.length; j++) {
        const ch = s[j];
        if (ch === "(" || ch === "[" || ch === "{") n++;
        else if (ch === ")" || ch === "]" || ch === "}") { n--; if (n === 0) { args.push(s.slice(ultArg, j)); break; } }
        else if (ch === "," && n === 1) { args.push(s.slice(ultArg, j)); ultArg = j + 1; }
      }
      if (j >= s.length) break;
      const interno = args.map((a) => trocarChamadas(a, nome, fazer));
      saida += s.slice(ultimo, ini) + fazer(interno.map((a) => a.trim()));
      ultimo = j + 1;
      re.lastIndex = j + 1;
    }
    return saida + s.slice(ultimo);
  }

  /** HLSL → GLSL (o texto do código; as entradas e o main são montados depois). */
  function hlslParaGlsl(codigo, avisos) {
    let s = codigo;
    // o pré-processador: os #pragma e os #include do Unity saem (as peças deles estão no prelúdio)
    s = s.replace(/^\s*#\s*(pragma|include|line)\b[^\n]*$/gm, "");
    s = s.replace(/^\s*#\s*if\s+defined\s*\(/gm, "#if defined(");
    // atributos do HLSL e palavras que o GLSL não tem
    s = s.replace(/\[(unroll|loop|branch|flatten|fastopt|forcecase|call|allow_uav_condition)(\([^)]*\))?\]/gi, "");
    s = s.replace(/\b(inline|static(?=\s+(?:float|half|fixed|int|bool|uint|vec|mat)\b(?![\s\S]*?\bconst\b)))\s+/g, "");
    s = s.replace(/\bstatic\s+const\b/g, "const").replace(/\bstatic\b/g, "");
    s = s.replace(/\b(?:UNITY_DECLARE_DEPTH_TEXTURE|UNITY_DECLARE_SCREENSPACE_TEXTURE|UNITY_DECLARE_TEX2D(?:_NOSAMPLER)?)\s*\(\s*(\w+)\s*\)/g, "uniform sampler2D $1");
    s = s.replace(/\buniform\s+uniform\b/g, "uniform");
    // um #define com "defined" dentro não vale no GLSL: vira 0 (as condições de lightmap, de sombra...)
    s = s.replace(/^(\s*#\s*define\s+\w+)\s+[^\n]*\bdefined\b[^\n]*$/gm, "$1 0");
    // "struct Nome x" (o C do HLSL) vira "Nome x"
    s = s.replace(/\bstruct\s+(\w+)\s+(?=[A-Za-z_])/g, "$1 ");
    // no #if do GLSL um nome que não foi definido é erro (no HLSL vale 0)
    const definidos = new Set([...(PRELUDIO_COMUM + "\n" + s).matchAll(/^\s*#\s*define\s+(\w+)/gm)].map((m) => m[1]));
    s = s.replace(/^(\s*#\s*(?:if|elif)\b)([^\n]*)$/gm, (m, cab, expr) => cab + expr.replace(/(\bdefined\s*\(?\s*\w+\s*\)?)|\b([A-Za-z_]\w*)\b/g, (x, def, nome) => (def || definidos.has(nome) ? x : "0")));
    // nomes que são palavras do GLSL
    for (const r of RESERVADAS) s = s.replace(new RegExp("\\b" + r + "\\b(?!\\s*\\()", "g"), "webc_" + r);
    // as semânticas (": TEXCOORD0", ": SV_Target"...)
    s = s.replace(/\)\s*:\s*[A-Za-z_]\w*\s*(?=\{)/g, ") ");
    s = s.replace(/(\w)\s*:\s*(SV_\w+|POSITION\d*|NORMAL\d*|TANGENT\d*|TEXCOORD\d*|COLOR\d*|BINORMAL\d*|VPOS|VFACE|FOG\d*|PSIZE\d*|BLENDWEIGHTS?\d*|BLENDINDICES\d*|DEPTH\d*|INTERNALTESSPOS)\b/g, "$1");
    // os tipos
    s = s.replace(/\b(?:float|half|fixed|min16float|min10float|real)([234])x([234])\b/g, (m, a, b) => (a === b ? "mat" + a : `mat${b}x${a}`));
    s = s.replace(/\b(?:float|half|fixed|min16float|min10float|real)([234])\b/g, "vec$1");
    s = s.replace(/\b(?:half|fixed|min16float|min10float|real|double)\b/g, "float");
    s = s.replace(/\bint([234])\b/g, "ivec$1").replace(/\buint([234])\b/g, "uvec$1").replace(/\bbool([234])\b/g, "bvec$1");
    s = s.replace(/\bsampler2D_(?:float|half)\b/g, "sampler2D").replace(/\bsamplerCUBE(?:_float|_half)?\b/g, "samplerCube");
    s = s.replace(/\bTexture2D\b/g, "sampler2D").replace(/\bSamplerState\s+\w+\s*;/g, "");
    // as matrizes do HLSL são escritas por linha; as do GLSL, por coluna
    for (const n of ["mat2", "mat3", "mat4"]) s = trocarChamadas(s, n, (a) => (a.length > 1 ? `transpose(${n}(${a.join(", ")}))` : `${n}(${a[0]})`));
    s = s.replace(/transpose\((mat[234])\(([^()]*)\)\)/g, (m, n, a) => (a.split(",").length > 1 ? m : `${n}(${a})`));
    // as funções
    // mul(matriz 4x4, v.xyz): o HLSL corta a matriz para 3x3 sozinho (o céu do Unity: "mul(unity_ObjectToWorld, v.vertex.xyz)")
    const mat4Unity = /^\s*(unity_(?:ObjectToWorld|WorldToObject|MatrixV|MatrixVP|MatrixInvV)|UNITY_MATRIX_(?:M|V|VP|MV|I_V|P)|webc_worldToObject)\s*$/, ehV3 = /\.(?:xyz|rgb)\s*$/;
    s = trocarChamadas(s, "mul", (a) => (mat4Unity.test(a[0]) && ehV3.test(a[1]) ? `(mat3(${a[0]}) * (${a[1]}))` : mat4Unity.test(a[1]) && ehV3.test(a[0]) ? `((${a[0]}) * mat3(${a[1]}))` : `((${a[0]}) * (${a[1]}))`));
    s = trocarChamadas(s, "tex2Dlod", (a) => `textureLod(${a[0]}, (${a[1]}).xy, (${a[1]}).w)`);
    s = trocarChamadas(s, "tex2Dbias", (a) => `texture(${a[0]}, (${a[1]}).xy, (${a[1]}).w)`);
    s = trocarChamadas(s, "tex2Dgrad", (a) => `textureGrad(${a[0]}, ${a[1]}, ${a[2]}, ${a[3]})`);
    s = trocarChamadas(s, "tex2Dproj", (a) => `textureProj(${a[0]}, vec4(${a[1]}))`);
    s = trocarChamadas(s, "texCUBElod", (a) => `textureLod(${a[0]}, (${a[1]}).xyz, (${a[1]}).w)`);
    s = s.replace(/\btex2D\s*\(/g, "texture(").replace(/\btexCUBE\s*\(/g, "texture(").replace(/\btex3D\s*\(/g, "texture(");
    s = s.replace(/\blerp\s*\(/g, "webc_lerp(").replace(/\bfrac\s*\(/g, "fract(").replace(/\batan2\s*\(/g, "atan(").replace(/\bfmod\s*\(/g, "mod(")
      .replace(/\bddx(?:_fine|_coarse)?\s*\(/g, "dFdx(").replace(/\bddy(?:_fine|_coarse)?\s*\(/g, "dFdy(").replace(/\brsqrt\s*\(/g, "inversesqrt(");
    s = trocarChamadas(s, "switch", (a) => `switch (int(${a[0]}))`); // o HLSL aceita switch de float
    s = trocarChamadas(s, "TRANSFORM_TEX", (a) => `((${a[0]}).xy * ${a[1]}_ST.xy + ${a[1]}_ST.zw)`); // (o ## do Unity não existe no GLSL)
    s = s.replace(/\bpow\s*\(/g, "webc_pow(");
    s = s.replace(/\bany\s*\(/g, "webc_any(").replace(/\ball\s*\(/g, "webc_all(");
    s = trocarChamadas(s, "rcp", (a) => `(1.0 / (${a[0]}))`);
    s = trocarChamadas(s, "mad", (a) => `((${a[0]}) * (${a[1]}) + (${a[2]}))`);
    s = trocarChamadas(s, "log10", (a) => `(log2(${a[0]}) * 0.30103)`);
    s = trocarModulo(s);
    s = condicoesBool(s);
    // os números: o GLSL do navegador não troca int por float sozinho (5 → 5.0), menos nos lugares que pedem int
    s = numerosParaFloat(s);
    // o escalar em vetor: "vec4 c = 0.0;", "c.rgb = 0.0;" e "(0.0).xxxx"
    s = s.replace(/\b(vec[234]|mat[234])\s+(\w+)\s*=\s*(-?[\d.]+(?:e[-+]?\d+)?)\s*;/g, "$1 $2 = $1($3);");
    s = s.replace(/(\.\s*)?\b([A-Za-z_][\w.]*?)\.([rgbaxyzw]{2,4})\s*=\s*(-?[\d.]+)\s*;/g, (m, p, v, sw, n) => (p ? m : `${v}.${sw} = vec${sw.length}(${n});`));
    s = s.replace(/\(\s*(-?[\d.]+)\s*\)\.([xr]{2,4})\b/g, (m, n, sw) => `vec${sw.length}(${n})`);
    s = s.replace(/\(\s*\(\s*([^()]+)\s*\)\s*\)\.([xr]{2,4})\b/g, (m, e, sw) => `vec${sw.length}(${e})`);
    s = repetirComponente(s);
    s = s.replace(/\(\(\s*(_\w+)\s*\)\s*\?/g, "(($1 > 0.5) ?"); // (( _Botao )?( a ):( b )) do Amplify
    // os escalares com componentes: "nome.xxx" de uma variável float
    const escalares = new Set([...s.matchAll(/\b(?:float|int)\s+(\w+)\s*(?:=|;|,)/g)].map((m) => m[1]));
    for (const n of escalares) s = s.replace(new RegExp("\\b" + n + "\\.([xr]{2,4})\\b", "g"), (m, sw) => `vec${sw.length}(${n})`);
    // "(Tipo)0" e "(Tipo)x": a conversão do HLSL
    s = s.replace(/\(\s*(vec[234]|mat[234]|float|int)\s*\)\s*(?=[\w(-])/g, "$1");
    s = s.replace(/=\s*\(\s*\w+\s*\)\s*0(\.0)?\s*;/g, ";");
    s = truncarAtribuicoes(s);
    s = contasInteiras(s);
    s = zerarLocais(s);
    // um float no lugar de um bool ("a && _Botao", "if (_Botao)", "!_Botao"): o HLSL compara com 0 sozinho
    const floats = new Set([...s.matchAll(/(?<=^|;)[ \t]*(?:uniform\s+)?float\s+(_\w+)\s*;/gm)].map((m) => m[1]));
    if (floats.size) {
      const nomes = [...floats].join("|"), solto = "(?![\\w.(\\[]|\\s*(?:[<>=!]=?|[-+*/?]))";
      s = s.replace(new RegExp("(&&|\\|\\||\\bif\\s*\\()\\s*(" + nomes + ")\\b" + solto, "g"), "$1 ($2 != 0.0)");
      s = s.replace(new RegExp("(?<!(?:[<>!=]=|[<>*/+-])\\s*)\\b(" + nomes + ")\\b\\s*(&&|\\|\\|)", "g"), "($1 != 0.0) $2");
      s = s.replace(new RegExp("!\\s*(" + nomes + ")\\b" + solto, "g"), "($1 == 0.0)");
    }
    // um bool nas contas ("x * ligado"): o HLSL troca por 0 ou 1
    for (const b of new Set([...s.matchAll(/\bbool\s+(\w+)\s*=/g)].map((m) => m[1]))) {
      s = s.replace(new RegExp("([*/+-]\\s*)\\b" + b + "\\b(?![\\w.(\\[])", "g"), "$1float(" + b + ")");
      s = s.replace(new RegExp("(?<![\\w.!&|(]\\s*|&&\\s*|\\|\\|\\s*)\\b" + b + "\\b(\\s*[*/+-](?!=))", "g"), "float(" + b + ")$1");
    }
    // o AudioLink (o pacote dele não vem junto do shader): as constantes e as funções, lendo a "música" falsa
    if (/\b(AudioLink\w*|ALPASS_\w+)\b/.test(s) && !/#\s*define\s+ALPASS_DFT\b/.test(s)) {
      s = AUDIOLINK + s.replace(/\buvec([234])\b/g, "vec$1"); // (as coordenadas do AudioLink são somadas com as constantes)
    }
    void avisos;
    return s;
  }

  const AUDIOLINK = `
#define ALPASS_AUDIOLINK vec2(0, 0)
#define ALPASS_AUDIOBASS vec2(0, 0)
#define ALPASS_AUDIOLOWMIDS vec2(0, 1)
#define ALPASS_AUDIOHIGHMIDS vec2(0, 2)
#define ALPASS_AUDIOTREBLE vec2(0, 3)
#define ALPASS_DFT vec2(0, 4)
#define ALPASS_WAVEFORM vec2(0, 6)
#define ALPASS_AUDIOLINKHISTORY vec2(1, 0)
#define ALPASS_GENERALVU vec2(0, 22)
#define ALPASS_GENERALVU_INSTANCE_TIME vec2(2, 22)
#define ALPASS_GENERALVU_LOCAL_TIME vec2(3, 22)
#define ALPASS_GENERALVU_NETWORK_TIME vec2(4, 22)
#define ALPASS_GENERALVU_PLAYERINFO vec2(6, 22)
#define ALPASS_CCINTERNAL vec2(12, 22)
#define ALPASS_CCCOLORS vec2(25, 22)
#define ALPASS_CCSTRIP vec2(0, 24)
#define ALPASS_CCLIGHTS vec2(0, 25)
#define ALPASS_AUTOCORRELATOR vec2(0, 27)
#define ALPASS_THEME_COLOR0 vec2(0, 23)
#define ALPASS_THEME_COLOR1 vec2(1, 23)
#define ALPASS_THEME_COLOR2 vec2(2, 23)
#define ALPASS_THEME_COLOR3 vec2(3, 23)
#define ALPASS_FILTEREDAUDIOLINK vec2(0, 28)
#define ALPASS_CHRONOTENSITY vec2(16, 28)
#define ALPASS_FILTEREDVU vec2(24, 28)
#define ALPASS_FILTEREDVU_INTENSITY vec2(24, 28)
#define ALPASS_FILTEREDVU_MARKER vec2(24, 29)
#define AUDIOLINK_WIDTH 128.0
#define AUDIOLINK_EXPBINS 24.0
#define AUDIOLINK_EXPOCT 10.0
#define AUDIOLINK_ETOTALBINS 240.0
#define AUDIOLINK_4BAND_FREQFLOOR 0.123
#define AUDIOLINK_4BAND_FREQCEILING 1.0
vec4 AudioLinkData(vec2 c) { return texelFetch(_AudioTexture, ivec2(c), 0); }
vec4 AudioLinkData(ivec2 c) { return texelFetch(_AudioTexture, c, 0); }
vec4 AudioLinkData(uvec2 c) { return texelFetch(_AudioTexture, ivec2(c), 0); }
vec4 AudioLinkDataMultiline(vec2 c) { return AudioLinkData(vec2(mod(c.x, 128.0), c.y + floor(c.x / 128.0))); }
vec4 AudioLinkLerp(vec2 c) { return mix(AudioLinkData(floor(c)), AudioLinkData(floor(c) + vec2(1.0, 0.0)), fract(c.x)); }
vec4 AudioLinkLerpMultiline(vec2 c) { return mix(AudioLinkDataMultiline(floor(c)), AudioLinkDataMultiline(floor(c) + vec2(1.0, 0.0)), fract(c.x)); }
bool AudioLinkIsAvailable() { return true; }
float AudioLinkGetVersion() { return 1.0; }
float AudioLinkDecodeDataAsSeconds(vec2 c) { return _Time.y; }
float AudioLinkDecodeDataAsUInt(vec2 c) { return floor(_Time.y * 1000.0); }
float AudioLinkGetChronoTime(float i, float b) { return _Time.y * (1.0 + b) * (1.0 + i * 0.5); }
float AudioLinkGetChronoTime(int i, int b) { return AudioLinkGetChronoTime(float(i), float(b)); }
float AudioLinkGetChronoTime(uint i, uint b) { return AudioLinkGetChronoTime(float(i), float(b)); }
float AudioLinkGetAmplitudeAtFrequency(float f) { return AudioLinkData(vec2(mod(f, 128.0), 4.0)).r; }
`;

  /**
   * O HLSL corta um vetor maior num menor sozinho ("vec3 c = tex;", "a.ambient = b.uv4;"); o GLSL dá erro. Aqui, com os
   * tipos das variáveis e dos campos das structs, acrescenta o ".xyz" quando o lado direito é um nome (a.b.c) ou uma
   * chamada de texture() inteira.
   */
  function truncarAtribuicoes(s) {
    const dim = (t) => (/^(float|int|uint|bool)$/.test(t) ? 1 : +(/^[uib]?vec([234])$/.exec(t) || [])[1] || 0);
    const campos = {}; // struct → {campo: tipo}
    for (const m of (PRELUDIO_COMUM + "\n" + s).matchAll(/\bstruct\s+(\w+)\s*\{([^}]*)\}/g)) {
      const c = (campos[m[1]] = {});
      for (const d of m[2].split(";")) {
        const limpo = d.replace(/\/\/[^\n]*/g, "").split("\n").filter((l) => !/^\s*#/.test(l) && !/^\s*\w+\s*\([^)]*\)\s*$/.test(l)).join(" ").trim();
        const x = /^(\w+)\s+([\w\s,\[\]]+)$/.exec(limpo);
        if (x) for (const n of x[2].split(",")) c[n.trim().replace(/\[.*$/, "")] = x[1];
      }
    }
    const conhecido = (t) => dim(t) || /^mat/.test(t) || campos[t];
    const vars = {}; // nome → os tipos com que ele aparece (o "i" do for e o "i" do frag...)
    for (const m of s.matchAll(/\b([A-Za-z_]\w*)\s+([A-Za-z_]\w*)\s*(?=[=;,)\[])/g)) {
      if (!conhecido(m[1]) || /^(return|else|case|uniform|const|in|out|inout)$/.test(m[2])) continue;
      (vars[m[2]] = vars[m[2]] || new Set()).add(m[1]);
    }
    const tipoDe = (expr) => {
      const p = expr.trim().split(".");
      const achados = new Set();
      for (let t of vars[p[0]] || []) {
        for (let i = 1; t && i < p.length; i++) {
          if (campos[t]) t = campos[t][p[i]];
          else if (dim(t) && /^[xyzwrgba]{1,4}$/.test(p[i])) t = p[i].length === 1 ? "float" : "vec" + p[i].length;
          else t = null;
        }
        if (t) achados.add(t);
      }
      return achados.size === 1 ? [...achados][0] : null;
    };
    const corte = (n) => [".x", ".x", ".xy", ".xyz"][n];
    // "a.b = c.d;" e "vec3 x = c.d;"
    s = s.replace(/(^[ \t]*|[;{}]\s*)((?:vec[234]|float)\s+)?([A-Za-z_][\w.]*)\s*=\s*([A-Za-z_][\w.]*)\s*;/gm, (m, a, decl, esq, dir) => {
      const te = decl ? decl.trim() : tipoDe(esq), td = tipoDe(dir);
      if (te && td && dim(td) === 1 && dim(te) > 1) return `${a}${decl || ""}${esq} = ${te}(${dir});`;
      if (!te || !td || !dim(te) || !dim(td) || dim(te) >= dim(td)) return m;
      return `${a}${decl || ""}${esq} = ${dir}${corte(dim(te))};`;
    });
    // "vec3 p = mul(unity_ObjectToWorld, v.vertex);": matriz 4x4 vezes um vec4 dá vec4
    const matriz = (x) => /^(unity_\w+|UNITY_MATRIX_\w+|modelMatrix|viewMatrix|projectionMatrix|modelViewMatrix|webc_worldToObject)$/.test(x) || /^mat4$/.test(tipoDe(x) || "");
    s = s.replace(/(^[ \t]*|[;{}]\s*)(?:(vec[23]|float)(\s+)(\w+)|([A-Za-z_][\w.]*))(\s*=\s*)\(\(\s*([\w.]+)\s*\)\s*\*\s*\(\s*([^;]*?)\s*\)\)\s*;/gm, (m, a, tipo, esp, nome, esq, ig, mat, vet) => {
      const te = tipo || tipoDe(esq);
      const tv = /^vec4\s*\(/.test(vet) ? "vec4" : /^[A-Za-z_][\w.]*$/.test(vet) ? tipoDe(vet) : null;
      if (!te || !dim(te) || !matriz(mat) || tv !== "vec4" || dim(te) >= 4) return m;
      return `${a}${tipo ? tipo + esp + nome : esq}${ig}((${mat}) * (${vet}))${corte(dim(te))};`;
    });
    // "uv = uv + _Offset;" e "vec3 c = t.rgb * _Color;": a propriedade vec4 sem componentes, numa conta de vetor menor, é cortada
    const v4 = [...s.matchAll(/(?<=^|;)[ \t]*(?:uniform\s+)?vec4\s+(_\w+)\s*;/gm)].map((m) => m[1]);
    if (v4.length) {
      const reV4 = new RegExp("\\b(" + v4.join("|") + ")\\b(?!\\s*[.\\[])", "g");
      s = s.replace(/(^[ \t]*|[;{}]\s*)(?:(vec[23])(\s+)(\w+)|([A-Za-z_][\w.]*))(\s*[-+*/]?=\s*)([^;{}]+);/gm, (m, a, tipo, esp, nome, esq, ig, expr) => {
        const te = tipo || tipoDe(esq);
        if (!te || !/^vec[23]$/.test(te) || /\)\s*\.|\bvec4\s*\(|\btexture\w*\s*\(/.test(expr) || !reV4.test(expr)) return m;
        reV4.lastIndex = 0;
        return `${a}${tipo ? tipo + esp + nome : esq}${ig}${expr.replace(reV4, "$1" + corte(dim(te)))};`;
      });
    }
    // "c = 0.2 * c.r + 0.7 * c.g;" com c vetor: a conta só de escalares vira vecN(conta)
    const ehEscalar = (expr) => {
      if (/[{}?:]/.test(expr)) return false;
      for (const m of expr.matchAll(/\b([A-Za-z_]\w*(?:\s*\.\s*[A-Za-z_]\w*)*)(\s*\()?/g)) {
        if (m[2]) { if (!/^(dot|length|distance|float)$/.test(m[1])) return false; continue; }
        const t = tipoDe(m[1].replace(/\s+/g, ""));
        if (!t || dim(t) !== 1) return false;
      }
      return true;
    };
    s = s.replace(/(^[ \t]*|[;{}]\s*)(?:(vec[234])(\s+)(\w+)|([A-Za-z_][\w.]*))(\s*=\s*)([^;{}=]+);/gm, (m, a, tipo, esp, nome, esq, ig, expr) => {
      const te = tipo || tipoDe(esq);
      if (!te || !/^vec[234]$/.test(te) || /^\s*-?[\d.]+\s*$/.test(expr) || !ehEscalar(expr)) return m;
      return `${a}${tipo ? tipo + esp + nome : esq}${ig}${te}(${expr.trim()});`;
    });
    // "for (int i = 0; i < _Quantos; i++)": a comparação de int com float
    // (se a variável não é índice de array, o laço passa a ser de float: ela também entra nas contas)
    s = s.replace(/\bfor\s*\(\s*int\s+(\w+)\s*=([^;]*);\s*\1\s*(<=?|>=?|!=)\s*([^;]+);/g, (m, v, ini, op, x) => {
      const t = /^\s*\d+\s*$/.test(x) ? "int" : tipoDe(x.trim());
      if (t === "int" || t === "uint") return m;
      if (new RegExp("\\[[^\\]]*\\b" + v + "\\b").test(s)) return `for (int ${v} =${ini}; float(${v}) ${op} float(${x.trim()});`;
      return `for (float ${v} = float(${ini.trim()}); ${v} ${op} float(${x.trim()});`;
    });
    // "vec3 x = texture(...);" e "a.b = vec4(...);": o corte vai depois do ")" da chamada
    const re = /(^[ \t]*|[;{}]\s*)(?:(vec[23]|float)\s+(\w+)|([A-Za-z_][\w.]*))\s*=\s*(texture(?:Lod|Grad|Proj)?|vec([234]))\s*\(/gm;
    let m;
    while ((m = re.exec(s))) {
      const te = m[2] || tipoDe(m[4]), td = m[6] ? +m[6] : 4;
      if (!te || !dim(te) || dim(te) >= td) continue;
      let n = 0, j = re.lastIndex - 1;
      for (; j < s.length; j++) { if (s[j] === "(") n++; else if (s[j] === ")" && --n === 0) break; }
      if (j < s.length && /^\s*;/.test(s.slice(j + 1))) { s = s.slice(0, j + 1) + corte(dim(te)) + s.slice(j + 1); re.lastIndex = j + 1; }
    }
    // "col += minhaFuncao(i) * .5;" com a função devolvendo vec4 e col vec3: corta a chamada (as do próprio shader)
    const retorno = {};
    for (const f of s.matchAll(/\b(vec[234]|float)\s+(\w+)\s*\([^)]*\)\s*\{/g)) retorno[f[2]] = retorno[f[2]] && retorno[f[2]] !== f[1] ? "?" : f[1];
    // (o tipo pela última declaração antes do ponto: o "col" de cada função)
    const decls = [...s.matchAll(/\b(vec[234]|float|int|uint|[iu]vec[234]|mat[234])\s+(\w+)\s*(?=[=;,)])/g)].map((x) => ({ pos: x.index, nome: x[2], tipo: x[1] }));
    const tipoEm = (nome, pos) => { let t = null; for (const d of decls) { if (d.pos >= pos) break; if (d.nome === nome) t = d.tipo; } return t; };
    s = s.replace(/(^[ \t]*|[;{}]\s*)(?:(vec[23]|float)(\s+)(\w+)|([A-Za-z_][\w.]*))(\s*[-+*/]?=\s*)([^;{}]+);/gm, (m, a, tipo, esp, nome, esq, ig, expr, pos) => {
      const te = tipo || (/\./.test(esq) ? tipoDe(esq) : tipoEm(esq, pos));
      if (!te || !/^(vec[23]|float)$/.test(te)) return m;
      let saida = "", n = 0, mudou = false;
      for (let k = 0; k < expr.length; k++) {
        const f = n === 0 && /[A-Za-z_]/.test(expr[k]) && (k === 0 || !/[\w.]/.test(expr[k - 1])) ? /^(\w+)\s*\(/.exec(expr.slice(k)) : null;
        if (f && retorno[f[1]] && retorno[f[1]] !== "?" && dim(retorno[f[1]]) > dim(te)) {
          let p = 0, j = k + f[0].length - 1;
          for (; j < expr.length; j++) { if (expr[j] === "(") p++; else if (expr[j] === ")" && --p === 0) break; }
          if (j < expr.length && !/^\s*\./.test(expr.slice(j + 1))) { saida += expr.slice(k, j + 1) + corte(dim(te)); k = j; mudou = true; continue; }
        }
        if (expr[k] === "(") n++; else if (expr[k] === ")") n--;
        saida += expr[k];
      }
      return mudou ? `${a}${tipo ? tipo + esp + nome : esq}${ig}${saida};` : m;
    });
    return s;
  }
  /**
   * "float3 col;" e "float pa, a;" dentro de uma função: no HLSL (Direct3D) a variável sem valor começa em zero; no GLSL
   * fica com lixo (o céu do Unity que soma em "col" sem zerar). Aqui elas começam em zero.
   */
  function zerarLocais(s) {
    const zero = { float: "0.0", int: "0", uint: "0u", bool: "false" };
    const re = /(\s*)(vec[234]|float|int|uint|bool|[iu]vec[234])\s+([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*;/y;
    const pilha = []; // "s" (struct) ou "f" (função) para cada "{"
    let saida = "", ultimo = "";
    for (let i = 0; i < s.length;) {
      const ch = s[i];
      if (pilha[pilha.length - 1] === "f" && /^[;{}]$/.test(ultimo)) {
        re.lastIndex = i;
        const m = re.exec(s);
        if (m) {
          const z = zero[m[2]] || `${m[2]}(0)`;
          saida += `${m[1]}${m[2]} ${m[3].split(",").map((n) => `${n.trim()} = ${z}`).join(", ")};`;
          i = re.lastIndex; ultimo = ";";
          continue;
        }
      }
      if (ch === "{") pilha.push(/\b(?:struct|cbuffer)\s+\w+\s*$/.test(saida.slice(-80)) ? "s" : "f");
      else if (ch === "}") pilha.pop();
      if (!/\s/.test(ch)) ultimo = ch;
      saida += ch; i++;
    }
    return saida;
  }
  /**
   * As contas de inteiros (os "hash" dos shaders de céu e de ruído: "int3 n = int(p) * UI3;" com UI3 um float3 de
   * números inteiros): o HLSL faz a conta em float e volta para int sozinho; o GLSL não mistura. Aqui, numa atribuição
   * para int/uint/ivecN/uvecN, os #define de números inteiros viram inteiros de verdade e o lado direito ganha a
   * conversão. O 0xffffffff do HLSL é sem sinal (no GLSL seria -1).
   */
  function contasInteiras(s) {
    s = s.replace(/\b0[xX]([0-9a-fA-F]{8})\b(?![uU])/g, (m, h) => (parseInt(h, 16) > 0x7fffffff ? m + "u" : m));
    const defs = {};
    for (const m of s.matchAll(/^[ \t]*#[ \t]*define[ \t]+(\w+)[ \t]+([^\n]+)$/gm)) defs[m[1]] = m[2].trim();
    const inteiro = (n) => /^-?(?:\d+|0[xX][0-9a-fA-F]+)[uU]?$/.test(n);
    const s32 = (n) => String(Number(n.replace(/[uU]$/, "")) | 0);
    const abrir = (nome, prof = 0) => {
      const v = defs[nome];
      if (v == null || prof > 8) return null;
      if (inteiro(v)) return s32(v);
      if (defs[v]) return abrir(v, prof + 1);
      const m = /^vec([234])\s*\(([^()]*)\)$/.exec(v);
      if (!m) return null;
      const args = m[2].split(",").map((a) => a.trim()).map((a) => (inteiro(a) ? s32(a) : abrir(a, prof + 1)));
      return args.every((a) => a != null) ? `ivec${m[1]}(${args.join(", ")})` : null;
    };
    const ehInteiro = (t) => /^(int|uint|[iu]vec[234])$/.test(t || "");
    const decls = [...s.matchAll(/\b(int|uint|[iu]vec[234]|float|vec[234]|bool)\s+(\w+)\s*(?=[=;,)])/g)].map((m) => ({ pos: m.index, nome: m[2], tipo: m[1] }));
    const tipoEm = (nome, pos) => { let t = null; for (const d of decls) { if (d.pos >= pos) break; if (d.nome === nome) t = d.tipo; } return t; };
    return s.replace(/(^[ \t]*|[;{}]\s*)(?:(int|uint|[iu]vec[234])(\s+)(\w+)|(\w+))(\s*=\s*)([^;{}=][^;{}]*);/gm, (m, a, tipo, esp, nome, esq, ig, expr, pos) => {
      const t = tipo || tipoEm(esq, pos);
      if (!ehInteiro(t)) return m;
      let novo = expr.replace(/\b[A-Za-z_]\w*\b/g, (n) => (defs[n] != null ? abrir(n) || n : n)).trim();
      // "float2(UI0, UI1)" escrito na conta: um vetor só de inteiros vira ivecN
      novo = novo.replace(/\bvec([234])\s*\(([^()]*)\)/g, (m, n, a) => {
        const args = a.split(",").map((x) => x.trim());
        return args.every((x) => inteiro(x) || /^-?\d+$/.test(x)) ? `ivec${n}(${args.map(s32).join(", ")})` : m;
      });
      if (novo === expr.trim() && !/\bvec[234]\s*\(|\d\.\d|\bfloat\s*\(/.test(novo)) return m; // (já é uma conta de inteiros)
      return `${a}${tipo ? tipo + esp + nome : esq}${ig}${t}(${novo});`;
    });
  }
  /** "(expr).xxx" / "f(x).rr": acha o começo da expressão e troca por webc_x3(expr) (o prelúdio tem as versões para float e vecN). */
  function repetirComponente(s) {
    const re = /\)\s*\.([xr])\1{1,3}\b/g;
    let m;
    while ((m = re.exec(s))) {
      let n = 0, j = m.index;
      for (; j >= 0; j--) { if (s[j] === ")") n++; else if (s[j] === "(" && --n === 0) break; }
      if (j < 0) continue;
      let ini = j;
      while (ini > 0 && /\w/.test(s[ini - 1])) ini--;
      const fn = s.slice(ini, j);
      if (/^(if|while|for|return|switch)$/.test(fn)) ini = j;
      const novo = `webc_x${m[0].length - m[0].indexOf(".") - 1}(${s.slice(ini, m.index + 1)})`;
      s = s.slice(0, ini) + novo + s.slice(m.index + m[0].length);
      re.lastIndex = ini + novo.length;
    }
    return s;
  }
  /** "x ? a : b" com x float ou int (o HLSL compara com 0): a condição vira webc_b(x), que aceita bool, int e float. */
  function condicoesBool(s) {
    let saida = "", ultimo = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== "?") continue;
      const linhaIni = s.lastIndexOf("\n", i) + 1;
      if (/^\s*#/.test(s.slice(linhaIni, i))) continue;
      let j = i - 1, n = 0;
      for (; j >= ultimo; j--) {
        const c = s[j];
        if (c === ")" || c === "]") n++;
        else if (c === "(" || c === "[") { if (n === 0) break; n--; }
        else if (n === 0 && (c === "," || c === ";" || c === "{" || c === "}" || c === "?" || c === ":")) break;
        else if (n === 0 && c === "=" && !/[=!<>]/.test(s[j - 1]) && s[j + 1] !== "=") break;
        else if (n === 0 && /\breturn$/.test(s.slice(Math.max(0, j - 6), j + 1)) && !/\w/.test(s[j + 1] || "")) { j++; break; }
      }
      const cond = s.slice(j + 1, i);
      if (!cond.trim()) continue;
      const lead = cond.match(/^\s*/)[0], trail = cond.match(/\s*$/)[0];
      saida += s.slice(ultimo, j + 1) + lead + "webc_b(" + cond.trim() + ")" + trail + "?";
      ultimo = i + 1;
    }
    saida += s.slice(ultimo);
    return ramosDoMesmoTipo(saida);
  }
  /** "c ? vetor : 1.0": o HLSL promove o número; aqui ele vira webc_like(vetor, 1.0), que devolve o tipo do outro ramo. */
  function ramosDoMesmoTipo(s) {
    const num = /^\s*-?[\d.]+\s*$/;
    for (let i = s.indexOf("?"), guarda = 0; i >= 0 && guarda < 5000; i = s.indexOf("?", i + 1), guarda++) {
      // o ramo "a": até o ":" do mesmo nível
      let j = i + 1, n = 0, q = 0;
      for (; j < s.length; j++) {
        const c = s[j];
        if ("([{".includes(c)) n++; else if (")]}".includes(c)) { if (n === 0) break; n--; }
        else if (n === 0 && c === "?") q++;
        else if (n === 0 && c === ":") { if (q === 0) break; q--; }
        else if (n === 0 && c === ";") break;
      }
      if (s[j] !== ":") continue;
      let k = j + 1; n = 0;
      for (; k < s.length; k++) {
        const c = s[k];
        if ("([{".includes(c)) n++; else if (")]}".includes(c)) { if (n === 0) break; n--; }
        else if (n === 0 && (c === "," || c === ";" || c === ":" || c === "?")) break;
      }
      const a = s.slice(i + 1, j), b = s.slice(j + 1, k);
      if (num.test(a) === num.test(b) || /\?/.test(a + b)) continue;
      const novo = num.test(b) ? `${a}: webc_like(${a.trim()}, ${b.trim()}) ` : ` webc_like(${b.trim()}, ${a.trim()}) :${b}`;
      s = s.slice(0, i + 1) + novo + s.slice(k);
    }
    return s;
  }
  /** "a % b": no HLSL vale para float; vira webc_mod(a, b) (o prelúdio tem as versões para int, float e vetores). */
  function trocarModulo(s) {
    return s.split("\n").map((linha) => {
      if (/^\s*#/.test(linha) || linha.indexOf("%") < 0) return linha;
      for (let guarda = 0, i; (i = linha.search(/%(?!=)/)) >= 0 && guarda < 20; guarda++) {
        let a = i - 1;
        while (a >= 0 && linha[a] === " ") a--;
        let ini = a;
        if (linha[a] === ")" || linha[a] === "]") {
          for (let n = 0; ini >= 0; ini--) { if (linha[ini] === ")" || linha[ini] === "]") n++; else if ((linha[ini] === "(" || linha[ini] === "[") && --n === 0) break; }
        }
        while (ini > 0 && /[\w.]/.test(linha[ini - 1])) ini--;
        let b = i + 1;
        while (linha[b] === " ") b++;
        let fim = b;
        if (linha[fim] === "-") fim++;
        while (fim < linha.length && /[\w.]/.test(linha[fim])) fim++;
        if (linha[fim] === "(" || linha[fim] === "[") {
          for (let n = 0; fim < linha.length; fim++) { if (linha[fim] === "(" || linha[fim] === "[") n++; else if ((linha[fim] === ")" || linha[fim] === "]") && --n === 0) { fim++; break; } }
        }
        if (ini < 0 || fim <= b || a < ini) break;
        linha = linha.slice(0, ini) + `webc_mod(${linha.slice(ini, a + 1)}, ${linha.slice(b, fim)})` + linha.slice(fim);
      }
      return linha;
    }).join("\n");
  }
  /** Os números inteiros viram float, menos nos índices [], nos for (int ...), em ints declarados e no pré-processador. */
  function numerosParaFloat(s) {
    return s.split("\n").map((linha) => {
      if (/^\s*#/.test(linha)) return linha;
      return linha.replace(/(^|[^\w.\]])(\d+)(?![\w.])/g, (m, a, n, pos, tudo) => {
        const antes = tudo.slice(0, pos + a.length);
        if (/\[\s*[\w+\-* ]*$/.test(antes) && !/\]/.test(antes.slice(antes.lastIndexOf("[")))) return m; // índice
        if (/\b(int|uint|ivec\d|uvec\d)\s+\w+\s*(\[\s*)?(=|<|>|<=|>=|\+=|-=)?\s*[\w\s()+*-]*$/.test(antes)) return m; // int x = 3
        if (/\bfor\s*\(\s*int\b[^;]*$/.test(antes) || /\bfor\s*\(\s*int\b[^)]*;\s*\w+\s*(<|<=|>|>=|!=)\s*$/.test(antes)) return m;
        if (/(<<|>>|&|\||\^|%)\s*$/.test(antes) || /\bcase\s*-?$/.test(antes)) return m;
        if (/\d\.?\d*[eE][-+]?$/.test(antes + (a === "-" || a === "+" ? "" : ""))) return m; // o expoente de 1.0e-10
        return a + n + ".0";
      });
    }).join("\n");
  }

  // ── o prelúdio: as peças do Unity ─────────────────────────────────────────

  // o lerp do HLSL aceita misturar escalar e vetor (e corta o vetor maior); o mix do GLSL não
  const LERPS = (() => {
    const T = ["float", "vec2", "vec3", "vec4"], sw = ["", ".x", ".xy", ".xyz"], out = [];
    T.forEach((a, i) => T.forEach((tt, k) => {
      const t = k === 0 || k === i ? "t" : k > i ? "t" + sw[i + 1] : null;
      if (t) out.push(`${a} webc_lerp(${a} a, ${a} b, ${tt} t) { return mix(a, b, ${t}); }`);
      if (i > 0 && (k === 0 || k === i)) {
        out.push(`${a} webc_lerp(float a, ${a} b, ${tt} t) { return mix(${a}(a), b, t); }`);
        out.push(`${a} webc_lerp(${a} a, float b, ${tt} t) { return mix(a, ${a}(b), t); }`);
      }
    }));
    return out.join("\n");
  })();

  const PRELUDIO_COMUM = `
#define UNITY_PI 3.14159265359
#define UNITY_TWO_PI 6.28318530718
#define UNITY_HALF_PI 1.57079632679
#define UNITY_INV_PI 0.31830988618
#define UNITY_NEAR_CLIP_VALUE (-1.0)
#define SHADER_API_GLES3 1
#define SHADER_API_MOBILE 1
#define UNITY_SHOULD_SAMPLE_SH 1
#define COMPUTE_EYEDEPTH(o) o = -(modelViewMatrix * vec4(v.vertex.xyz, 1.0)).z
#define COMPUTE_VIEW_NORMAL normalize(normalMatrix * v.normal)
#define SHADER_TARGET 30
#define UNITY_COLORSPACE_GAMMA_OFF 1
#define UNITY_SETUP_INSTANCE_ID(x)
#define UNITY_TRANSFER_INSTANCE_ID(a, b)
#define UNITY_VERTEX_INPUT_INSTANCE_ID
#define UNITY_VERTEX_OUTPUT_STEREO
#define UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(x)
#define UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(x)
#define UNITY_INITIALIZE_OUTPUT(t, x)
#define UNITY_FOG_COORDS(n)
#define UNITY_TRANSFER_FOG(o, p)
#define UNITY_APPLY_FOG(c, col)
#define UNITY_APPLY_FOG_COLOR(c, col, f)
#define UNITY_SHADOW_COORDS(n)
#define SHADOW_COORDS(n)
#define LIGHTING_COORDS(a, b)
#define UNITY_LIGHTING_COORDS(a, b)
#define TRANSFER_SHADOW(o)
#define UNITY_TRANSFER_SHADOW(o, c)
#define TRANSFER_VERTEX_TO_FRAGMENT(o)
#define UNITY_TRANSFER_LIGHTING(o, c)
#define SHADOW_ATTENUATION(i) 1.0
#define LIGHT_ATTENUATION(i) 1.0
#define UNITY_LIGHT_ATTENUATION(a, i, w) float a = 1.0
#define INTERNAL_DATA
#define UNITY_DECLARE_DEPTH_TEXTURE(t) uniform sampler2D t
#define UNITY_DECLARE_SCREENSPACE_TEXTURE(t) uniform sampler2D t
#define UNITY_DECLARE_TEX2D(t) uniform sampler2D t
#define UNITY_DECLARE_TEX2D_NOSAMPLER(t) uniform sampler2D t
#define UNITY_SAMPLE_TEX2D(t, uv) texture(t, uv)
#define UNITY_SAMPLE_TEX2D_SAMPLER(t, s, uv) texture(t, uv)
#define UNITY_SAMPLE_SCREENSPACE_TEXTURE(t, uv) texture(t, (uv).xy)
#define UNITY_SAMPLE_DEPTH(x) ((x).r)
#define SAMPLE_DEPTH_TEXTURE(t, uv) (texture(t, (uv).xy).r)
#define SAMPLE_DEPTH_TEXTURE_PROJ(t, uv) (textureProj(t, uv).r)
#define UNITY_PROJ_COORD(a) (a)
#define _WorldSpaceCameraPos cameraPosition
#define unity_ObjectToWorld modelMatrix
#define unity_WorldToObject webc_worldToObject
#define UNITY_MATRIX_M modelMatrix
#define UNITY_MATRIX_V viewMatrix
#define UNITY_MATRIX_P projectionMatrix
#define UNITY_MATRIX_MV modelViewMatrix
#define UNITY_MATRIX_VP (projectionMatrix * viewMatrix)
#define UNITY_MATRIX_MVP (projectionMatrix * modelViewMatrix)
#define UNITY_MATRIX_I_V inverse(viewMatrix)
#define UNITY_MATRIX_IT_MV transpose(inverse(modelViewMatrix))
#define unity_MatrixV viewMatrix
#define unity_MatrixVP (projectionMatrix * viewMatrix)
#define unity_CameraProjection projectionMatrix
#define glstate_matrix_projection projectionMatrix
#define unity_ColorSpaceLuminance vec4(0.0396819152, 0.458021790, 0.00609653955, 1.0)
uniform vec4 _Time;
uniform vec4 _SinTime;
uniform vec4 _CosTime;
uniform vec4 unity_DeltaTime;
uniform vec4 _ScreenParams;
uniform vec4 _ProjectionParams;
uniform vec4 _ZBufferParams;
uniform vec4 unity_OrthoParams;
uniform vec4 _WorldSpaceLightPos0;
uniform vec4 _LightColor0;
uniform vec4 unity_AmbientSky;
uniform vec4 unity_AmbientEquator;
uniform vec4 unity_AmbientGround;
uniform vec4 unity_FogColor;
uniform vec4 unity_FogParams;
uniform mat4 webc_worldToObject;
uniform sampler2D _CameraDepthTexture;
uniform sampler2D _GrabTexture;
uniform sampler2D _AudioTexture;
uniform samplerCube unity_SpecCube0;
uniform vec4 unity_SpecCube0_HDR;
#define unity_SpecCube1 unity_SpecCube0
#define unity_SpecCube1_HDR unity_SpecCube0_HDR
#define unity_SpecCube0_BoxMin vec4(-10000.0)
#define unity_SpecCube0_BoxMax vec4(10000.0)
#define unity_SpecCube0_ProbePosition vec4(0.0)
#define unity_SpecCube1_BoxMin vec4(-10000.0)
#define unity_SpecCube1_BoxMax vec4(10000.0)
#define unity_SpecCube1_ProbePosition vec4(0.0)
float webc_saturate(float x) { return clamp(x, 0.0, 1.0); }
vec2 webc_saturate(vec2 x) { return clamp(x, 0.0, 1.0); }
vec3 webc_saturate(vec3 x) { return clamp(x, 0.0, 1.0); }
vec4 webc_saturate(vec4 x) { return clamp(x, 0.0, 1.0); }
#undef saturate
#define saturate webc_saturate
${LERPS}
bool IsGammaSpace() { return false; }
vec4 UnityObjectToClipPos(vec3 p) { return projectionMatrix * modelViewMatrix * vec4(p, 1.0); }
vec4 UnityObjectToClipPos(vec4 p) { return projectionMatrix * modelViewMatrix * vec4(p.xyz, 1.0); }
vec3 UnityObjectToViewPos(vec3 p) { return (modelViewMatrix * vec4(p, 1.0)).xyz; }
vec3 UnityObjectToViewPos(vec4 p) { return (modelViewMatrix * vec4(p.xyz, 1.0)).xyz; }
vec4 UnityWorldToClipPos(vec3 p) { return projectionMatrix * viewMatrix * vec4(p, 1.0); }
vec4 UnityViewToClipPos(vec3 p) { return projectionMatrix * vec4(p, 1.0); }
vec3 UnityObjectToWorldNormal(vec3 n) { return normalize(mat3(modelMatrix) * n); }
vec3 UnityObjectToWorldDir(vec3 d) { return normalize(mat3(modelMatrix) * d); }
vec3 UnityWorldToObjectDir(vec3 d) { return normalize(mat3(webc_worldToObject) * d); }
vec3 UnityWorldSpaceViewDir(vec3 p) { return cameraPosition - p; }
vec3 WorldSpaceViewDir(vec4 p) { return cameraPosition - (modelMatrix * p).xyz; }
vec3 ObjSpaceViewDir(vec4 p) { return (webc_worldToObject * vec4(cameraPosition, 1.0)).xyz - p.xyz; }
vec3 UnityWorldSpaceLightDir(vec3 p) { return _WorldSpaceLightPos0.xyz; }
vec3 WorldSpaceLightDir(vec4 p) { return _WorldSpaceLightPos0.xyz; }
vec3 ObjSpaceLightDir(vec4 p) { return mat3(webc_worldToObject) * _WorldSpaceLightPos0.xyz; }
vec4 ComputeScreenPos(vec4 c) { vec4 o = c * 0.5; o.xy = vec2(o.x, o.y) + o.w; o.zw = c.zw; return o; }
vec4 ComputeNonStereoScreenPos(vec4 c) { return ComputeScreenPos(c); }
vec4 ComputeGrabScreenPos(vec4 c) { return ComputeScreenPos(c); }
float LinearEyeDepth(float z) { return 1.0 / (_ZBufferParams.z * z + _ZBufferParams.w); }
float Linear01Depth(float z) { return 1.0 / (_ZBufferParams.x * z + _ZBufferParams.y); }
vec3 UnpackNormal(vec4 n) { return normalize(n.xyz * 2.0 - 1.0); }
vec3 UnpackScaleNormal(vec4 n, float s) { vec3 r = n.xyz * 2.0 - 1.0; r.xy *= s; return normalize(r); }
vec3 DecodeHDR(vec4 d, vec4 h) { return d.rgb; }
vec3 GammaToLinearSpace(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
vec3 LinearToGammaSpace(vec3 c) { return pow(max(c, 0.0), vec3(1.0 / 2.2)); }
float GammaToLinearSpaceExact(float c) { return pow(max(c, 0.0), 2.2); }
float Luminance(vec3 c) { return dot(c, vec3(0.2125, 0.7154, 0.0721)); }
vec2 webc_x2(float x) { return vec2(x); } vec2 webc_x2(vec2 x) { return vec2(x.x); } vec2 webc_x2(vec3 x) { return vec2(x.x); } vec2 webc_x2(vec4 x) { return vec2(x.x); }
vec3 webc_x3(float x) { return vec3(x); } vec3 webc_x3(vec2 x) { return vec3(x.x); } vec3 webc_x3(vec3 x) { return vec3(x.x); } vec3 webc_x3(vec4 x) { return vec3(x.x); }
vec4 webc_x4(float x) { return vec4(x); } vec4 webc_x4(vec2 x) { return vec4(x.x); } vec4 webc_x4(vec3 x) { return vec4(x.x); } vec4 webc_x4(vec4 x) { return vec4(x.x); }
vec3 ShadeSH9(vec4 n) { return mix(unity_AmbientGround.rgb, unity_AmbientSky.rgb, n.y * 0.5 + 0.5); }
vec3 webc_ambiente(vec3 n) { return mix(unity_AmbientGround.rgb, unity_AmbientSky.rgb, n.y * 0.5 + 0.5); }
struct UnityLight { vec3 color; vec3 dir; float ndotl; };
struct UnityIndirect { vec3 diffuse; vec3 specular; };
struct UnityGI { UnityLight light; UnityIndirect indirect; };
struct UnityGIInput { UnityLight light; vec3 worldPos; vec3 worldViewDir; float atten; vec3 ambient; vec4 lightmapUV; vec4 probeHDR[2]; vec4 boxMin[2]; vec4 boxMax[2]; vec4 probePosition[2]; };
struct Unity_GlossyEnvironmentData { float roughness; vec3 reflUVW; };
int webc_mod(int a, int b) { return a % b; } int webc_mod(int a, float b) { return a % int(b); } uint webc_mod(uint a, uint b) { return a % b; }
float webc_mod(float a, float b) { return a - b * trunc(a / b); } float webc_mod(float a, int b) { return webc_mod(a, float(b)); }
vec2 webc_mod(vec2 a, float b) { return a - b * trunc(a / b); } vec3 webc_mod(vec3 a, float b) { return a - b * trunc(a / b); } vec4 webc_mod(vec4 a, float b) { return a - b * trunc(a / b); }
vec2 webc_mod(vec2 a, vec2 b) { return a - b * trunc(a / b); } vec3 webc_mod(vec3 a, vec3 b) { return a - b * trunc(a / b); } vec4 webc_mod(vec4 a, vec4 b) { return a - b * trunc(a / b); }
float webc_like(float x, float v) { return v; } vec2 webc_like(vec2 x, float v) { return vec2(v); } vec3 webc_like(vec3 x, float v) { return vec3(v); } vec4 webc_like(vec4 x, float v) { return vec4(v); } int webc_like(int x, float v) { return int(v); }
float webc_pow(float a, float b) { return pow(a, b); } vec2 webc_pow(vec2 a, vec2 b) { return pow(a, b); } vec3 webc_pow(vec3 a, vec3 b) { return pow(a, b); } vec4 webc_pow(vec4 a, vec4 b) { return pow(a, b); }
vec2 webc_pow(vec2 a, float b) { return pow(a, vec2(b)); } vec3 webc_pow(vec3 a, float b) { return pow(a, vec3(b)); } vec4 webc_pow(vec4 a, float b) { return pow(a, vec4(b)); }
vec2 webc_pow(float a, vec2 b) { return pow(vec2(a), b); } vec3 webc_pow(float a, vec3 b) { return pow(vec3(a), b); } vec4 webc_pow(float a, vec4 b) { return pow(vec4(a), b); }
vec3 webc_pow(vec4 a, vec3 b) { return pow(a.xyz, b); } vec2 webc_pow(vec4 a, vec2 b) { return pow(a.xy, b); } vec2 webc_pow(vec3 a, vec2 b) { return pow(a.xy, b); }
bool webc_b(bool v) { return v; } bool webc_b(float v) { return v != 0.0; } bool webc_b(int v) { return v != 0; } bool webc_b(uint v) { return v != 0u; }
bool webc_any(float v) { return v != 0.0; } bool webc_any(vec2 v) { return any(notEqual(v, vec2(0.0))); } bool webc_any(vec3 v) { return any(notEqual(v, vec3(0.0))); } bool webc_any(vec4 v) { return any(notEqual(v, vec4(0.0))); }
bool webc_any(bvec2 v) { return any(v); } bool webc_any(bvec3 v) { return any(v); } bool webc_any(bvec4 v) { return any(v); }
bool webc_all(float v) { return v != 0.0; } bool webc_all(vec2 v) { return all(notEqual(v, vec2(0.0))); } bool webc_all(vec3 v) { return all(notEqual(v, vec3(0.0))); } bool webc_all(vec4 v) { return all(notEqual(v, vec4(0.0))); }
bool webc_all(bvec2 v) { return all(v); } bool webc_all(bvec3 v) { return all(v); } bool webc_all(bvec4 v) { return all(v); }
float Pow5(float x) { return x * x * x * x * x; }
vec2 Pow5(vec2 x) { return x * x * x * x * x; }
vec3 Pow5(vec3 x) { return x * x * x * x * x; }
float LambertTerm(vec3 n, vec3 l) { return max(0.0, dot(n, l)); }
float DotClamped(vec3 a, vec3 b) { return max(0.0, dot(a, b)); }
float SmithJointGGXVisibilityTerm(float nl, float nv, float r) { float lv = nl * (nv * (1.0 - r) + r), ll = nv * (nl * (1.0 - r) + r); return 0.5 / (lv + ll + 1e-5); }
float GGXTerm(float nh, float r) { float a2 = r * r, d = (nh * a2 - nh) * nh + 1.0; return UNITY_INV_PI * a2 / (d * d + 1e-7); }
vec3 FresnelTerm(vec3 f0, float c) { return f0 + (1.0 - f0) * Pow5(1.0 - c); }
vec3 FresnelLerp(vec3 f0, vec3 f90, float c) { return mix(f0, f90, Pow5(1.0 - c)); }
vec3 FresnelLerp(vec3 f0, float f90, float c) { return mix(f0, vec3(f90), Pow5(1.0 - c)); }
float FresnelTerm(float f0, float c) { return f0 + (1.0 - f0) * Pow5(1.0 - c); }
vec3 FresnelLerpFast(vec3 f0, vec3 f90, float c) { float t = pow(1.0 - c, 4.0); return mix(f0, f90, t); }
float OneMinusReflectivityFromMetallic(float m) { return 0.96 - m * 0.96; }
vec3 DiffuseAndSpecularFromMetallic(vec3 a, float m, out vec3 spec, out float omr) { spec = mix(vec3(0.04), a, m); omr = OneMinusReflectivityFromMetallic(m); return a * omr; }
vec3 DiffuseAndSpecularFromMetallic(vec3 a, vec3 m, out vec3 spec, out float omr) { return DiffuseAndSpecularFromMetallic(a, m.x, spec, omr); }
vec3 EnergyConservationBetweenDiffuseAndSpecular(vec3 a, vec3 spec, out float omr) { omr = 1.0 - max(max(spec.r, spec.g), spec.b); return a * omr; }
float SpecularStrength(vec3 spec) { return max(max(spec.r, spec.g), spec.b); }
float PerceptualRoughnessToRoughness(float p) { return p * p; }
float SmoothnessToPerceptualRoughness(float s) { return 1.0 - s; }
vec3 Unity_GlossyEnvironment(samplerCube t, vec4 hdr, Unity_GlossyEnvironmentData g) { return mix(texture(t, g.reflUVW).rgb, webc_ambiente(g.reflUVW), g.roughness * 0.6); }
UnityGI UnityGlobalIllumination(UnityGIInput d, float occ, vec3 n) { UnityGI gi; gi.light = d.light; gi.indirect.diffuse = webc_ambiente(n) * occ; gi.indirect.specular = vec3(0.0); return gi; }
UnityGI UnityGlobalIllumination(UnityGIInput d, float occ, vec3 n, Unity_GlossyEnvironmentData g) { UnityGI gi = UnityGlobalIllumination(d, occ, n); gi.indirect.specular = Unity_GlossyEnvironment(unity_SpecCube0, unity_SpecCube0_HDR, g) * occ; return gi; }
UnityGI UnityGI_Base(UnityGIInput d, float occ, vec3 n) { return UnityGlobalIllumination(d, occ, n); }
#define UnityMetaVertexPosition(a, b, c, d, e) UnityObjectToClipPos(a)
#define TRANSFER_SHADOW_CASTER(o)
#define TRANSFER_SHADOW_CASTER_NORMALOFFSET(o)
#define SHADOW_CASTER_FRAGMENT(i) return vec4(0.0);
#define V2F_SHADOW_CASTER vec4 pos
struct SurfaceOutput { vec3 Albedo; vec3 Normal; vec3 Emission; float Specular; float Gloss; float Alpha; };
struct SurfaceOutputStandard { vec3 Albedo; vec3 Normal; vec3 Emission; float Metallic; float Smoothness; float Occlusion; float Alpha; };
struct SurfaceOutputStandardSpecular { vec3 Albedo; vec3 Specular; vec3 Normal; vec3 Emission; float Smoothness; float Occlusion; float Alpha; };
struct appdata_base { vec4 vertex; vec3 normal; vec4 texcoord; };
struct appdata_tan { vec4 vertex; vec4 tangent; vec3 normal; vec4 texcoord; };
struct appdata_full { vec4 vertex; vec4 tangent; vec3 normal; vec4 texcoord; vec4 texcoord1; vec4 texcoord2; vec4 texcoord3; vec4 color; };
struct appdata_img { vec4 vertex; vec2 texcoord; };
mat3 webc_TBN = mat3(1.0);
#define WorldNormalVector(data, n) (webc_TBN * (n))
#define WorldReflectionVector(data, n) reflect(-webc_viewDirGlobal, webc_TBN * (n))
vec3 webc_viewDirGlobal = vec3(0.0, 0.0, 1.0);
`;
  // (no fragmento, o three.js não declara as matrizes do objeto e da câmera; as funções do Unity usam)
  const MATRIZES_FRAGMENTO = "uniform mat4 modelMatrix;\nuniform mat4 modelViewMatrix;\nuniform mat4 projectionMatrix;\nuniform mat3 normalMatrix;\n";
  // no vértice o clip() não faz nada (o código do frag vai junto, mas só roda no fragmento)
  const PRELUDIO_VERTICE = `
void clip(float x) {} void clip(vec2 x) {} void clip(vec3 x) {} void clip(vec4 x) {}
`;
  const PRELUDIO_FRAGMENTO = `
void clip(float x) { if (x < 0.0) discard; }
void clip(vec2 x) { if (any(lessThan(x, vec2(0.0)))) discard; }
void clip(vec3 x) { if (any(lessThan(x, vec3(0.0)))) discard; }
void clip(vec4 x) { if (any(lessThan(x, vec4(0.0)))) discard; }
`;

  // ── montar o shader ─────────────────────────────────────────────────────

  /** As declarações globais sem "uniform" (no HLSL, uma variável global é uniform). */
  function globaisComoUniform(codigo, jaTem) {
    // "sampler2D _A; float4 _B;" e "float _A, _B;" numa linha só: uma declaração por linha
    let prof0 = 0;
    const linhas = codigo.split("\n").flatMap((l) => {
      const ini = prof0;
      for (const ch of l) { if (ch === "{") prof0++; else if (ch === "}") prof0--; }
      if (ini !== 0 || /^\s*#/.test(l) || /[{}()=]/.test(l)) return [l];
      const partes = l.split(";").map((x) => x.trim()).filter(Boolean);
      if (!partes.length || !/;\s*$/.test(l)) return [l];
      return partes.flatMap((d) => {
        const m = /^((?:uniform\s+)?(?:const\s+)?\w+)\s+([\w\s,\[\]]+)$/.exec(d);
        return m && m[2].includes(",") ? m[2].split(",").map((n) => `${m[1]} ${n.trim()};`) : [d + ";"];
      });
    });
    let prof = 0;
    const declaradas = new Set(), tipos = (declaradas.tipos = {});
    const saida = linhas.map((l) => {
      const ini = prof;
      for (const ch of l) { if (ch === "{") prof++; else if (ch === "}") prof--; }
      if (ini !== 0 || /^\s*#/.test(l)) return l;
      const m = /^\s*(uniform\s+)?(const\s+)?(vec[234]|mat[234](?:x[234])?|float|int|uint|bool|ivec[234]|sampler2D|samplerCube|sampler3D)\s+(\w+)\s*(\[[^\]]*\])?\s*(=[^;]*)?;\s*$/.exec(l);
      if (!m) return l;
      const [, uni, cst, tipo, nome, arr, valor] = m;
      if (cst) return l;
      if (valor && !uni) return l.replace(/^\s*/, ""); // global com valor: fica uma variável comum
      if (declaradas.has(nome) || jaTem.has(nome)) return ""; // (declarada duas vezes: no CGINCLUDE e na passada)
      declaradas.add(nome);
      tipos[nome] = arr ? "" : tipo;
      return `uniform ${tipo} ${nome}${arr || ""};`;
    });
    return { codigo: saida.join("\n"), uniforms: declaradas };
  }
  const UNIFORMS_DO_PRELUDIO = new Set(["_Time", "_SinTime", "_CosTime", "unity_DeltaTime", "_ScreenParams", "_ProjectionParams", "_ZBufferParams", "unity_OrthoParams", "_WorldSpaceLightPos0", "_LightColor0",
    "unity_AmbientSky", "unity_AmbientEquator", "unity_AmbientGround", "unity_FogColor", "unity_FogParams", "webc_worldToObject", "_CameraDepthTexture", "_GrabTexture", "_AudioTexture", "unity_SpecCube0", "unity_SpecCube0_HDR"]);

  /** Os campos de uma struct: [{tipo, nome, semantica}] (do código ainda com as semânticas). */
  function camposDaStruct(codigoOriginal, nome) {
    const m = new RegExp("\\bstruct\\s+" + nome + "\\s*\\{([\\s\\S]*?)\\}\\s*;").exec(codigoOriginal);
    if (!m) return null;
    return m[1].split(";").map((d) => d.replace(/\b(nointerpolation|linear|centroid|noperspective|sample)\b/g, "").trim()).filter(Boolean).map((d) => {
      const r = /^([A-Za-z_]\w*)\s+(\w+)\s*(?:\[\s*\d+\s*\])?\s*(?::\s*(\w+))?$/.exec(d.replace(/\s+/g, " "));
      return r ? { tipo: r[1], nome: r[2], semantica: (r[3] || "").toUpperCase() } : null;
    }).filter(Boolean);
  }
  const tipoGlsl = (t) => hlslParaGlsl(t + " x;", []).replace(/\s*x\s*;\s*$/, "").trim();

  /** As linhas de skinning e formas do rosto do three.js (num ShaderMaterial elas funcionam igual). */
  const PELE_PARS = "#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\n";
  const PELE_MAIN = "vec3 transformed = vec3(position);\nvec3 objectNormal = vec3(normal);\n#include <morphnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>\n";
  const ATRIBUTOS = "#ifdef USE_TANGENT\nattribute vec4 tangent;\n#endif\n#ifdef USE_COLOR_ALPHA\nattribute vec4 color;\n#elif defined(USE_COLOR)\nattribute vec3 color;\n#endif\n";
  const tangente = "\n#ifdef USE_TANGENT\n vec4(tangent.xyz, tangent.w)\n#else\n vec4(1.0, 0.0, 0.0, 1.0)\n#endif\n";
  const corDoVertice = "\n#if defined(USE_COLOR_ALPHA)\n color\n#elif defined(USE_COLOR)\n vec4(color, 1.0)\n#else\n vec4(1.0)\n#endif\n";

  /** O que cada semântica de entrada (appdata) recebe. */
  function entradaPorSemantica(sem, tipo, ceu) {
    const t = tipo.replace(/^float$/, "float");
    const cortar = (expr, n) => (t === "vec4" ? expr : t === "vec3" ? `(${expr}).xyz` : t === "vec2" ? `(${expr}).xy` : `(${expr}).x`);
    if (/^POSITION/.test(sem)) return cortar("vec4(transformed, 1.0)");
    if (/^NORMAL/.test(sem)) return t === "vec4" ? "vec4(objectNormal, 0.0)" : "objectNormal";
    if (/^TANGENT/.test(sem)) return cortar(tangente);
    if (/^COLOR/.test(sem)) return cortar(corDoVertice);
    if (ceu && /^TEXCOORD\d?$/.test(sem)) return cortar("vec4(transformed, 1.0)"); // (no céu do Unity, a "uv" é a direção)
    if (/^TEXCOORD0?$/.test(sem)) return cortar("vec4(uv, 0.0, 0.0)");
    if (/^TEXCOORD1$/.test(sem)) return cortar("vec4(webc_uv1, 0.0, 0.0)");
    if (/^TEXCOORD\d$/.test(sem)) return cortar("vec4(uv, 0.0, 0.0)");
    return null;
  }

  /** Monta o par vértice/fragmento de um shader vert/frag. */
  function montarVertFrag(fonte, corpo, nomeVert, nomeFrag, ceu = false) {
    corpo = corpo.replace(/\bstruct\s+(\w+)\s+(?=[A-Za-z_])/g, "$1 ");
    const glsl = hlslParaGlsl(corpo, []);
    const vertRet = (new RegExp("\\b(\\w+)\\s+" + nomeVert + "\\s*\\(\\s*(?:in\\s+)?(\\w+)\\s+\\w+").exec(corpo) || []);
    const v2fNome = vertRet[1], appNome = vertRet[2];
    if (!v2fNome || !appNome) throw new Error("não achei a função de vértice " + nomeVert);
    const fragSig = new RegExp("\\b(\\w+)\\s+" + nomeFrag + "\\s*\\(([^)]*)\\)").exec(corpo);
    if (!fragSig) throw new Error("não achei a função de fragmento " + nomeFrag);
    const embutidas = { appdata_full: [["vertex", "POSITION", "vec4"], ["tangent", "TANGENT", "vec4"], ["normal", "NORMAL", "vec3"], ["texcoord", "TEXCOORD0", "vec4"], ["texcoord1", "TEXCOORD1", "vec4"], ["texcoord2", "TEXCOORD2", "vec4"], ["texcoord3", "TEXCOORD3", "vec4"], ["color", "COLOR", "vec4"]],
      appdata_base: [["vertex", "POSITION", "vec4"], ["normal", "NORMAL", "vec3"], ["texcoord", "TEXCOORD0", "vec4"]], appdata_tan: [["vertex", "POSITION", "vec4"], ["tangent", "TANGENT", "vec4"], ["normal", "NORMAL", "vec3"], ["texcoord", "TEXCOORD0", "vec4"]], appdata_img: [["vertex", "POSITION", "vec4"], ["texcoord", "TEXCOORD0", "vec2"]] };
    const app = embutidas[appNome] ? embutidas[appNome].map(([nome, semantica, tipo]) => ({ nome, semantica, tipo })) : (camposDaStruct(corpo, appNome) || []).map((c) => ({ ...c, tipo: tipoGlsl(c.tipo) }));
    const v2f = (camposDaStruct(corpo, v2fNome) || []).map((c) => ({ ...c, tipo: tipoGlsl(c.tipo) }));
    if (!v2f.length) throw new Error("não achei a estrutura " + v2fNome);
    const posicao = v2f.find((c) => /^(SV_POSITION|POSITION)$/.test(c.semantica)) || v2f.find((c) => c.nome === "pos" || c.nome === "vertex");
    const varyings = v2f.filter((c) => c !== posicao && !/^(int|uint|ivec|uvec|bool)/.test(c.tipo));
    const decl = varyings.map((c) => `varying ${c.tipo} webc_v_${c.nome};`).join("\n");
    const { codigo, uniforms } = globaisComoUniform(glsl, UNIFORMS_DO_PRELUDIO);
    const preencheApp = app.map((c) => { const e = entradaPorSemantica(c.semantica || "", c.tipo, ceu); return e ? `webc_a.${c.nome} = ${e};` : ""; }).join("\n");
    const vertex = `${ATRIBUTOS}attribute vec2 webc_uv1_attr;\n${PELE_PARS}${PRELUDIO_COMUM}${PRELUDIO_VERTICE}\n${decl}\n#define webc_uv1 uv\n${codigo}\nvoid main() {\n${PELE_MAIN}${appNome} webc_a;\n${preencheApp}\n${v2fNome} webc_o = ${nomeVert}(webc_a);\n` +
      varyings.map((c) => `webc_v_${c.nome} = webc_o.${c.nome};`).join("\n") + `\ngl_Position = ${posicao ? "webc_o." + posicao.nome : "UnityObjectToClipPos(transformed)"};\n}\n`;
    // o fragmento: monta a struct de entrada e chama frag (com VPOS/VFACE, se pedir)
    const params = fragSig[2].split(",").map((p) => p.trim()).filter(Boolean);
    const args = params.map((p, i) => {
      if (i === 0) return "webc_i";
      if (/VPOS|SV_POSITION/i.test(p)) return "gl_FragCoord";
      if (/VFACE|SV_IsFrontFace/i.test(p)) return /bool/.test(p) ? "gl_FrontFacing" : "(gl_FrontFacing ? 1.0 : -1.0)";
      return "0.0";
    });
    const fragment = `${MATRIZES_FRAGMENTO}${PRELUDIO_COMUM}${PRELUDIO_FRAGMENTO}\n${decl}\n${codigo}\nvoid main() {\n${v2fNome} webc_i;\n` + (posicao ? `webc_i.${posicao.nome} = gl_FragCoord;\n` : "") +
      varyings.map((c) => `webc_i.${c.nome} = webc_v_${c.nome};`).join("\n") + `\nvec4 webc_c = vec4(${nomeFrag}(${args.join(", ")}));\ngl_FragColor = linearToOutputTexel(webc_c);\n}\n`;
    return { vertex, fragment, uniforms };
  }

  /** Monta um surface shader: a função surf roda, a luz é feita aqui (ou pela função de luz do shader). */
  function montarSurface(corpo, pragma) {
    const partes = pragma.trim().split(/\s+/);
    const surfNome = partes[0], modelo = partes[1] || "Standard", opcoes = partes.slice(2);
    const vertOpt = (opcoes.find((o) => /^vertex:/.test(o)) || "").split(":")[1];
    const alfa = opcoes.some((o) => /^(alpha|keepalpha|alpha:\w+|decal:\w+)$/.test(o));
    const glsl = hlslParaGlsl(corpo, []);
    const surfSig = new RegExp("void\\s+" + surfNome + "\\s*\\(\\s*(?:in\\s+)?(\\w+)\\s+\\w+\\s*,\\s*inout\\s+(\\w+)\\s+\\w+").exec(corpo);
    if (!surfSig) throw new Error("não achei a função surf " + surfNome);
    const inputNome = surfSig[1], saidaNome = surfSig[2];
    const input = (camposDaStruct(corpo, inputNome) || []).map((c) => ({ ...c, tipo: tipoGlsl(c.tipo) }));
    const saida = camposDaStruct(corpo, saidaNome) || (/^SurfaceOutputStandardSpecular$/.test(saidaNome) ? [{ nome: "Albedo" }, { nome: "Specular" }, { nome: "Normal" }, { nome: "Emission" }, { nome: "Smoothness" }, { nome: "Occlusion" }, { nome: "Alpha" }]
      : /^SurfaceOutputStandard$/.test(saidaNome) ? [{ nome: "Albedo" }, { nome: "Normal" }, { nome: "Emission" }, { nome: "Metallic" }, { nome: "Smoothness" }, { nome: "Occlusion" }, { nome: "Alpha" }]
        : [{ nome: "Albedo" }, { nome: "Normal" }, { nome: "Emission" }, { nome: "Specular" }, { nome: "Gloss" }, { nome: "Alpha" }]);
    const temCampo = (n) => saida.some((c) => c.nome === n);
    const { codigo, uniforms } = globaisComoUniform(glsl, UNIFORMS_DO_PRELUDIO);
    // a função de luz do shader (LightingXxx), se tiver
    const luz = new RegExp("\\b(?:vec4|float4|half4|fixed4)\\s+Lighting" + modelo + "\\s*\\(([^)]*)\\)").exec(corpo);
    const temGI = new RegExp("void\\s+Lighting" + modelo + "_GI\\s*\\(").test(corpo);
    const varyings = "varying vec2 webc_uv;\nvarying vec2 webc_uv2;\nvarying vec3 webc_worldPos;\nvarying vec3 webc_worldNormal;\nvarying vec4 webc_screenPos;\nvarying vec4 webc_color;\nvarying vec4 webc_tangent;\n";
    const vertex = `${ATRIBUTOS}${PELE_PARS}${PRELUDIO_COMUM}${PRELUDIO_VERTICE}\n${varyings}\n${codigo}\nvoid main() {\n${PELE_MAIN}` +
      (vertOpt ? `appdata_full webc_a; webc_a.vertex = vec4(transformed, 1.0); webc_a.normal = objectNormal; webc_a.tangent = ${tangente}; webc_a.texcoord = vec4(uv, 0.0, 0.0); webc_a.texcoord1 = vec4(uv, 0.0, 0.0); webc_a.texcoord2 = vec4(0.0); webc_a.texcoord3 = vec4(0.0); webc_a.color = ${corDoVertice};\n` +
        (new RegExp("void\\s+" + vertOpt + "\\s*\\([^,)]*,").test(corpo) ? `${inputNome} webc_dummy; ${vertOpt}(webc_a, webc_dummy);\n` : `${vertOpt}(webc_a);\n`) + "transformed = webc_a.vertex.xyz; objectNormal = webc_a.normal;\n" : "") +
      `vec4 webc_wp = modelMatrix * vec4(transformed, 1.0);\nwebc_worldPos = webc_wp.xyz;\nwebc_worldNormal = normalize(mat3(modelMatrix) * objectNormal);\nvec4 webc_t = ${tangente};\nwebc_tangent = vec4(normalize(mat3(modelMatrix) * webc_t.xyz), webc_t.w);\n` +
      `gl_Position = projectionMatrix * viewMatrix * webc_wp;\nwebc_screenPos = ComputeScreenPos(gl_Position);\nwebc_uv = uv;\nwebc_uv2 = uv;\nwebc_color = ${corDoVertice};\n}\n`;
    // a entrada da surf
    const ST = (nome) => (uniforms.has(nome + "_ST") ? ` * ${nome}_ST.xy + ${nome}_ST.zw` : "");
    const preencher = input.map((c) => {
      if (/^uv_/.test(c.nome)) return `webc_i.${c.nome} = ${c.tipo === "vec2" ? "" : c.tipo + "("}webc_uv${ST(c.nome.slice(3))}${c.tipo === "vec2" ? "" : ", 0.0" + (c.tipo === "vec4" ? ", 0.0" : "") + ")"};`;
      if (/^uv2_/.test(c.nome)) return `webc_i.${c.nome} = webc_uv2${ST(c.nome.slice(4))};`;
      if (/^uv3_|^uv4_/.test(c.nome)) return `webc_i.${c.nome} = webc_uv;`;
      if (c.nome === "worldPos") return "webc_i.worldPos = webc_worldPos;";
      if (c.nome === "worldNormal") return "webc_i.worldNormal = webc_n;";
      if (c.nome === "worldRefl") return "webc_i.worldRefl = reflect(-webc_v, webc_n);";
      if (c.nome === "viewDir") return "webc_i.viewDir = webc_v;";
      if (c.nome === "screenPos") return "webc_i.screenPos = webc_screenPos;";
      if (c.nome === "color" || /vertexColor/i.test(c.nome)) return `webc_i.${c.nome} = ${c.tipo === "vec3" ? "webc_color.rgb" : "webc_color"};`;
      if (c.nome === "vface" || c.nome === "ASEVFace") return `webc_i.${c.nome} = gl_FrontFacing ? 1.0 : -1.0;`;
      return "";
    }).join("\n");
    const zerar = saida.map((c) => ({ Albedo: "webc_o.Albedo = vec3(0.0);", Normal: "webc_o.Normal = vec3(0.0, 0.0, 1.0);", Emission: "webc_o.Emission = vec3(0.0);", Alpha: "webc_o.Alpha = 1.0;",
      Metallic: "webc_o.Metallic = 0.0;", Smoothness: "webc_o.Smoothness = 0.0;", Occlusion: "webc_o.Occlusion = 1.0;", Gloss: "webc_o.Gloss = 0.0;", Specular: (c.tipo && /3|4/.test(c.tipo)) || saidaNome === "SurfaceOutputStandardSpecular" ? "webc_o.Specular = vec3(0.0);" : "webc_o.Specular = 0.0;" })[c.nome] || "").join("\n");
    // a luz
    let luzCodigo;
    if (luz) {
      const params = luz[1].split(",").map((p) => p.trim());
      const dados = temGI ? `UnityGIInput webc_d; webc_d.light = webc_gi.light; webc_d.worldPos = webc_worldPos; webc_d.worldViewDir = webc_v; webc_d.atten = 1.0; webc_d.ambient = webc_ambiente(webc_n);\nLighting${modelo}_GI(webc_o, webc_d, webc_gi);\n` : "";
      const chamada = params.length >= 3 && /UnityGI/.test(params[2]) ? `Lighting${modelo}(webc_o, webc_v, webc_gi)`
        : params.length >= 4 ? `Lighting${modelo}(webc_o, webc_L, webc_v, 1.0)` : params.length === 3 ? `Lighting${modelo}(webc_o, webc_L, 1.0)` : `Lighting${modelo}(webc_o, webc_v, webc_gi)`;
      luzCodigo = `UnityGI webc_gi; webc_gi.light.color = _LightColor0.rgb; webc_gi.light.dir = webc_L; webc_gi.light.ndotl = max(dot(webc_n, webc_L), 0.0); webc_gi.indirect.diffuse = webc_ambiente(webc_n); webc_gi.indirect.specular = webc_ambiente(webc_n);\n${dados}vec4 webc_c = vec4(${chamada});\n`;
    } else {
      // Standard / Lambert / BlinnPhong: uma aproximação boa
      const albedo = temCampo("Albedo") ? "webc_o.Albedo" : "vec3(0.0)";
      const metal = temCampo("Metallic") ? "webc_o.Metallic" : "0.0", liso = temCampo("Smoothness") ? "webc_o.Smoothness" : temCampo("Gloss") ? "webc_o.Gloss" : "0.0";
      const brilho = /Lambert/i.test(modelo) ? "0.0" : `pow(max(dot(webc_n, normalize(webc_L + webc_v)), 0.0), 2.0 + ${liso} * 120.0) * ${liso}`;
      luzCodigo = `float webc_ndl = max(dot(webc_n, webc_L), 0.0);\nvec4 webc_c = vec4(${albedo} * (webc_ambiente(webc_n) + webc_ndl * _LightColor0.rgb) * (1.0 - 0.6 * ${metal}) + vec3(${brilho}) * _LightColor0.rgb, ${temCampo("Alpha") ? "webc_o.Alpha" : "1.0"});\n`;
    }
    const fragment = `${MATRIZES_FRAGMENTO}${PRELUDIO_COMUM}${PRELUDIO_FRAGMENTO}\n${varyings}\n${codigo}\nvoid main() {\nvec3 webc_n = normalize(webc_worldNormal) * (gl_FrontFacing ? 1.0 : -1.0);\nvec3 webc_v = normalize(cameraPosition - webc_worldPos);\nwebc_viewDirGlobal = webc_v;\n` +
      `vec3 webc_tg = normalize(webc_tangent.xyz - webc_n * dot(webc_n, webc_tangent.xyz));\nwebc_TBN = mat3(webc_tg, cross(webc_n, webc_tg) * (webc_tangent.w < 0.0 ? -1.0 : 1.0), webc_n);\nvec3 webc_L = normalize(_WorldSpaceLightPos0.xyz);\n` +
      `${inputNome} webc_i;\n${preencher}\n${saidaNome} webc_o;\n${zerar}\n${surfNome}(webc_i, webc_o);\n` +
      (temCampo("Normal") ? "if (webc_o.Normal != vec3(0.0, 0.0, 1.0)) webc_n = normalize(webc_TBN * webc_o.Normal);\n" : "") + luzCodigo +
      (temCampo("Emission") ? "webc_c.rgb += webc_o.Emission;\n" : "") + (alfa ? "" : "webc_c.a = 1.0;\n") + "gl_FragColor = linearToOutputTexel(webc_c);\n}\n";
    return { vertex, fragment, uniforms, alfa };
  }

  /**
   * Traduz um .shader do Unity. → {ok, tipo, props, vertex, fragment, estado, uniforms, erro}
   * opcoes: {palavras: as palavras-chave ligadas no material (as do "#pragma multi_compile", como "_IS_BLOOM_ON"),
   *          ceu: é o céu (skybox): a "uv" de entrada é a direção, como na malha do céu do Unity}.
   */
  function traduzir(texto, opcoes = {}) {
    try {
      const definir = [...new Set((opcoes.palavras || []).filter((p) => /^[A-Za-z_]\w*$/.test(p)))].map((p) => `#define ${p} 1\n`).join("");
      const s = semComentarios(texto);
      const props = lerPropriedades(s);
      const sub = s.search(/\bSubShader\s*\{/);
      if (sub < 0) throw new Error("o shader não tem SubShader");
      const [a, b] = bloco(s, s.indexOf("{", sub));
      const corpoSub = s.slice(a + 1, b);
      const includes = [...corpoSub.matchAll(/CGINCLUDE([\s\S]*?)ENDCG|HLSLINCLUDE([\s\S]*?)ENDHLSL/g)].map((m) => m[1] || m[2]).join("\n");
      const programas = [...corpoSub.matchAll(/(CGPROGRAM|HLSLPROGRAM)([\s\S]*?)(ENDCG|ENDHLSL)/g)].map((m) => ({ ini: m.index, texto: m[2] }));
      const geral = lerEstado(corpoSub.replace(/Pass\s*\{[\s\S]*$/, ""));
      // o surface shader (fica fora das Pass)
      const surf = programas.find((p) => /#pragma\s+surface\s+/.test(p.texto));
      if (surf) {
        const pragma = /#pragma\s+surface\s+([^\n]+)/.exec(surf.texto)[1];
        const r = montarSurface(definir + includes + "\n" + surf.texto, pragma);
        return { ok: true, tipo: "surface", props, vertex: r.vertex, fragment: r.fragment, uniforms: r.uniforms, estado: { ...geral, transparente: geral.transparente || r.alfa && /alpha:(fade|blend)|alpha\b/.test(pragma) } };
      }
      // vértice + fragmento: a primeira passada que desenha
      const passadas = [];
      for (const m of corpoSub.matchAll(/\bPass\s*\{/g)) { const [pa, pb] = bloco(corpoSub, corpoSub.indexOf("{", m.index)); passadas.push(corpoSub.slice(pa + 1, pb)); }
      const boa = passadas.find((p) => /#pragma\s+vertex/.test(p) && !/"LightMode"\s*=\s*"(ShadowCaster|Meta|ForwardAdd|Deferred|Never)"/i.test(p));
      if (!boa) {
        const usa = /\bUsePass\s+"([^"]+)\/[^"/]+"/.exec(corpoSub);
        if (usa) throw new Error(`as passadas ficam em outro shader (${usa[1]}), grande demais para guardar`);
        throw new Error(/GrabPass/.test(corpoSub) ? "o shader só tem passadas com GrabPass ou de sombra" : "não achei uma passada com #pragma vertex/fragment");
      }
      const prog = /(?:CGPROGRAM|HLSLPROGRAM)([\s\S]*?)(?:ENDCG|ENDHLSL)/.exec(boa)[1];
      const vert = (/#pragma\s+vertex\s+(\w+)/.exec(prog) || [])[1], frag = (/#pragma\s+fragment\s+(\w+)/.exec(prog) || [])[1];
      if (/#pragma\s+(geometry|hull|domain)\b/.test(prog)) throw new Error("o shader usa geometry/tessellation (o navegador não tem)");
      const r = montarVertFrag(s, definir + includes + "\n" + prog, vert, frag, !!opcoes.ceu);
      return { ok: true, tipo: "vertfrag", props, vertex: r.vertex, fragment: r.fragment, uniforms: r.uniforms, estado: { ...geral, ...lerEstado(boa) } };
    } catch (e) {
      return { ok: false, erro: e.message || String(e) };
    }
  }

  // ── o material ──────────────────────────────────────────────────────────

  const globais = {
    _Time: { value: null }, _SinTime: { value: null }, _CosTime: { value: null }, unity_DeltaTime: { value: null }, _ScreenParams: { value: null }, _ProjectionParams: { value: null }, _ZBufferParams: { value: null },
    unity_OrthoParams: { value: null }, _WorldSpaceLightPos0: { value: null }, _LightColor0: { value: null }, unity_AmbientSky: { value: null }, unity_AmbientEquator: { value: null }, unity_AmbientGround: { value: null },
    unity_FogColor: { value: null }, unity_FogParams: { value: null }, _CameraDepthTexture: { value: null }, _GrabTexture: { value: null }, _AudioTexture: { value: null }, unity_SpecCube0: { value: null }, unity_SpecCube0_HDR: { value: null },
  };
  let globaisProntas = false, relogio = 0, ultimo = 0;
  function prepararGlobais() {
    if (globaisProntas) return;
    const T = window.THREE, V4 = (x, y, z, w) => new T.Vector4(x, y, z, w);
    Object.assign(globais._Time, { value: V4(0, 0, 0, 0) }); globais._SinTime.value = V4(0, 0, 0, 0); globais._CosTime.value = V4(1, 1, 1, 1); globais.unity_DeltaTime.value = V4(0.016, 60, 0.016, 60);
    globais._ScreenParams.value = V4(1280, 720, 1 + 1 / 1280, 1 + 1 / 720); globais._ProjectionParams.value = V4(1, 0.05, 1000, 1 / 1000);
    // a profundidade da câmera não existe aqui: a textura falsa diz "longe" (os efeitos de "encostar" ficam desligados)
    globais._ZBufferParams.value = V4(1 - 1000 / 0.05, 1000 / 0.05, (1 - 1000 / 0.05) / 1000, (1000 / 0.05) / 1000);
    globais.unity_OrthoParams.value = V4(1, 1, 0, 0);
    globais._WorldSpaceLightPos0.value = V4(0.4, 0.8, 0.45, 0).normalize(); globais._LightColor0.value = V4(1, 1, 1, 1);
    globais.unity_AmbientSky.value = V4(0.42, 0.44, 0.5, 1); globais.unity_AmbientEquator.value = V4(0.35, 0.35, 0.38, 1); globais.unity_AmbientGround.value = V4(0.22, 0.2, 0.2, 1);
    globais.unity_FogColor.value = V4(0.5, 0.5, 0.5, 1); globais.unity_FogParams.value = V4(0, 0, 0, 0); globais.unity_SpecCube0_HDR.value = V4(1, 1, 0, 0);
    const tex = (r, g, b, a) => { const t = new T.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
    globais._CameraDepthTexture.value = tex(255, 255, 255, 255); globais._GrabTexture.value = tex(128, 128, 140, 255);
    // o reflexo do ambiente (unity_SpecCube0): um cubo com o céu em cima e o chão embaixo. Ele precisa existir: sem ele o
    // WebGL junta o cubo e uma textura 2D na mesma unidade e não desenha nada
    const face = (cor) => { const c = document.createElement("canvas"); c.width = c.height = 4; const x = c.getContext("2d"); x.fillStyle = cor; x.fillRect(0, 0, 4, 4); return c; };
    const ceu = "#b8c4d8", meio = "#8a8f9a", chao = "#4a4644";
    globais.unity_SpecCube0.value = new T.CubeTexture([face(meio), face(meio), face(ceu), face(chao), face(meio), face(meio)]);
    globais.unity_SpecCube0.value.needsUpdate = true;
    // o AudioLink: uma "música" falsa que pulsa (os shaders de áudio se mexem mesmo sem som)
    const al = new Uint8Array(128 * 64 * 4);
    globais._AudioTexture.value = new T.DataTexture(al, 128, 64); globais._AudioTexture.value.needsUpdate = true;
    globaisProntas = true;
  }
  function tique(agora) {
    const t = agora / 1000, dt = ultimo ? Math.min(0.1, t - ultimo) : 0.016;
    ultimo = t;
    globais._Time.value.set(t / 20, t, t * 2, t * 3); globais._SinTime.value.set(Math.sin(t / 8), Math.sin(t / 4), Math.sin(t / 2), Math.sin(t));
    globais._CosTime.value.set(Math.cos(t / 8), Math.cos(t / 4), Math.cos(t / 2), Math.cos(t)); globais.unity_DeltaTime.value.set(dt, 1 / dt, dt, 1 / dt);
    // a música falsa do AudioLink: 4 faixas (grave, médio-grave, médio-agudo, agudo) batendo em tempos diferentes
    const d = globais._AudioTexture.value.image.data;
    for (let banda = 0; banda < 4; banda++) {
      const v = Math.max(0, Math.sin(t * (2.2 + banda * 1.3)) ** 6) * 255;
      for (let x = 0; x < 128; x++) { const i = (banda * 128 + x) * 4, eco = v * Math.exp(-x / 30); d[i] = d[i + 1] = d[i + 2] = eco; d[i + 3] = 255; }
    }
    globais._AudioTexture.value.needsUpdate = true;
    relogio = requestAnimationFrame(tique);
  }
  const corLinear = (c) => c.map((v, i) => (i < 3 ? Math.pow(Math.max(0, v), 2.2) : v));

  /**
   * O material de um shader traduzido. base: o material de antes (a textura e a cor dele vão para a textura principal
   * e a cor do shader); valores: {nome: valor} do .mat (opcional).
   */
  function criarMaterial(tr, base = null, valores = {}) {
    const T = window.THREE;
    prepararGlobais();
    if (!relogio) relogio = requestAnimationFrame(tique);
    const uniforms = { ...globais, webc_worldToObject: { value: new T.Matrix4() } };
    const mapa = base && base.map;
    const principal = tr.props.find((p) => p.tipo === "textura" && /^_(MainTex|Texture|BaseMap|BaseColorMap|Albedo|Diffuse|MainTexture|BaseColortex|Tex)$/i.test(p.nome)) || tr.props.find((p) => p.tipo === "textura");
    const branca = (() => { const t = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; })();
    const padraoTex = { white: branca, black: (() => { const t = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); t.needsUpdate = true; return t; })(), gray: (() => { const t = new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; })(),
      bump: (() => { const t = new T.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); t.needsUpdate = true; return t; })() };
    for (const p of tr.props) {
      const v = valores[p.nome];
      if (p.tipo === "textura") {
        let tex = v && v.isTexture ? v : p === principal && mapa ? mapa : padraoTex[p.padrao] || branca;
        if (tex.isTexture) { tex = tex.clone(); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.needsUpdate = true; }
        uniforms[p.nome] = { value: tex };
        uniforms[p.nome + "_ST"] = { value: new T.Vector4(1, 1, 0, 0) };
        const img = tex.image || {};
        uniforms[p.nome + "_TexelSize"] = { value: new T.Vector4(1 / (img.width || 1), 1 / (img.height || 1), img.width || 1, img.height || 1) };
      } else if (p.tipo === "cor") uniforms[p.nome] = { value: new T.Vector4(...corLinear(Array.isArray(v) ? v : p.valor).concat([1, 1, 1, 1]).slice(0, 4)) };
      else if (p.tipo === "vetor") uniforms[p.nome] = { value: new T.Vector4(...(Array.isArray(v) ? v : p.valor).concat([0, 0, 0, 0]).slice(0, 4)) };
      else uniforms[p.nome] = { value: typeof v === "number" ? v : p.valor };
    }
    // o que o shader usa e não está nas Properties (a textura "_MainTex" que não aparece, por exemplo): branco/zero
    // as variáveis do shader que não estão nas Properties: um valor do tipo certo (o three não aceita null num vec4)
    const padrao = (n, tipo) => {
      if (/_ST$/.test(n)) return new T.Vector4(1, 1, 0, 0);
      if (/_TexelSize$/.test(n)) return new T.Vector4(1, 1, 1, 1);
      switch (tipo) {
        case "float": case "int": case "uint": case "bool": return 0;
        case "vec2": case "ivec2": return new T.Vector2();
        case "vec3": case "ivec3": return new T.Vector3();
        case "vec4": case "ivec4": return new T.Vector4();
        case "mat3": return new T.Matrix3();
        case "mat4": return new T.Matrix4();
        default: return null;
      }
    };
    const tiposU = (tr.uniforms && tr.uniforms.tipos) || {};
    for (const n of tr.uniforms || []) if (!uniforms[n]) uniforms[n] = { value: padrao(n, tiposU[n]) };
    const e = tr.estado || {};
    const m = new T.ShaderMaterial({ uniforms, vertexShader: tr.vertex, fragmentShader: tr.fragment, transparent: !!e.transparente, depthWrite: e.zwrite ? e.zwrite !== "off" : !e.transparente,
      side: e.cull === "off" ? T.DoubleSide : e.cull === "front" ? T.BackSide : T.FrontSide });
    if (/One\s+One\b/i.test(e.blend)) m.blending = T.AdditiveBlending;
    m.extensions = { derivatives: true };
    m.name = (base && base.name ? base.name : "Material") + " (shader do Unity)";
    m.onBeforeRender = (renderer, cena, camera, geo, objeto) => {
      uniforms.webc_worldToObject.value.copy(objeto.matrixWorld).invert();
      const s = renderer.getDrawingBufferSize ? renderer.getDrawingBufferSize(new T.Vector2()) : { x: 1280, y: 720 };
      globais._ScreenParams.value.set(s.x, s.y, 1 + 1 / s.x, 1 + 1 / s.y);
      if (camera && camera.isPerspectiveCamera) globais._ProjectionParams.value.set(1, camera.near, camera.far, 1 / camera.far);
      m.uniformsNeedUpdate = true;
    };
    return m;
  }
  /** Confere se o material compila nesta placa de vídeo (sem sujar o console). → "" ou a mensagem de erro. */
  function validar(material, renderer) {
    const T = window.THREE;
    if (!renderer || !renderer.compile) return "";
    let erro = "";
    const antes = renderer.debug.onShaderError;
    renderer.debug.onShaderError = (gl, programa, vs, fs) => {
      const fsLog = gl.getShaderInfoLog(fs) || "", vsLog = gl.getShaderInfoLog(vs) || "", log = fsLog + vsLog + (gl.getProgramInfoLog(programa) || "");
      erro = log.split("\n").find((l) => /ERROR/.test(l)) || log.slice(0, 200) || "erro na compilação";
      // a linha do código traduzido em que deu o erro (para quem for consertar)
      const n = +((/ERROR:\s*\d+:(\d+)/.exec(erro) || [])[1] || 0), fonte = gl.getShaderSource(/ERROR/.test(fsLog) ? fs : vs) || "";
      if (n) erro += " ⟶ " + (fonte.split("\n")[n - 1] || "").trim().slice(0, 220);
      validar.ultimo = { fonte, n };
    };
    try {
      // desenha uma vez fora da tela (a compilação de verdade só acontece no primeiro desenho)
      const cena = new T.Scene(), malha = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.1), material), alvo = new T.WebGLRenderTarget(2, 2);
      malha.position.z = -1;
      cena.add(malha);
      const antesAlvo = renderer.getRenderTarget();
      renderer.setRenderTarget(alvo);
      renderer.render(cena, new T.PerspectiveCamera());
      renderer.setRenderTarget(antesAlvo);
      malha.geometry.dispose(); alvo.dispose();
    } catch (e) { erro = e.message; } finally { renderer.debug.onShaderError = antes; }
    return erro;
  }

  // ── a biblioteca: os shaders com o código guardado ─────────────────────

  const cache = new Map(); // chave → tradução
  const chaveDe = (reg) => reg.guid || "nome:" + reg.nome;
  /** Traduz (e guarda) os shaders da biblioteca pedidos: valores "unity:chave|efeito" de roupa.shaders. */
  async function preparar(valores) {
    const pedidos = [...new Set((valores || []).filter((v) => typeof v === "string" && v.startsWith("unity:")).map((v) => v.slice(6).split("|")[0]))].filter((k) => !cache.has(k));
    if (!pedidos.length || !C.shaders) return;
    const lista = await C.shaders.lista();
    for (const k of pedidos) { const reg = lista.find((r) => chaveDe(r) === k); if (reg && reg.codigo) cache.set(k, traduzir(reg.codigo)); }
  }
  /** O material de um shader da biblioteca já preparado (ou null: aí vale o efeito parecido). */
  function criar(chave, base) {
    const tr = cache.get(chave);
    return tr && tr.ok ? criarMaterial(tr, base) : null;
  }

  C.shaderUnity = { traduzir, criarMaterial, validar, preparar, criar, chaveDe, cache };
})();
