/*
 * Companhia — conversor de animações do Unity (.anim "Humanoid", como as do VRChat) para as personagens VRoid (.vrm).
 *
 * As animações humanoides do Unity não guardam ossos: guardam "músculos" (95 números de -1 a 1, como "Left Arm
 * Down-Up" ou "Spine Front-Back") e o corpo inteiro (RootT: onde fica o centro de massa, em alturas do quadril;
 * RootQ: para onde o tronco aponta). É assim que a mesma animação serve para qualquer avatar no Unity — e é por
 * isso que dá para se abaixar, sentar e deitar: o RootT desce o corpo e o RootQ deita o tronco.
 *
 * A conta, para cada quadro:
 *   1. cada músculo vira um ângulo (−1 = o limite mínimo do músculo, 1 = o máximo, em graus);
 *   2. os três ângulos de cada osso (torção, frente-trás, lado) viram a rotação do osso em relação ao pai
 *      (preQ · balanço-torção · postQ⁻¹), num esqueleto de referência (o SkeletonProfileHumanoid do Godot,
 *      em pé em T, olhando para +Z);
 *   3. o tronco: a rotação que leva o tronco da pose ao RootQ, e o quadril no lugar em que o centro de massa
 *      cai no RootT;
 *   4. o quanto cada osso girou no mundo desde a pose em T vira a rotação no "espaço canônico" do palco 3D
 *      (js/vrm.js), igual aos outros movimentos (js/movimentos.js).
 *
 * As tabelas (limites, sinais, preQ/postQ dos músculos, posições e massas do esqueleto de referência) e a conta
 * vêm do unidot_importer (https://github.com/V-Sekai/unidot_importer, humanoid/human_trait.gd e
 * transform_util.gd — Apache-2.0, © Lyuma e colaboradores, © lox9973). As poses de referência são as do
 * SkeletonProfileHumanoid do Godot (MIT, © Godot Engine contributors).
 *
 * Os menus do VRChat (Expression Menu, Expression Parameters e a camada Action do Animator Controller) também são
 * lidos, para dar às animações os nomes, os ícones e a ordem que elas têm no menu radial do pacote.
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});

  // ── Tabelas (unidot_importer, humanoid/human_trait.gd) ──────────────
  const T_ = {
    MUSCULOS: ["Spine Front-Back","Spine Left-Right","Spine Twist Left-Right","Chest Front-Back","Chest Left-Right","Chest Twist Left-Right","UpperChest Front-Back","UpperChest Left-Right","UpperChest Twist Left-Right","Neck Nod Down-Up","Neck Tilt Left-Right","Neck Turn Left-Right","Head Nod Down-Up","Head Tilt Left-Right","Head Turn Left-Right","Left Eye Down-Up","Left Eye In-Out","Right Eye Down-Up","Right Eye In-Out","Jaw Close","Jaw Left-Right","Left Upper Leg Front-Back","Left Upper Leg In-Out","Left Upper Leg Twist In-Out","Left Lower Leg Stretch","Left Lower Leg Twist In-Out","Left Foot Up-Down","Left Foot Twist In-Out","Left Toes Up-Down","Right Upper Leg Front-Back","Right Upper Leg In-Out","Right Upper Leg Twist In-Out","Right Lower Leg Stretch","Right Lower Leg Twist In-Out","Right Foot Up-Down","Right Foot Twist In-Out","Right Toes Up-Down","Left Shoulder Down-Up","Left Shoulder Front-Back","Left Arm Down-Up","Left Arm Front-Back","Left Arm Twist In-Out","Left Forearm Stretch","Left Forearm Twist In-Out","Left Hand Down-Up","Left Hand In-Out","Right Shoulder Down-Up","Right Shoulder Front-Back","Right Arm Down-Up","Right Arm Front-Back","Right Arm Twist In-Out","Right Forearm Stretch","Right Forearm Twist In-Out","Right Hand Down-Up","Right Hand In-Out","LeftHand.Thumb.1 Stretched","LeftHand.Thumb.Spread","LeftHand.Thumb.2 Stretched","LeftHand.Thumb.3 Stretched","LeftHand.Index.1 Stretched","LeftHand.Index.Spread","LeftHand.Index.2 Stretched","LeftHand.Index.3 Stretched","LeftHand.Middle.1 Stretched","LeftHand.Middle.Spread","LeftHand.Middle.2 Stretched","LeftHand.Middle.3 Stretched","LeftHand.Ring.1 Stretched","LeftHand.Ring.Spread","LeftHand.Ring.2 Stretched","LeftHand.Ring.3 Stretched","LeftHand.Little.1 Stretched","LeftHand.Little.Spread","LeftHand.Little.2 Stretched","LeftHand.Little.3 Stretched","RightHand.Thumb.1 Stretched","RightHand.Thumb.Spread","RightHand.Thumb.2 Stretched","RightHand.Thumb.3 Stretched","RightHand.Index.1 Stretched","RightHand.Index.Spread","RightHand.Index.2 Stretched","RightHand.Index.3 Stretched","RightHand.Middle.1 Stretched","RightHand.Middle.Spread","RightHand.Middle.2 Stretched","RightHand.Middle.3 Stretched","RightHand.Ring.1 Stretched","RightHand.Ring.Spread","RightHand.Ring.2 Stretched","RightHand.Ring.3 Stretched","RightHand.Little.1 Stretched","RightHand.Little.Spread","RightHand.Little.2 Stretched","RightHand.Little.3 Stretched"],
    MAX: [40,40,40,40,40,40,20,20,20,40,40,40,40,40,40,15,20,15,20,10,10,50,60,60,80,90,50,30,50,50,60,60,80,90,50,30,50,30,15,100,100,90,80,90,80,40,30,15,100,100,90,80,90,80,40,20,25,35,35,50,20,45,45,50,7.5,45,45,50,7.5,45,45,50,20,45,45,20,25,35,35,50,20,45,45,50,7.5,45,45,50,7.5,45,45,50,20,45,45],
    MIN: [-40,-40,-40,-40,-40,-40,-20,-20,-20,-40,-40,-40,-40,-40,-40,-10,-20,-10,-20,-10,-10,-90,-60,-60,-80,-90,-50,-30,-50,-90,-60,-60,-80,-90,-50,-30,-50,-15,-15,-60,-100,-90,-80,-90,-80,-40,-15,-15,-60,-100,-90,-80,-90,-80,-40,-20,-25,-40,-40,-50,-20,-45,-45,-50,-7.5,-45,-45,-50,-7.5,-45,-45,-50,-20,-45,-45,-20,-25,-40,-40,-50,-20,-45,-45,-50,-7.5,-45,-45,-50,-7.5,-45,-45,-50,-20,-45,-45],
    DOOSSO: [[-1,-1,-1],[23,22,21],[31,30,29],[25,-1,24],[33,-1,32],[-1,27,26],[-1,35,34],[2,1,0],[5,4,3],[11,10,9],[14,13,12],[-1,38,37],[-1,47,46],[41,40,39],[50,49,48],[43,-1,42],[52,-1,51],[-1,45,44],[-1,54,53],[-1,-1,28],[-1,-1,36],[-1,16,15],[-1,18,17],[-1,20,19],[-1,56,55],[-1,-1,57],[-1,-1,58],[-1,60,59],[-1,-1,61],[-1,-1,62],[-1,64,63],[-1,-1,65],[-1,-1,66],[-1,68,67],[-1,-1,69],[-1,-1,70],[-1,72,71],[-1,-1,73],[-1,-1,74],[-1,76,75],[-1,-1,77],[-1,-1,78],[-1,80,79],[-1,-1,81],[-1,-1,82],[-1,84,83],[-1,-1,85],[-1,-1,86],[-1,88,87],[-1,-1,89],[-1,-1,90],[-1,92,91],[-1,-1,93],[-1,-1,94],[8,7,6]],
    PREQ: [[0,0,0,1],[-0.62644,-0.34855,0.59144,0.36918],[-0.59144,-0.36918,0.62644,0.34855],[-0.69691,0.04422,-0.7145,0.04313],[-0.7145,0.04313,-0.69691,0.04422],[0.5,-0.5,-0.5,0.5],[0.5,-0.5,-0.5,0.5],[0.46815,-0.52994,0.46815,-0.52994],[0.52661,-0.47189,0.52661,-0.47189],[0.46642,-0.5316,0.46748,-0.5304],[-0.5,0.5,-0.5,0.5],[0.03047,-0.00261,-0.9959,-0.08517],[-0.00261,0.03047,0.08518,0.9959],[0.505665,-0.400775,0.749395,-0.148645],[-0.400775,0.505665,0.148645,-0.749395],[-0.998935,0.046125,0.001085,0.000045],[-0.04613,0.99894,0.00005,0.00108],[-0.02914,-0.029083,0.707276,-0.705735],[0.029083,0.02914,-0.705735,0.707276],[-0.500002,0.500002,-0.500002,0.500002],[-0.500002,0.500002,-0.500002,0.500002],[0.70711,0,-0.70711,0],[0.70711,0,-0.70711,0],[0,0,0,1],[-0.957335,0.251575,0.073965,0.121475],[-0.435979,0.550073,-0.413528,0.579935],[-0.435979,0.550073,-0.413528,0.579935],[-0.70292,0.26496,0.53029,-0.39305],[-0.67155,0.2898,0.5998,-0.32447],[-0.67155,0.2898,0.5998,-0.32447],[-0.66667,0.29261,0.5877,-0.3529],[-0.660575,0.278445,0.633985,-0.290115],[-0.660575,0.278445,0.633985,-0.290115],[-0.60736,0.34862,0.64221,-0.31169],[-0.629695,0.327165,0.621835,-0.331305],[-0.629695,0.327165,0.621835,-0.331305],[-0.584415,0.369825,0.660045,-0.293315],[-0.608895,0.338425,0.641505,-0.321215],[-0.608895,0.338425,0.641505,-0.321215],[0.251455,-0.957385,-0.121415,-0.073715],[0.550156,-0.435959,-0.579765,0.413695],[0.550156,-0.435959,-0.579765,0.413695],[0.264955,-0.702925,0.393045,-0.530295],[0.289805,-0.671545,0.324465,-0.599805],[0.289805,-0.671545,0.324465,-0.599805],[0.292615,-0.666665,0.352895,-0.587705],[0.278455,-0.660575,0.290125,-0.633985],[0.278455,-0.660575,0.290125,-0.633985],[0.34862,-0.60736,0.31169,-0.64221],[0.327165,-0.629695,0.331295,-0.621845],[0.327165,-0.629695,0.331295,-0.621845],[0.36982,-0.58442,0.29332,-0.66004],[0.33843,-0.6089,0.32123,-0.6415],[0.33843,-0.6089,0.32123,-0.6415],[0.56563,-0.42434,0.56563,-0.42434]],
    POSTQI: [[0,0,0,1],[0.48977,-0.50952,0.51876,0.48105],[0.51876,-0.48105,0.48977,0.50952],[-0.51894,0.48097,0.50616,0.49312],[-0.50616,0.49312,0.51894,0.48097],[-0.707107,0,-0.707107,0],[-0.707107,0,-0.707107,0],[-0.46815,0.52994,-0.46815,-0.52994],[-0.52661,0.47189,-0.52661,-0.47189],[-0.46642,0.5316,-0.46748,-0.5304],[0.5,-0.5,0.5,0.5],[-0.523995,0.469295,-0.557075,-0.441435],[0.46929,-0.524,-0.44143,-0.55708],[0.513635,-0.486185,-0.509345,-0.490275],[0.486185,-0.513635,0.490275,0.509345],[0.519596,-0.479517,-0.520728,-0.478471],[0.479517,-0.519596,0.478471,0.520728],[0.520725,-0.478465,-0.479515,-0.519595],[0.478465,-0.520725,0.519595,0.479515],[-0.500002,0.500002,0.500002,0.500002],[-0.500002,0.500002,0.500002,0.500002],[-0.500002,0.500002,0.500002,0.500002],[-0.500002,0.500002,0.500002,0.500002],[0,0.707107,0.707107,0],[0.56005,-0.437881,0.528429,0.464077],[0.541247,-0.458295,0.513379,0.483179],[0.541247,-0.458295,0.513379,0.483179],[0.53845,-0.45868,-0.46056,-0.53625],[0.53604,-0.46316,-0.47877,-0.51857],[0.53604,-0.46316,-0.47877,-0.51857],[0.52555,-0.47434,-0.492,-0.50669],[0.536385,-0.463085,-0.514795,-0.482515],[0.536385,-0.463085,-0.514795,-0.482515],[0.50517,-0.49482,-0.50264,-0.49731],[0.494155,-0.505555,-0.487985,-0.511945],[0.494155,-0.505555,-0.487985,-0.511945],[0.502345,-0.497645,-0.501995,-0.497995],[0.47756,-0.52241,-0.50314,-0.49585],[0.47756,-0.52241,-0.50314,-0.49585],[0.437905,-0.559994,-0.463881,-0.528644],[0.458337,-0.5412,-0.483,-0.513558],[0.458337,-0.5412,-0.483,-0.513558],[0.45868,-0.53845,0.53625,0.46056],[0.463165,-0.536035,0.518565,0.478775],[0.463165,-0.536035,0.518565,0.478775],[0.47434,-0.52555,0.50669,0.492],[0.4631,-0.53638,0.48252,0.5148],[0.4631,-0.53638,0.48252,0.5148],[0.49482,-0.50517,0.49731,0.50264],[0.505555,-0.494155,0.511935,0.487995],[0.505555,-0.494155,0.511935,0.487995],[0.49764,-0.50235,0.498,0.50199],[0.52241,-0.47756,0.49586,0.50313],[0.52241,-0.47756,0.49586,0.50313],[-0.56563,0.42434,-0.56563,-0.42434]],
    SINAIS: [[1,1,1],[1,1,1],[-1,-1,1],[1,-1,-1],[-1,1,-1],[1,1,1],[-1,-1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,1],[1,1,-1],[-1,1,1],[1,1,-1],[-1,1,1],[1,1,-1],[-1,1,1],[1,1,-1],[-1,1,1],[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1],[1,1,1],[1,-1,1],[1,-1,1],[1,-1,1],[-1,-1,-1],[-1,-1,-1],[-1,-1,-1],[-1,-1,-1],[-1,-1,-1],[-1,-1,-1],[1,1,-1],[1,1,-1],[1,1,-1],[1,1,-1],[1,1,-1],[1,1,-1],[-1,-1,-1],[-1,-1,-1],[-1,-1,-1],[1,-1,1],[1,-1,1],[1,-1,1],[1,-1,1],[1,-1,1],[1,-1,1],[-1,1,1],[-1,1,1],[-1,1,1],[-1,1,1],[-1,1,1],[-1,1,1],[1,1,1]],
  };
  const MUSCULOS = T_.MUSCULOS, MAX = T_.MAX, MIN = T_.MIN, DOOSSO = T_.DOOSSO, PREQ = T_.PREQ, POSTQI = T_.POSTQI, SINAIS = T_.SINAIS;
  const IDX_MUSCULO = new Map(MUSCULOS.map((n, i) => [n, i]));
  // nomes antigos dos dedos ("Left Index 1 Stretched" → "LeftHand.Index.1 Stretched")
  const nomeMusculo = (n) => { const m = /^(Left|Right) (Thumb|Index|Middle|Ring|Little) (\d Stretched|Spread)$/.exec(n); return m ? `${m[1]}Hand.${m[2]}.${m[3]}` : n; };

  // ── Os 55 ossos do Unity (ordem do HumanTrait): nome no VRM, pai e repouso no esqueleto de referência ──
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const OSSOS = [ // [vrm, pai (índice), linhas da base do repouso]
    ["hips", -1, I],
    ["leftUpperLeg", 0, [-1, 0, 0, 0, -1, 0, 0, 0, 1]], ["rightUpperLeg", 0, [-1, 0, 0, 0, -1, 0, 0, 0, 1]],
    ["leftLowerLeg", 1, [-1, 0, 0, 0, 1, 0, 0, 0, -1]], ["rightLowerLeg", 2, [-1, 0, 0, 0, 1, 0, 0, 0, -1]],
    ["leftFoot", 3, [-1, 0, 0, 0, 0, -1, 0, -1, 0]], ["rightFoot", 4, [-1, 0, 0, 0, 0, -1, 0, -1, 0]],
    ["spine", 0, I], ["chest", 7, I], ["neck", 54, I], ["head", 9, I],
    ["leftShoulder", 54, [0, 1, 0, 0, 0, 1, 1, 0, 0]], ["rightShoulder", 54, [0, -1, 0, 0, 0, 1, -1, 0, 0]],
    ["leftUpperArm", 11, [-1, 0, 0, 0, 1, 0, 0, 0, -1]], ["rightUpperArm", 12, [-1, 0, 0, 0, 1, 0, 0, 0, -1]],
    ["leftLowerArm", 13, [0, 0, -1, 0, 1, 0, 1, 0, 0]], ["rightLowerArm", 14, [0, 0, 1, 0, 1, 0, -1, 0, 0]],
    ["leftHand", 15, [0, 0, 1, 0, 1, 0, -1, 0, 0]], ["rightHand", 16, [0, 0, -1, 0, 1, 0, 1, 0, 0]],
    ["leftToes", 5, [-1, 0, 0, 0, 1, 0, 0, 0, -1]], ["rightToes", 6, [-1, 0, 0, 0, 1, 0, 0, 0, -1]],
    ["leftEye", 10, [1, 0, 0, 0, 0, -1, 0, 1, 0]], ["rightEye", 10, [1, 0, 0, 0, 0, -1, 0, 1, 0]], ["jaw", 10, [-1, 0, 0, 0, 0, 1, 0, 1, 0]],
  ];
  for (const [l, mao, polegar] of [["left", 17, [0, -0.577, 0.816, 0, 0.816, 0.577, -1, 0, 0]], ["right", 18, [0, 0.577, -0.816, 0, 0.816, 0.577, 1, 0, 0]]]) {
    for (const d of ["Thumb", "Index", "Middle", "Ring", "Little"]) {
      const partes = d === "Thumb" ? ["Metacarpal", "Proximal", "Distal"] : ["Proximal", "Intermediate", "Distal"];
      partes.forEach((p, i) => OSSOS.push([l + d + p, i ? OSSOS.length - 1 : mao, d === "Thumb" && !i ? polegar : I]));
    }
  }
  OSSOS.push(["upperChest", 8, I]); // 54
  /** Ordem com os pais antes dos filhos (o upperChest, que é o 54, vem logo depois do chest). */
  const ORDEM = [0, 1, 2, 3, 4, 5, 6, 7, 8, 54, ...Array.from({ length: 46 }, (_, i) => i + 9)];

  // o corpo (25 ossos, "mono" no Unity): para o centro de massa e para onde o tronco aponta
  const MONO = [0, 1, 2, 3, 4, 5, 6, 7, 8, 54, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
  const PAI_MONO = [0, 0, 0, 1, 2, 3, 4, 0, 7, 8, 9, 10, 9, 9, 12, 13, 14, 15, 16, 17, 5, 6, 11, 11, 11];
  const POS_MONO = [[0, 1, 0], [0.078713, -0.064749, -0.01534], [-0.078713, -0.064749, -0.01534], [0, 0.42551, 0.003327], [0, 0.425511, 0.003317],
    [0, 0.426025, 0.029196], [0, 0.426025, 0.029188], [0, 0.097642, 0.001261], [0, 0.096701, -0.009598], [0, 0.087269, -0.013171], [0, 0.159882, -0.02413],
    [0, 0.092236, 0.016159], [0.043831, 0.104972, -0.025203], [-0.043826, 0.104974, -0.025203], [-0.021406, 0.101581, -0.005031], [0.021406, 0.101586, -0.005033],
    [0, 0.267001, 0], [0, 0.267001, 0], [0, 0.271675, 0], [0, 0.271675, -0.000001], [0, 0.102715, -0.083708], [0, 0.102715, -0.083708], [0.02, 0.04, 0], [-0.02, 0.04, 0], [0, 0.02, 0]];
  const COMPRIMENTO = [0.10307, 0.425523, 0.425524, 0.427024, 0.427023, 0.132504, 0.132504, 0.097176, 0.088258, 0.166514, 0.093641, 0.172637, 0.103934, 0.103938,
    0.267001, 0.267001, 0.271675, 0.271675, 0.090144, 0.090134, 0.088978, 0.088978, 0.02, 0.02, 0.01];
  const MASSA = [0.145455, 0.121212, 0.121212, 0.0484849, 0.0484849, 0.00969697, 0.00969697, 0.030303, 0.145455, 0.145455, 0.0121212, 0.0484849,
    0.00606061, 0.00606061, 0.0242424, 0.0242424, 0.0181818, 0.0181818, 0.00606061, 0.00606061, 0.00242424, 0.00242424, 0, 0, 0];
  /** A torção dividida com o osso de cima (como o Unity faz: metade no antebraço, metade no braço...). */
  const TORCAO_DE = { 3: 1, 5: 3, 4: 2, 6: 4, 15: 13, 17: 15, 16: 14, 18: 16 };

  // ── Quatérnios em [x, y, z, w] (sem depender do three.js, para dar para testar fora do navegador) ──
  const mul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const inv = (q) => [-q[0], -q[1], -q[2], q[3]];
  const norm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
  function girar(q, v) { // q · v · q⁻¹
    const [x, y, z, w] = q, [vx, vy, vz] = v;
    const ix = w * vx + y * vz - z * vy, iy = w * vy + z * vx - x * vz, iz = w * vz + x * vy - y * vx, iw = -x * vx - y * vy - z * vz;
    return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
  }
  /** Matriz de rotação (m[linha][coluna], 3×3 em linhas) → quatérnio. */
  function deMatriz(m) {
    const [m11, m12, m13, m21, m22, m23, m31, m32, m33] = m, tr = m11 + m22 + m33;
    let q;
    if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); q = [(m32 - m23) * s, (m13 - m31) * s, (m21 - m12) * s, 0.25 / s]; }
    else if (m11 > m22 && m11 > m33) { const s = 2 * Math.sqrt(1 + m11 - m22 - m33); q = [0.25 * s, (m12 + m21) / s, (m13 + m31) / s, (m32 - m23) / s]; }
    else if (m22 > m33) { const s = 2 * Math.sqrt(1 + m22 - m11 - m33); q = [(m12 + m21) / s, 0.25 * s, (m23 + m32) / s, (m13 - m31) / s]; }
    else { const s = 2 * Math.sqrt(1 + m33 - m11 - m22); q = [(m13 + m31) / s, (m23 + m32) / s, 0.25 * s, (m21 - m12) / s]; }
    return norm(q);
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const soma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  /** Balanço e torção (unidot: transform_util.swing_twist). x = torção; y, z = balanço. */
  function balancoTorcao(x, y, z) {
    const yz = Math.sqrt(y * y + z * z), sinc = Math.abs(yz) < 1e-8 ? 0.5 : Math.sin(yz / 2) / yz;
    const sw = Math.cos(yz / 2), tw = Math.cos(x / 2), tx = Math.sin(x / 2);
    return [sw * tx, (z * tx + y * tw) * sinc, (z * tw - y * tx) * sinc, sw * tw];
  }
  /** Os três músculos de um osso → a rotação dele em relação ao pai (unidot: calculate_humanoid_rotation). */
  function rotacaoDoOsso(b, tri, doPost = false) {
    const ms = DOOSSO[b], a = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const m = ms[i];
      if (m < 0 || !tri[i]) continue;
      a[i] = tri[i] * (tri[i] >= 0 ? MAX[m] : -MIN[m]) * Math.PI / 180 * SINAIS[b][i];
    }
    const pre = doPost ? norm(inv(POSTQI[b])) : PREQ[b];
    return norm(mul(mul(pre, balancoTorcao(a[0], -a[1], -a[2])), POSTQI[b]));
  }

  // repouso no mundo (pose em T do esqueleto de referência)
  const REP_LOCAL = OSSOS.map((o) => deMatriz(o[2]));
  const REP_MUNDO = [];
  for (const b of ORDEM) REP_MUNDO[b] = OSSOS[b][1] < 0 ? REP_LOCAL[b] : norm(mul(REP_MUNDO[OSSOS[b][1]], REP_LOCAL[b]));

  // ── Leitura do .anim (YAML do Unity) ────────────────────────────────
  const numero = (s) => { s = String(s).trim(); return s === "Infinity" ? Infinity : s === "-Infinity" ? -Infinity : parseFloat(s); };
  /**
   * Lê um AnimationClip do Unity em texto. Devolve {nome, duracao, repetir, curvas: Map(atributo → [{t, v, ent, sai}]),
   * ajustes: {nivel, giroY, espelho}} — só as curvas de músculos e do corpo (classID 95, sem caminho).
   */
  function lerAnim(texto) {
    if (!/AnimationClip:/.test(texto.slice(0, 4000))) {
      if (/^\s*Kaydara FBX|^\0|�/.test(texto.slice(0, 200))) throw new Error("esse .anim está em formato binário (só abrem os .anim em texto, o padrão do Unity).");
      throw new Error("esse arquivo não é uma animação do Unity (AnimationClip).");
    }
    const linhas = texto.split(/\r?\n/);
    const pegar = (chave) => { const re = new RegExp("^\\s*" + chave + ":\\s*(.*)$"); for (const l of linhas) { const m = re.exec(l); if (m) return m[1].trim(); } return null; };
    const lerSecao = (nomeSecao) => {
      const curvas = new Map();
      let i = linhas.findIndex((l) => l === "  " + nomeSecao + ":");
      if (i < 0) return curvas;
      let chaves = [], atual = null, atributo = null, caminho = "", classe = null;
      const fechar = () => { if (atributo !== null && classe === 95 && !caminho && chaves.length) curvas.set(atributo, chaves); chaves = []; atual = null; atributo = null; caminho = ""; classe = null; };
      for (i++; i < linhas.length; i++) {
        const l = linhas[i];
        if (/^  [^\s-]/.test(l)) break; // a próxima seção
        let m;
        if (/^  - curve:/.test(l)) { fechar(); continue; }
        if ((m = /^\s+(?:- serializedVersion: \d+|time: (.*))$/.exec(l))) {
          if (m[1] !== undefined) { atual = { t: numero(m[1]), v: 0, ent: 0, sai: 0 }; chaves.push(atual); }
          continue;
        }
        if (atual && (m = /^\s+(value|inSlope|outSlope): (.*)$/.exec(l))) { atual[{ value: "v", inSlope: "ent", outSlope: "sai" }[m[1]]] = numero(m[2]); continue; }
        if ((m = /^    attribute: (.*)$/.exec(l))) { atributo = nomeMusculo(m[1].trim()); continue; }
        if ((m = /^    path: ?(.*)$/.exec(l))) { caminho = m[1].trim(); continue; }
        if ((m = /^    classID: (\d+)/.exec(l))) { classe = +m[1]; continue; }
      }
      fechar();
      return curvas;
    };
    let curvas = lerSecao("m_FloatCurves");
    if (![...curvas.keys()].some((k) => IDX_MUSCULO.has(k) || /^Root[TQ]\./.test(k))) curvas = lerSecao("m_EditorCurves");
    if (pegar("m_Compressed") === "1" && !curvas.size) throw new Error("essa animação está comprimida no Unity (desligue \"Anim. Compression\" e exporte de novo).");
    const espelho = pegar("m_Mirror") === "1";
    if (espelho) curvas = espelhar(curvas);
    const inicio = numero(pegar("m_StartTime") || 0) || 0, fim = numero(pegar("m_StopTime") || 0) || 0;
    let ultimo = 0;
    for (const c of curvas.values()) ultimo = Math.max(ultimo, c[c.length - 1].t);
    return {
      nome: pegar("m_Name") || "",
      inicio, duracao: Math.max(fim - inicio, 0) || ultimo,
      repetir: pegar("m_LoopTime") === "1",
      curvas,
      ajustes: { nivel: numero(pegar("m_Level") || 0) || 0, giroY: numero(pegar("m_OrientationOffsetY") || 0) || 0, espelho },
    };
  }
  /**
   * "Mirror" do Unity (a mesma animação para o outro lado): troca os músculos da esquerda pelos da direita, inverte
   * os de "Left-Right" (inclinar, torcer, virar) e espelha o corpo (RootT.x, e o giro do RootQ em Y e Z).
   */
  function espelhar(curvas) {
    const out = new Map();
    const negar = (c) => c.map((k) => ({ t: k.t, v: -k.v, ent: -k.ent, sai: -k.sai }));
    for (const [nome, c] of curvas) {
      if (/Left-Right/.test(nome) || /^RootT\.x$|^RootQ\.[yz]$/.test(nome)) out.set(nome, negar(c));
      else if (/Left/.test(nome)) out.set(nome.replace("Left", "Right"), c);
      else if (/Right/.test(nome)) out.set(nome.replace("Right", "Left"), c);
      else out.set(nome, c);
    }
    return out;
  }

  /** Valor de uma curva do Unity no tempo t (Hermite, com as inclinações de cada chave; infinito = degrau). */
  function amostrar(c, t) {
    if (!c || !c.length) return 0;
    if (t <= c[0].t) return c[0].v;
    const n = c.length;
    if (t >= c[n - 1].t) return c[n - 1].v;
    let a = 0, b = n - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (c[m].t <= t) a = m; else b = m; }
    const k0 = c[a], k1 = c[b], dt = k1.t - k0.t;
    if (dt <= 0) return k1.v;
    if (!Number.isFinite(k0.sai) || !Number.isFinite(k1.ent)) return k0.v;
    const s = (t - k0.t) / dt, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * k0.v + (s3 - 2 * s2 + s) * k0.sai * dt + (-2 * s3 + 3 * s2) * k1.v + (s3 - s2) * k1.ent * dt;
  }

  // ── Uma pose (um quadro) ────────────────────────────────────────────
  /**
   * músculos: Float64Array(95); raizT, raizQ: o corpo no Unity (ou null).
   * Devolve {mundo: [quatérnio do osso no mundo, a partir da pose em T], quadril: [x, y, z] em alturas do quadril}.
   */
  function pose(musc, raizT, raizQ, ajustes = {}) {
    const local = new Array(55);
    const tri = (b) => DOOSSO[b].map((m) => (m < 0 ? 0 : musc[m]));
    for (let b = 1; b < 55; b++) local[b] = rotacaoDoOsso(b, tri(b));
    // o corpo sem o quadril girado: posições para o centro de massa e para onde o tronco aponta
    const P = [POS_MONO[0]], R = [[0, 0, 0, 1]];
    for (let i = 1; i < 25; i++) {
      const p = PAI_MONO[i];
      P[i] = soma(P[p], girar(R[p], POS_MONO[i]));
      R[i] = norm(mul(R[p], local[MONO[i]]));
    }
    let x = sub(soma(P[14], P[1]), soma(P[15], P[2])), y = sub(soma(P[14], P[15]), soma(P[1], P[2]));
    x = unit(x); y = unit(y);
    const z = unit(cruz(x, y)); x = cruz(y, z);
    const massaQ = deMatriz([x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]);
    let soma_ = 1e-6, massaT = [0, 0, 0];
    for (let i = 0; i < 25; i++) {
      if (!MASSA[i]) continue;
      const c = soma(P[i], girar(R[i], [0, COMPRIMENTO[i] / 2, 0]));
      massaT = soma(massaT, c.map((v) => v * MASSA[i]));
      soma_ += MASSA[i];
    }
    massaT = massaT.map((v) => v / soma_);
    // do Unity (mão esquerda, X para a direita da personagem) para cá (mão direita, X para a esquerda): espelha o X
    let alvoQ = raizQ ? norm([raizQ[0], -raizQ[1], -raizQ[2], raizQ[3]]) : massaQ;
    if (ajustes.giroY) { const a = -ajustes.giroY * Math.PI / 360; alvoQ = norm(mul([0, Math.sin(a), 0, Math.cos(a)], alvoQ)); }
    const alvoT = raizT ? [-raizT[0], raizT[1] + (ajustes.nivel || 0), raizT[2]] : [massaT[0], massaT[1], massaT[2]];
    const giroQuadril = norm(mul(alvoQ, inv(massaQ)));
    const quadril = sub(alvoT, girar(giroQuadril, sub(massaT, P[0])));
    // a torção dividida (só para mostrar; o centro de massa usa a torção inteira, como no Unity)
    for (const [b, a] of Object.entries(TORCAO_DE)) {
      const tb = tri(+b), ta = tri(a);
      local[b] = norm(mul(rotacaoDoOsso(a, [ta[0] * 0.5, 0, 0], true), rotacaoDoOsso(+b, [tb[0] * 0.5, tb[1], tb[2]])));
    }
    local[0] = giroQuadril;
    // no mundo, e o quanto cada osso girou desde a pose em T
    const W = new Array(55), D = new Array(55);
    for (const b of ORDEM) {
      W[b] = OSSOS[b][1] < 0 ? local[b] : norm(mul(W[OSSOS[b][1]], local[b]));
      D[b] = norm(mul(W[b], inv(REP_MUNDO[b])));
    }
    return { mundo: D, quadril: [quadril[0], quadril[1] - 1, quadril[2]] };
  }

  /** Os músculos e o corpo de um clip num tempo. */
  function quadro(anim, t, idx) {
    const musc = new Float64Array(95);
    for (const [i, c] of idx.musculos) musc[i] = Math.max(-2, Math.min(2, amostrar(c, t)));
    const rt = idx.raizT ? idx.raizT.map((c) => amostrar(c, t)) : null;
    const rq = idx.raizQ ? norm(idx.raizQ.map((c) => amostrar(c, t))) : null;
    return pose(musc, rt, rq, anim.ajustes);
  }

  /** O índice das curvas de um clip: quais músculos, o corpo e quais grupos de ossos ele mexe. */
  function indexar(anim) {
    const musculos = [];
    for (const [nome, c] of anim.curvas) { const i = IDX_MUSCULO.get(nome); if (i !== undefined) musculos.push([i, c]); }
    const pega = (pre, eixos) => (eixos.every((e) => anim.curvas.has(pre + e)) ? eixos.map((e) => anim.curvas.get(pre + e)) : null);
    const raizT = pega("RootT.", ["x", "y", "z"]), raizQ = pega("RootQ.", ["x", "y", "z", "w"]);
    const tem = new Set(musculos.map(([i]) => i));
    const maoMexe = (lado) => MUSCULOS.some((n, i) => n.startsWith(lado + "Hand.") && tem.has(i));
    const corpoMexe = [...tem].some((i) => i < 55) || !!raizQ || !!raizT;
    return { musculos, raizT, raizQ, maoEsq: maoMexe("Left"), maoDir: maoMexe("Right"), corpo: corpoMexe };
  }

  /** Os ossos (nomes do VRM) que o clip mexe. Os dedos só entram se a mão for animada (senão ficam no descanso). */
  function ossosDoClip(idx) {
    const out = [];
    for (const b of ORDEM) {
      const n = OSSOS[b][0];
      if (n === "leftEye" || n === "rightEye" || n === "jaw") continue;
      const dedo = b >= 24 && b <= 53;
      if (dedo ? (b < 39 ? idx.maoEsq : idx.maoDir) : idx.corpo) out.push(b);
    }
    return out;
  }

  const QPS = 30;
  /**
   * .anim (texto) → AnimationClip no espaço canônico do palco 3D ("<osso>.quaternion" em relação ao pai,
   * "hips.position" em alturas do quadril a partir da pose em pé).
   */
  function clip(texto, nome) {
    const T = window.THREE;
    const anim = typeof texto === "string" ? lerAnim(texto) : texto;
    const idx = indexar(anim);
    if (!idx.musculos.length && !idx.raizQ) throw new Error("essa animação não mexe no corpo (não é Humanoid: deve ser de um objeto, de um rosto ou de um parâmetro).");
    const ossos = ossosDoClip(idx), pais = C.PAIS_VRM || {};
    const dur = Math.max(1 / QPS, anim.duracao), N = Math.max(2, Math.round(dur * QPS) + 1);
    const tempos = new Float32Array(N), valores = ossos.map(() => new Float32Array(N * 4)), quadril = new Float32Array(N * 3);
    const indiceDe = new Map(OSSOS.map((o, i) => [o[0], i]));
    const anterior = [];
    for (let k = 0; k < N; k++) {
      const t = Math.min(dur, k / QPS);
      tempos[k] = t;
      const q = quadro(anim, anim.inicio + t, idx);
      ossos.forEach((b, j) => {
        const n = OSSOS[b][0];
        let p = pais[n] !== undefined ? pais[n] : OSSOS[OSSOS[b][1]] && OSSOS[OSSOS[b][1]][0];
        let l = p ? norm(mul(inv(q.mundo[indiceDe.get(p)]), q.mundo[b])) : q.mundo[b];
        if (anterior[j] && anterior[j][0] * l[0] + anterior[j][1] * l[1] + anterior[j][2] * l[2] + anterior[j][3] * l[3] < 0) l = l.map((v) => -v);
        anterior[j] = l;
        valores[j].set(l, k * 4);
      });
      quadril.set(q.quadril, k * 3);
    }
    const tracks = ossos.map((b, j) => new T.QuaternionKeyframeTrack(OSSOS[b][0] + ".quaternion", tempos, valores[j]));
    if (idx.corpo) tracks.push(new T.VectorKeyframeTrack("hips.position", tempos, quadril));
    const c = new T.AnimationClip(nome || anim.nome || "Animação", dur, tracks);
    c.userData = { repetir: anim.repetir, pose: dur <= 0.2 };
    return c;
  }

  // ── Menus do VRChat ─────────────────────────────────────────────────
  /** Os documentos de um arquivo YAML do Unity: [{tipo, id, texto}]. */
  function documentos(texto) {
    const out = [];
    const re = /^--- !u!(\d+) &(-?\d+)[^\n]*\n/gm;
    let m, ant = null;
    while ((m = re.exec(texto))) { if (ant) ant.texto = texto.slice(ant.ini, m.index); ant = { tipo: +m[1], id: m[2], ini: m.index + m[0].length }; out.push(ant); }
    if (ant) ant.texto = texto.slice(ant.ini);
    return out;
  }
  const guidDe = (s) => { const m = /guid: ([0-9a-f]{32})/i.exec(s || ""); return m ? m[1].toLowerCase() : null; };
  const fileIdDe = (s) => { const m = /fileID: (-?\d+)/.exec(s || ""); return m ? m[1] : null; };

  /**
   * Lê o que um pacote do VRChat diz das animações. arquivos: Map caminho → Blob (de um .unitypackage, com .guids).
   * Devolve {porAnim: Map(caminho do .anim → {rotulo, icone (caminho do .png), pagina, ordem})}.
   * Liga: controle do menu (parâmetro = valor) → transição da camada Action com a mesma condição → estado → movimento
   * (o .anim, ou o primeiro de uma Blend Tree).
   */
  async function lerMenus(arquivos) {
    const guids = arquivos.guids || new Map();
    const caminhoDo = (g) => (g ? guids.get(g) : null);
    const porAnim = new Map();
    const textoDe = async (c) => { const b = arquivos.get(c); return b ? await b.text() : ""; };
    // 1. os menus (Expression Menu: MonoBehaviour com "controls:")
    const menus = [];
    for (const c of arquivos.keys()) {
      if (!/\.asset$/i.test(c)) continue;
      const b = arquivos.get(c);
      if (b.size > 400000) continue;
      const t = await b.text();
      if (!/\n  controls:/.test(t)) continue;
      const controles = [];
      for (const bloco of t.split(/\n  - name: /).slice(1)) {
        const nome = bloco.split("\n")[0].trim();
        const tipo = +((/\n    type: (\d+)/.exec(bloco) || [])[1] || 0);
        const parametro = ((/\n    parameter:\s*\n      name: ?(.*)/.exec(bloco) || [])[1] || "").trim();
        const valor = numero((/\n    value: (.*)/.exec(bloco) || [])[1] || 0) || 0;
        const icone = caminhoDo(guidDe((/\n    icon: (.*)/.exec(bloco) || [])[1]));
        const sub = caminhoDo(guidDe((/\n    subMenu: (.*)/.exec(bloco) || [])[1]));
        controles.push({ nome, tipo, parametro, valor, icone, sub });
      }
      menus.push({ caminho: c, nome: ((/\n  m_Name: (.*)/.exec(t) || [])[1] || "").trim(), controles });
    }
    if (!menus.length) return { porAnim, menus };
    // 2. os Animator Controllers: transição (condição "igual a") → estado → movimento
    const destinos = []; // {parametro, valor, motion: {guid, fileID}, controller}
    for (const c of arquivos.keys()) {
      if (!/\.controller$/i.test(c)) continue;
      const docs = documentos(await textoDe(c));
      const porId = new Map(docs.map((d) => [d.id, d]));
      const motionDoEstado = (id) => { const d = porId.get(id); return d && /\n  m_Motion: (.*)/.exec(d.texto) ? /\n  m_Motion: (.*)/.exec(d.texto)[1] : null; };
      for (const d of docs) {
        if (d.tipo !== 1101) continue; // AnimatorStateTransition
        const dst = fileIdDe((/\n  m_DstState: (.*)/.exec(d.texto) || [])[1]);
        if (!dst || dst === "0") continue;
        for (const m of d.texto.matchAll(/- m_ConditionMode: (\d+)\n\s+m_ConditionEvent: (.*)\n\s+m_EventTreshold: (.*)/g)) {
          if (+m[1] !== 6 && +m[1] !== 1) continue; // 6 = igual a (int), 1 = verdadeiro (bool)
          destinos.push({ parametro: m[2].trim(), valor: +m[1] === 1 ? 1 : numero(m[3]), motion: motionDoEstado(dst), porId, controller: c });
        }
      }
    }
    // o .anim de um movimento: o próprio, ou o primeiro filho de uma Blend Tree (no controller ou num .asset)
    const animDe = async (motion, porId, fundo = 0) => {
      if (!motion || fundo > 4) return null;
      const g = guidDe(motion), id = fileIdDe(motion);
      if (g) {
        const c = caminhoDo(g);
        if (!c) return null;
        if (/\.anim$/i.test(c)) return c;
        if (/\.asset$/i.test(c)) { const t = await textoDe(c); const m = /m_Motion: (.*)/.exec(t); return m ? animDe(m[1], new Map(documentos(t).map((d) => [d.id, d])), fundo + 1) : null; }
        return null;
      }
      const d = id && porId && porId.get(id);
      if (d && d.tipo === 206) { const m = /m_Motion: (.*)/.exec(d.texto); return m ? animDe(m[1], porId, fundo + 1) : null; }
      return null;
    };
    // 3. percorre os menus a partir dos que não são submenu de ninguém (as páginas, na ordem do "Mais")
    const subs = new Set(menus.flatMap((m) => m.controles.map((c) => c.sub).filter(Boolean)));
    const visitados = new Set();
    let ordem = 0;
    const visitar = async (menu, pagina) => {
      if (!menu || visitados.has(menu.caminho)) return;
      visitados.add(menu.caminho);
      for (const ctl of menu.controles) {
        if (ctl.tipo === 103) { await visitar(menus.find((m) => m.caminho === ctl.sub), pagina + 1); continue; }
        if (!ctl.parametro || (ctl.tipo !== 101 && ctl.tipo !== 102)) continue;
        const d = destinos.find((x) => x.parametro === ctl.parametro && Math.abs(x.valor - ctl.valor) < 1e-4);
        const anim = d ? await animDe(d.motion, d.porId) : null;
        if (anim && !porAnim.has(anim)) porAnim.set(anim, { rotulo: ctl.nome, icone: ctl.icone, pagina, ordem: ordem++ });
      }
    };
    for (const m of menus.filter((m) => !subs.has(m.caminho))) await visitar(m, 0);
    return { porAnim, menus };
  }

  C.animUnity = { lerAnim, clip, lerMenus, _pose: pose, _rotacaoDoOsso: rotacaoDoOsso, _amostrar: amostrar, _OSSOS: OSSOS, _REP_LOCAL: REP_LOCAL, _mul: mul, _inv: inv };
})();
