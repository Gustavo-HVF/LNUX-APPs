// Teste do CÉU (skybox do Unity) no cenário, no Chromium.
// Rode com: python3 tests/testar_navegador.py companhia_ceu
//
// Monta aqui mesmo (nada baixado) pacotes de céu de mentira:
//   - um shader de céu próprio ("Skybox/Teste Ceu") com as manias dos shaders de céu do BOOTH: a "uv" float3 que é a
//     direção, mul(unity_ObjectToWorld, v.vertex.xyz), laço com uniform int, variáveis sem valor (zero no Direct3D),
//     o "hash" de inteiros com #define (int3 * float3, ^, 0xffffffff), função que devolve fixed4 somada num float3 e a
//     palavra-chave do material (#pragma multi_compile ... _VERDE_ON);
//   - o "Skybox/6 Sided" pronto do Unity (seis imagens), uma foto panorâmica solta (2:1) e uma cruz de cubo (4:3);
//   - um mundo do Unity cuja cena tem o céu (RenderSettings › m_SkyboxMaterial): o céu vai junto no .glb.
// Cobre: o pacote só de céu é reconhecido, o shader traduz e desenha (o alto e o baixo com as cores certas, a
// palavra-chave ligada), o céu escolhido aparece ao andar, o 6 Sided e o panorama viram o fundo, a escolha
// ("degradê" volta ao degradê), o céu da cena no mapa convertido e o painel Cenário › Céu.
// LNUX_TESTE_CEU_PACOTE=pacote.unitypackage: importa também um céu de verdade e tira uma foto.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { bonecoVRM0, unityPackage, png } = require("./companhia_arquivos.js");

const PASTA = process.env.LNUX_TESTE_SAIDA || __dirname;
const FOTOS = process.env.LNUX_TESTE_FOTOS || PASTA;
const TOKEN = process.env.LNUX_TESTE_TOKEN || fs.readFileSync(path.join(PASTA, "token.txt"), "utf8").trim();
const BASE = process.env.LNUX_TESTE_BASE || "http://127.0.0.1:8123";
const RUIDO = /Failed to load resource|voz do navegador|GPU stall/;
const erros = [];
let passos = 0;
const ok = (c, m) => { if (c) { passos++; console.log("  ✔ " + m); } else { erros.push(m); console.log("  ✖ " + m); } };

const SHADER = `// um céu de teste
Shader "Skybox/Teste Ceu"
{
  Properties
  {
    _Cor ("Cor do alto", Color) = (0,0,1,1)
    [IntRange] _Passos ("Passos", Range(1, 8)) = 1
    _MainTex ("Ruido", 2D) = "white" {}
  }
  SubShader
  {
    Tags { "Queue"="Background" "RenderType"="Background" "PreviewType"="Skybox" }
    Cull Off ZWrite Off
    Pass
    {
      CGPROGRAM
      #pragma vertex vert
      #pragma fragment frag
      #pragma multi_compile _ _VERDE_ON
      #include "UnityCG.cginc"
      int _Passos;
      float3 _Cor;
      sampler2D _MainTex;
      struct appdata_t { float4 vertex : POSITION; float3 uv : TEXCOORD0; UNITY_VERTEX_INPUT_INSTANCE_ID };
      struct v2f { float4 vertex : SV_POSITION; float3 uv : TEXCOORD0; float3 pos : TEXCOORD1; UNITY_VERTEX_OUTPUT_STEREO };
      #define UI0 1597334673
      #define UI1 3812015801
      #define UI3 float3(UI0, UI1, 2798796415)
      #define UIF (1.0 / float(0xffffffff))
      float3 hash31(float p)
      {
        int3 n = int(int(p)) * UI3;
        n = (n.x ^ n.y ^ n.z) * UI3;
        return float3(n) * UIF;
      }
      float hash11(float p)
      {
        int2 n = int(int(p)) * float2(UI0, UI1);
        uint q = (n.x ^ n.y) * UI0;
        return float(q) * UIF;
      }
      fixed4 ruido(v2f i)
      {
        return fixed4(0, 0, 0, 1) * tex2D(_MainTex, i.uv.xz).r;
      }
      v2f vert (appdata_t v)
      {
        v2f o;
        UNITY_SETUP_INSTANCE_ID(v);
        UNITY_INITIALIZE_VERTEX_OUTPUT_STEREO(o);
        o.vertex = UnityObjectToClipPos(v.vertex);
        o.pos = normalize(mul(unity_ObjectToWorld, v.vertex.xyz));
        o.uv = v.uv;
        return o;
      }
      float4 frag (v2f i) : SV_Target
      {
        float3 col;
        float soma, nada;
        [loop]
        for (int i = 0; i < _Passos; i++) soma += 0.5;
        col = i.uv.y > 0 ? _Cor * soma : float3(1, 0, 0);
        col += ruido(i);
        col += hash31(3.0) * nada + hash11(2.0) * nada;
        #ifdef _VERDE_ON
        col.g = 1;
        #endif
        return float4(col, 1.);
      }
      ENDCG
    }
  }
}
`;
const mat = (nome, shader, { texturas = {}, numeros = {}, cores = {}, palavras = "" } = {}) => `%YAML 1.1\n%TAG !u! tag:unity3d.com,2011:\n--- !u!21 &2100000\nMaterial:\n  serializedVersion: 6\n  m_Name: ${nome}\n  m_Shader: ${shader}\n  m_ShaderKeywords: ${palavras}\n  m_CustomRenderQueue: -1\n  m_SavedProperties:\n    serializedVersion: 3\n    m_TexEnvs:\n` +
  Object.entries(texturas).map(([k, g]) => `    - ${k}:\n        m_Texture: {fileID: 2800000, guid: ${g}, type: 3}\n        m_Scale: {x: 1, y: 1}\n        m_Offset: {x: 0, y: 0}\n`).join("") +
  `    m_Floats:\n` + Object.entries(numeros).map(([k, v]) => `    - ${k}: ${v}\n`).join("") +
  `    m_Colors:\n` + Object.entries(cores).map(([k, c]) => `    - ${k}: {r: ${c[0]}, g: ${c[1]}, b: ${c[2]}, a: ${c[3] ?? 1}}\n`).join("");
const g = (n) => n.toString(16).padStart(32, "0");
const G = { shader: g(0x201), mat: g(0x202), ruido: g(0x203), mat6: g(0x204), lados: [0x205, 0x206, 0x207, 0x208, 0x209, 0x20a].map(g), cena: g(0x20b) };
const EMBUTIDO = (id) => `{fileID: ${id}, guid: 0000000000000000f000000000000000, type: 0}`;
const ruido = png(8, 8, () => [128, 128, 128]);
const pecasDoCeu = () => [
  { caminho: "Assets/Ceu/Teste Ceu.shader", dados: SHADER, guid: G.shader },
  { caminho: "Assets/Ceu/Teste Ceu.mat", dados: mat("Teste Ceu", `{fileID: 4800000, guid: ${G.shader}, type: 3}`, { texturas: { _MainTex: G.ruido }, numeros: { _Passos: 2 }, cores: { _Cor: [0, 0, 1, 1] }, palavras: "_VERDE_ON" }), guid: G.mat },
  { caminho: "Assets/Ceu/ruido.png", dados: ruido, guid: G.ruido, meta: `fileFormatVersion: 2\nguid: ${G.ruido}\nTextureImporter:\n  sRGBTexture: 0\n` },
];
// as cores das faces do 6 Sided: Left [+X], Right [-X], Up, Down, Front [+Z], Back [-Z]
const CORES6 = [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [255, 0, 255], [0, 255, 255]];
const LADOS = ["_LeftTex", "_RightTex", "_UpTex", "_DownTex", "_FrontTex", "_BackTex"];
const pacote6 = () => unityPackage([
  { caminho: "Assets/Ceu6/Ceu Seis.mat", dados: mat("Ceu Seis", EMBUTIDO(104), { texturas: Object.fromEntries(LADOS.map((l, i) => [l, G.lados[i]])), numeros: { _Exposure: 1, _Rotation: 0 }, cores: { _Tint: [0.5, 0.5, 0.5, 0.5] } }), guid: G.mat6 },
  ...LADOS.map((l, i) => ({ caminho: `Assets/Ceu6/${l.slice(1)}.png`, dados: png(16, 16, () => CORES6[i]), guid: G.lados[i] })),
]);
/** Um mundo: um chão (cubo do Unity) e a cena com o céu no RenderSettings. */
function mundoComCeu() {
  const cena = "%YAML 1.1\n%TAG !u! tag:unity3d.com,2011:\n" +
    `--- !u!104 &2\nRenderSettings:\n  m_ObjectHideFlags: 0\n  serializedVersion: 9\n  m_Fog: 0\n  m_SkyboxMaterial: {fileID: 2100000, guid: ${G.mat}, type: 2}\n  m_HaloStrength: 0.5\n` +
    `--- !u!1 &100\nGameObject:\n  m_Component:\n  - component: {fileID: 101}\n  - component: {fileID: 102}\n  - component: {fileID: 103}\n  m_Layer: 0\n  m_Name: Chao\n  m_IsActive: 1\n` +
    `--- !u!4 &101\nTransform:\n  m_GameObject: {fileID: 100}\n  m_LocalRotation: {x: 0, y: 0, z: 0, w: 1}\n  m_LocalPosition: {x: 0, y: -0.1, z: 0}\n  m_LocalScale: {x: 20, y: 0.2, z: 20}\n  m_Children: []\n  m_Father: {fileID: 0}\n` +
    `--- !u!33 &102\nMeshFilter:\n  m_GameObject: {fileID: 100}\n  m_Mesh: {fileID: 10202, guid: 0000000000000000e000000000000000, type: 0}\n` +
    `--- !u!23 &103\nMeshRenderer:\n  m_GameObject: {fileID: 100}\n  m_Enabled: 1\n  m_Materials:\n  - {fileID: 10303, guid: 0000000000000000f000000000000000, type: 0}\n`;
  return unityPackage([{ caminho: "Assets/Mundo/Mundo Ceu.unity", dados: cena, guid: G.cena }, ...pecasDoCeu()]);
}

(async () => {
  const boneco = path.join(PASTA, "boneco-ceu.vrm");
  fs.writeFileSync(boneco, bonecoVRM0());
  const b64 = (buf) => Buffer.from(buf).toString("base64");
  const arqCeu = b64(unityPackage(pecasDoCeu())), arq6 = b64(pacote6()), arqMundo = b64(mundoComCeu());
  const panorama = b64(png(64, 32, (x) => (x < 32 ? [200, 40, 40] : [40, 40, 200])));
  const cruz = b64(png(64, 48, (x, y) => CORES6[(Math.floor(x / 16) + Math.floor(y / 16)) % 6]));

  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: { width: 1200, height: 800 }, locale: "pt-BR" });
  await contexto.route(/cubism\.live2d\.com|\/api\/live2d\/core/, (r) => r.fulfill({ status: 404, body: "" }));
  const pagina = await contexto.newPage();
  const consola = [];
  pagina.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) consola.push(m.text()); });
  pagina.on("pageerror", (e) => consola.push("[pageerror] " + e.message));
  const ev = (f, a) => pagina.evaluate(f, a);
  const menu = async (topo, item) => { await pagina.click(`.lnux-menubar > button:text-is("${topo}")`); await pagina.click(`.lnux-menu button:has(.rotulo:text-is("${item}"))`); };

  try {
    await pagina.goto(`${BASE}/apps/companhia/#token=${TOKEN}&modo=conversa`);
    await pagina.waitForFunction(() => window.Companhia && window.Companhia.live2d !== undefined, null, { timeout: 30000 });
    await menu("Personagem", "Importar ZIP ou .vrm...");
    await pagina.waitForSelector(".lnux-dialogo");
    const [esc] = await Promise.all([pagina.waitForEvent("filechooser"), pagina.click('.lnux-dialogo:last-of-type footer button:text-is("Escolher pelo navegador...")')]);
    await esc.setFiles(boneco);
    await pagina.waitForFunction(() => window.Companhia.atual && window.Companhia.palco.vrm && window.Companhia.pronto, null, { timeout: 90000 });

    // as funções de teste na página: ler a cor de uma direção do céu que está no palco
    await ev(() => {
      window._olharCeu = (dir) => {
        const T = window.THREE, p = window.Companhia.palco, e = C.ceus.estado(p);
        const ren = window._renCeu || (window._renCeu = new T.WebGLRenderer({ preserveDrawingBuffer: true }));
        ren.setSize(16, 16);
        const cena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 50);
        cam.lookAt(new T.Vector3(...dir));
        let pai = null;
        if (e.malha) { pai = e.malha.parent; cena.add(e.malha); }
        if (e.fundo) { cena.background = e.fundo; cena.backgroundRotation.copy(p.cena.backgroundRotation); cena.backgroundIntensity = p.cena.backgroundIntensity; }
        ren.render(cena, cam);
        if (e.malha && pai) pai.add(e.malha);
        const gl = ren.getContext(), px = new Uint8Array(4);
        gl.readPixels(8, 8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return [...px.slice(0, 3)];
      };
    });

    // ── o pacote só de céu: reconhecido, guardado, escolhido ──
    const imp = await ev(async (s) => {
      const blob = new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]);
      const dentro = await C.lerUnityPackage(blob);
      const so = C.ceus.pacoteSoDeCeu(dentro);
      const lido = await C.ceus.lerPacote(dentro);
      const p = window.Companhia.palco;
      const novos = await C.ceus.receber(new Map([["Teste Ceu.unitypackage", blob]]), p);
      return { so, n: lido.ceus.length, tipo: lido.ceus[0] && lido.ceus[0].tipo, palavras: lido.ceus[0] && lido.ceus[0].palavras, linear: lido.ceus[0] && lido.ceus[0].texturas._MainTex && lido.ceus[0].texturas._MainTex.linear,
        novos: novos.map((x) => x.nome), escolha: C.ceus.escolha(), ativoParado: C.ceus.estado(p).ativo };
    }, arqCeu);
    ok(imp.so && imp.n === 1 && imp.tipo === "shader", `o pacote só de céu é reconhecido: um material de céu com o shader "Skybox/..." (${imp.tipo})`);
    ok(String(imp.palavras) === "_VERDE_ON" && imp.linear === true, `os valores do .mat vêm junto: a palavra-chave ligada (${imp.palavras}) e a textura sem sRGB (a ficha .meta)`);
    ok(imp.novos[0] === "Teste Ceu" && imp.escolha && imp.escolha !== "padrao" && !imp.ativoParado, "fica guardado e escolhido (e, no retrato, sem cenário, o céu ainda não aparece)");

    // ── andando: o shader do céu roda ──
    const andar = await ev(async () => {
      const p = window.Companhia.palco;
      p.mundo.entrar();
      await C.ceus.mostrar(p, C.ceus.paraOMundo(p.mundo));
      const e = C.ceus.estado(p);
      return { ativo: e.ativo, nome: e.nome, aviso: e.aviso, malha: !!e.malha, fundo: p.cena.background ? "tem" : "nenhum", alto: window._olharCeu([0, 1, 0.05]), baixo: window._olharCeu([0, -1, 0.05]) };
    });
    ok(andar.ativo && andar.malha && andar.nome === "Teste Ceu" && !andar.aviso, `ao andar, o shader do céu traduzido roda numa esfera em volta da câmera${andar.aviso ? ": " + andar.aviso : ""}`);
    ok(andar.fundo === "nenhum", "e o degradê de sempre sai do fundo");
    ok(andar.alto[2] > 200 && andar.alto[1] > 200 && andar.alto[0] < 60, `o alto do céu: a cor do .mat (azul) × o laço do uniform int, com a palavra-chave _VERDE_ON (verde): ${andar.alto}`);
    ok(andar.baixo[0] > 200 && andar.baixo[1] > 200 && andar.baixo[2] < 60, `o baixo do céu: a "uv" do céu é a direção (vermelho embaixo, + verde): ${andar.baixo}`);

    // ── o "degradê simples" e a volta ──
    const degrade = await ev(async () => {
      const p = window.Companhia.palco, antes = C.ceus.escolha();
      C.ceus.escolher("padrao", p);
      const r = { ativo: C.ceus.estado(p).ativo, degrade: !!(p.cena.background && p.cena.background.userData.ceuDoMundo) };
      C.ceus.escolher(antes, p);
      await C.ceus.mostrar(p, C.ceus.paraOMundo(p.mundo));
      r.volta = C.ceus.estado(p).ativo;
      return r;
    });
    ok(!degrade.ativo && degrade.degrade && degrade.volta, "\"Degradê simples\" tira o céu (volta o degradê) e escolher de novo põe de volta");

    // ── o 6 Sided pronto do Unity, a foto panorâmica e a cruz de cubo ──
    const prontos = await ev(async ([s6, sp, sc]) => {
      const blob = (s) => new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]);
      const p = window.Companhia.palco, r = {};
      const seis = await C.ceus.importar(new Map([["Ceu Seis.unitypackage", blob(s6)]]));
      r.seis = seis.novos.map((x) => x.tipo).join();
      C.ceus.escolher(seis.novos[0].id, p);
      await C.ceus.mostrar(p, C.ceus.paraOMundo(p.mundo));
      const e = C.ceus.estado(p);
      r.cubo = !!(e.fundo && e.fundo.isCubeTexture && p.cena.background === e.fundo);
      r.cores = { frente: window._olharCeu([0, 0, 1]), menosX: window._olharCeu([-1, 0, 0]), cima: window._olharCeu([0.001, 1, 0]) };
      const pano = await C.ceus.importar(new Map([["praia 360.png", blob(sp)]]));
      r.pano = pano.novos.map((x) => x.tipo + "/" + x.nome).join();
      C.ceus.escolher(pano.novos[0].id, p);
      await C.ceus.mostrar(p, C.ceus.paraOMundo(p.mundo));
      r.equi = !!(C.ceus.estado(p).fundo && C.ceus.estado(p).fundo.mapping === window.THREE.EquirectangularReflectionMapping);
      const cruz = await C.ceus.importar(new Map([["cruz.png", blob(sc)]]));
      r.cruz = cruz.novos.map((x) => x.tipo).join();
      C.ceus.escolher(cruz.novos[0].id, p);
      await C.ceus.mostrar(p, C.ceus.paraOMundo(p.mundo));
      r.cruzCubo = !!(C.ceus.estado(p).fundo && C.ceus.estado(p).fundo.isCubeTexture && C.ceus.estado(p).fundo.images.length === 6);
      r.lista = (await C.ceus.lista()).map((x) => x.nome).join("|");
      return r;
    }, [arq6, panorama, cruz]);
    const perto = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 60);
    ok(prontos.seis === "6lados" && prontos.cubo, "o \"Skybox/6 Sided\" do Unity (pelo shader embutido) vira o fundo da cena (um cubo)");
    ok(perto(prontos.cores.frente, CORES6[4]) && perto(prontos.cores.menosX, CORES6[0]) && perto(prontos.cores.cima, CORES6[2]),
      `cada imagem no lado certo (o +X do Unity é o -X daqui): frente ${prontos.cores.frente}, -X ${prontos.cores.menosX}, cima ${prontos.cores.cima}`);
    ok(/^panorama\/praia 360$/.test(prontos.pano) && prontos.equi, `uma foto 360° solta (2:1) vira um céu panorâmico (${prontos.pano})`);
    ok(prontos.cruz === "cubo" && prontos.cruzCubo, "uma imagem em cruz (4:3) vira um cubo de seis faces");
    ok(prontos.lista === "Teste Ceu|Ceu Seis|praia 360|cruz", `os céus ficam na lista: ${prontos.lista}`);

    // ── o mundo do Unity com o céu na cena: vai junto no .glb e abre com o mapa ──
    const mundo = await ev(async (s) => {
      const blob = new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))]);
      const p = window.Companhia.palco;
      const arq = await C.mapas.preparar(new Map([["Mundo Ceu.unitypackage", blob]]));
      const cena = C.unityCena.cenas(arq)[0];
      const r = await C.conversor.juntarGLB(arq, { cena });
      C.ceus.escolher("", p); // automático: o do cenário
      await p.mundo.abrirMapa(new Map([["Mundo Ceu.glb", r.glb]]), { nome: "Mundo Ceu" });
      await C.ceus.mostrar(p, C.ceus.paraOMundo(p.mundo));
      const e = C.ceus.estado(p);
      return { ceuGlb: r.ceu, aviso: r.avisos.find((a) => /Céu da cena/.test(a)) || "", webc: p.mundo.webc && p.mundo.webc.ceu && p.mundo.webc.ceu.tipo, ativo: e.ativo, nome: e.nome, malha: !!e.malha, alto: window._olharCeu([0, 1, 0.05]) };
    }, arqMundo);
    ok(mundo.ceuGlb && mundo.ceuGlb.nome === "Teste Ceu" && mundo.webc === "shader" && /Teste Ceu/.test(mundo.aviso), `a cena do Unity com céu (RenderSettings): o céu vai junto no .glb convertido (${mundo.aviso})`);
    ok(mundo.ativo && mundo.malha && mundo.nome === "Teste Ceu" && mundo.alto[2] > 200, `ao abrir o mapa (no automático), o céu dele aparece rodando o shader (${mundo.alto})`);

    // ── o painel Cenário › Céu ──
    await ev(() => { window.Companhia.estudio.painelCenario(); }); // (no chat bot o cenário não está no menu: o painel é aberto direto)
    await pagina.waitForSelector("#cenario-ceu select");
    await pagina.waitForTimeout(500);
    const painel = await ev(() => [...document.querySelectorAll("#cenario-ceu select option")].map((o) => o.textContent));
    ok(/Automático: o do cenário \(Teste Ceu\)/.test(painel[0]) && painel.includes("Degradê simples") && painel.includes("Teste Ceu · shader") && painel.includes("Ceu Seis"),
      `o painel Cenário tem o Céu: ${painel.join(" | ")}`);
    await pagina.selectOption("#cenario-ceu select", "padrao");
    await pagina.waitForTimeout(400);
    const semCeu = await ev(() => ({ escolha: C.ceus.escolha(), ativo: C.ceus.estado(window.Companhia.palco).ativo }));
    ok(semCeu.escolha === "padrao" && !semCeu.ativo, "escolher \"Degradê simples\" no painel tira o céu do mapa");
    await pagina.selectOption("#cenario-ceu select", "");
    await pagina.screenshot({ path: path.join(FOTOS, "companhia-ceu.png") });

    // um céu de verdade (opcional): importa e fotografa
    if (process.env.LNUX_TESTE_CEU_PACOTE) {
      const real = await ev(async ([n, s]) => {
        const p = window.Companhia.palco, novos = await C.ceus.receber(new Map([[n, new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))])]]), p);
        await C.ceus.mostrar(p, C.ceus.paraOMundo(p.mundo));
        return { novos: novos.map((x) => x.nome + "/" + x.tipo), estado: (({ ativo, nome, aviso }) => ({ ativo, nome, aviso }))(C.ceus.estado(p)) };
      }, [path.basename(process.env.LNUX_TESTE_CEU_PACOTE), fs.readFileSync(process.env.LNUX_TESTE_CEU_PACOTE).toString("base64")]);
      console.log("  · céu de verdade:", JSON.stringify(real));
      await ev(() => window.Companhia.palco.renderer.setPixelRatio(0.5));
      await pagina.waitForTimeout(3000);
      await pagina.screenshot({ path: path.join(FOTOS, "companhia-ceu-real.png"), timeout: 120000 });
    }

    const relevantes = consola.filter((t) => !RUIDO.test(t));
    ok(!relevantes.length, `sem erros no console${relevantes.length ? ": " + relevantes.slice(0, 3).join(" / ") : ""}`);
  } catch (e) {
    erros.push("exceção: " + (e && e.stack || e));
    console.log(e);
  } finally {
    await navegador.close();
  }
  console.log(`\n${passos} ok, ${erros.length} com problema`);
  process.exit(erros.length ? 1 : 0);
})();
