/*
 * WEBC — o companheiro: um bot (uma das suas personagens VRoid, ou o Y Bot) que anda no mapa com você.
 *
 *   - Seguir: vem atrás de você (correndo quando você corre ou fica longe); longe demais ou preso, aparece do seu lado.
 *   - Ficar aqui, Vir até mim, Ir até onde a câmera olha, Passear (anda por perto e para de vez em quando).
 *   - Pegar: vai até o objeto de pegar do mapa (o que a câmera aponta, ou o mais perto), pega, traz e entrega na sua
 *     frente; Jogar para mim; Soltar.
 *   - Animação: toca um movimento dos seus pacotes (sentar, dançar, emotes); andar tira a animação, como a sua.
 *     Imitar: faz as mesmas ações que você (o menu de ações), a mesma expressão e pula junto.
 *   - Expressões (feliz, brava...), acenar, falar (um balão com uma frase curta quando recebe uma ordem).
 *
 * O corpo é como o seu: uma cápsula com gravidade que desliza no chão, nas paredes e nos degraus (a árvore de
 * colisão do mapa, js/mundo.js), os pés no chão (js/ik.js) e o andar próprio (C.poseDeAndar) ou o dos pacotes. Sem
 * mapa de caminhos: vai reto, desvia do que estiver na frente (raios em leque), pula quando trava e, preso de vez,
 * desiste (ou, seguindo você, aparece do seu lado).
 *
 * Numa sala, só você vê o seu companheiro (os objetos que ele carrega se mexem para todos).
 *
 * new C.Companheiro(mundo) · chamar(id) · dispensar() · ordem(nome, arg) · tocar(idMovimento) · pararAnimacao() ·
 * expressar(emocao) · personagens() · comoPessoa() · atualizar(dt)
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const t = (s, v) => (C.t ? C.t(s, v) : s);
  const PREF = "companhia.companheiro";
  const YBOT = "ybot";
  const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
  const angulo = (d) => Math.atan2(Math.sin(d), Math.cos(d));
  const FRASES = {
    seguir: ["Vou com você!", "Bora!", "Te sigo."], ficar: ["Fico aqui.", "Tá bom, espero."], vir: ["Indo!", "Já vou!"], ir: ["Indo lá!", "Deixa comigo."],
    passear: ["Vou dar uma volta."], pegar: ["Vou buscar!", "Deixa que eu pego."], peguei: ["Peguei!"], entregar: ["Aqui está!", "Toma!"], jogar: ["Pega!"],
    soltar: ["Pronto."], nada: ["Não achei nada para pegar."], preso: ["Não consigo chegar lá."], cheguei: ["Cheguei!"], oi: ["Oi!", "Olá!"],
  };

  class Companheiro {
    constructor(mundo) {
      const T = window.THREE;
      this.mundo = mundo;
      this.palco = mundo.palco;
      this.cfg = { id: null, nome: "", ligado: false, distancia: 1.4, falar: true, imitar: false };
      try { Object.assign(this.cfg, JSON.parse(LNUX.preferencia.ler(PREF, "{}"))); } catch (e) { /* padrão */ }
      this.av = null;            // o avatar (js/sala.js: C.avatarDeFora.abrir)
      this.vez = 0;              // cada chamar() é uma vez: um avatar que chega atrasado é jogado fora
      this.grupo = new T.Group();
      this.grupo.name = "companheiro";
      this.grupo.visible = false;
      this.palco.cena.add(this.grupo);
      this.rotulo = null;
      this.balao = null;
      this.balaoAte = 0;
      this.modo = "seguir";      // seguir | ficar | vir | ir | passear | pegar | trazer
      this.destino = null;       // ir / passear: o ponto
      this.casa = null;          // passear: em volta de onde
      this.corpo = null;         // pegar: o corpo (js/fisica.js) que vai buscar ou está segurando
      this.segurando = false;
      this.jogarDepois = false;  // trazer e jogar (em vez de entregar)
      this.vel = new T.Vector3();
      this.rumo = 0;
      this.rumoAlvo = null;      // parado: para onde virar (para você, quando está perto)
      this.noChao = true;
      this.tempoNoAr = 0;
      this.estado = "parado";    // parado | andando | correndo | pulando
      this.fase = 0;
      this.pesoAndar = 0; this.pesoCorrer = 0; this.pesoPulo = 0;
      this.altura = 1.6;
      this.anim = C.Animador ? new C.Animador() : null;
      this.descanso = C.poseDescanso ? C.poseDescanso(1.2) : {};
      if (this.anim) this.anim.definirDescanso(this.descanso);
      this.clipTocando = null;
      this.imitado = null;       // a ação sua que está imitando (id)
      this.emocao = "neutra";
      this.emocaoAte = 0;
      this.acenar = 0;
      this.piscar = performance.now() + 2000;
      this.pose = {};
      for (const n of C.OSSOS_VRM || []) this.pose[n] = new T.Quaternion();
      this.quadril = new T.Vector3();
      this.estadoIk = {};
      this.preso = 0;            // há quanto tempo quer andar e não sai do lugar (s)
      this.pulosPreso = 0;
      this.esperar = 0;          // passear: quanto falta para escolher outro lugar
      this.desvio = 0;           // o lado do último desvio (para não ficar indo e voltando)
      this.desvioAte = 0;
      this.precisaAparecer = false;
      this._v = new T.Vector3(); this._v2 = new T.Vector3(); this._v3 = new T.Vector3();
      this._q = new T.Quaternion(); this._e = new T.Euler();
      this._seg = new T.Line3(); this._caixa = new T.Box3(); this._raio = new T.Ray();
      this._frente = new T.Vector3();
      // estava com você da última vez: volta quando você entra no mapa
      this.palco.on("mundo", (sim) => {
        if (!sim || !this.cfg.ligado || !this.cfg.id || this.av || this.chamando) return;
        this.chamando = this.chamar(this.cfg.id).catch((e) => { console.warn("companheiro:", e); this.cfg.ligado = false; this.salvar(); this.emitir(); }).finally(() => { this.chamando = null; });
      });
    }
    get ativo() { return !!(this.av && this.cfg.ligado); }
    get raio() { return Math.max(0.12, this.altura * 0.16); }
    get posicao() { return this.grupo.position; }
    salvar() { try { LNUX.preferencia.gravar(PREF, JSON.stringify(this.cfg)); } catch (e) { /* sem armazenamento */ } }
    emitir() { this.palco.emit("companheiro", { ativo: this.ativo, modo: this.modo, nome: this.cfg.nome, segurando: this.segurando }); }

    // ── escolher, chamar e mandar embora ────────────────────────────
    /** As personagens que podem ser o companheiro: o Y Bot e as suas VRoid (.vrm). [{id, nome}] */
    async personagens() {
      const l = C.listarPersonagens ? await C.listarPersonagens() : [];
      const padrao = new Set([LNUX.preferencia.ler("companhia.sala-boneco", ""), LNUX.preferencia.ler("companhia.sala-boneco-ybot", "")].filter(Boolean));
      return [{ id: YBOT, nome: "Y Bot" }, ...l.filter((x) => x.tipo === "vrm" && !padrao.has(x.id)).map((x) => ({ id: x.id, nome: x.nome }))];
    }
    /** Abre a personagem e põe o companheiro do seu lado. id: de C.listarPersonagens, ou "ybot". */
    async chamar(id = this.cfg.id || YBOT) {
      const D = C.avatarDeFora;
      if (!D) throw new Error(t("O companheiro precisa do jogo 3D."));
      if (C.prepararVRM) await C.prepararVRM();
      const vez = ++this.vez;
      let blob, ap = null, nome;
      if (id === YBOT) { blob = await C.bonecoYBot(); nome = "Y Bot"; }
      else {
        const p = await C.lerPersonagem(id);
        if (!p) throw new Error(t("Essa personagem não está mais guardada."));
        if (p.tipo !== "vrm") throw new Error(t("O companheiro precisa de uma personagem VRoid (.vrm)."));
        const r = (p.roupas || []).find((x) => x.id === p.roupaAtual) || (p.roupas || [])[0];
        if (!r) throw new Error(t("Essa personagem não tem roupa (.vrm)."));
        blob = r.blob;
        ap = { ajuste: p.esqueleto || null, ocultas: r.ocultas || [], texturas: r.texturas || {}, shaders: r.shaders || {}, pecas: r.ajustesPecas || {} };
        nome = (p.perfil && p.perfil.nome) || p.nome || "";
      }
      const av = await D.abrir(blob, 1024);
      if (vez !== this.vez) { try { window.CompanhiaVRM.VRMUtils.deepDispose(av.vrm.scene); } catch (e) { /* já foi */ } return false; }
      await D.aplicarAparencia(av, ap);
      if (vez !== this.vez) { try { window.CompanhiaVRM.VRMUtils.deepDispose(av.vrm.scene); } catch (e) { /* já foi */ } return false; }
      this.soltarAvatar();
      this.av = av;
      this.grupo.add(av.vrm.scene);
      this.altura = av.altura * (av.escala || 1) + (av.erguer || 0) * (av.escala || 1);
      if (this.anim) { this.anim.parar(0); this.anim.definirDescanso(av.descanso || this.descanso); }
      this.clipTocando = null;
      this.estadoIk = {};
      Object.assign(this.cfg, { id, nome, ligado: true });
      this.salvar();
      this.trocarRotulo();
      this.modo = "seguir";
      this.precisaAparecer = true;
      if (this.mundo.andando) this.aparecer();
      this.falar(this.frase("oi"));
      this.emitir();
      return true;
    }
    /** Manda o companheiro embora (solta o que estiver segurando). */
    dispensar() {
      this.vez++;
      this.largar();
      this.soltarAvatar();
      this.cfg.ligado = false;
      this.salvar();
      this.grupo.visible = false;
      this.emitir();
    }
    soltarAvatar() {
      const D = C.avatarDeFora;
      if (this.av) {
        this.grupo.remove(this.av.vrm.scene);
        try { window.CompanhiaVRM.VRMUtils.deepDispose(this.av.vrm.scene); } catch (e) { /* já foi */ }
        this.av = null;
      }
      if (D) { D.soltarPlaca(this.rotulo); D.soltarPlaca(this.balao); }
      this.rotulo = this.balao = null;
    }
    trocarRotulo() {
      const D = C.avatarDeFora;
      if (!D) return;
      D.soltarPlaca(this.rotulo);
      this.rotulo = D.placa(this.cfg.nome || "Bot", { titulo: { nome: t("Companheiro"), cor: "#38c793" } });
      this.grupo.add(this.rotulo);
      this.posicionarPlacas();
    }
    posicionarPlacas() {
      if (this.rotulo) this.rotulo.position.set(0, this.altura + 0.16, 0);
      if (this.balao) this.balao.position.set(0, this.altura + 0.3 + this.balao.userData.alto / 2 + (this.rotulo ? this.rotulo.userData.alto : 0), 0);
    }
    frase(tipo) { const l = FRASES[tipo] || [""]; return t(l[Math.floor(Math.random() * l.length)]); }
    falar(texto) {
      const D = C.avatarDeFora;
      if (!D || !texto || !this.av || this.cfg.falar === false) return;
      D.soltarPlaca(this.balao);
      this.balao = D.placa(texto, { fundo: "rgba(255,255,255,.94)", cor: "#1b2030", tamanho: 28 });
      this.grupo.add(this.balao);
      this.balaoAte = performance.now() + 2500 + Math.min(4000, texto.length * 60);
      this.posicionarPlacas();
    }
    /** Põe o companheiro do seu lado (atrás e à direita), no chão. */
    aparecer() {
      const m = this.mundo, eu = m.palco.raiz.position, r = m.rumo;
      const fx = Math.sin(r), fz = Math.cos(r), d = this.cfg.distancia || 1.4;
      const tentativas = [[-d, 0.7], [-d, -0.7], [0, 1.1], [0, -1.1], [d, 0.7], [0, 0]];
      let achou = null;
      for (const [frente, lado] of tentativas) {
        const x = eu.x + fx * frente + fz * lado, z = eu.z + fz * frente - fx * lado;
        const y = this.chao(x, eu.y + this.altura * 0.6, z, this.altura * 1.6);
        if (y !== null && Math.abs(y - eu.y) < 1 && this.livre(eu, x, y, z)) { achou = [x, y, z]; break; }
      }
      this.grupo.position.set(...(achou || [eu.x, eu.y, eu.z]));
      this.vel.set(0, 0, 0);
      this.rumo = r;
      this.preso = 0;
      this.precisaAparecer = false;
      this.grupo.visible = true;
    }
    /** Entre o ponto a (seus pés) e o lugar novo não há parede (na altura da cintura)? */
    livre(a, x, y, z) {
      const col = this.mundo.colisor;
      if (!col) return true;
      const T = window.THREE, o = this._v3.set(a.x, a.y + this.altura * 0.5, a.z), dir = this._v2.set(x - a.x, y + this.altura * 0.5 - o.y, z - a.z);
      const dist = dir.length();
      if (dist < 0.05) return true;
      this._raio.set(o, dir.multiplyScalar(1 / dist));
      const toque = col.geometry.boundsTree.raycastFirst(this._raio, T.DoubleSide);
      return !toque || toque.distance > dist + this.raio;
    }
    /** A altura do chão embaixo de (x, de, z), até "fundo" para baixo (ou null: não tem chão). */
    chao(x, de, z, fundo = 3) {
      const col = this.mundo.colisor;
      if (!col) return 0;
      const T = window.THREE;
      this._raio.origin.set(x, de, z);
      this._raio.direction.set(0, -1, 0);
      const toque = col.geometry.boundsTree.raycastFirst(this._raio, T.DoubleSide);
      return toque && toque.distance <= fundo ? toque.point.y : null;
    }

    // ── ordens ───────────────────────────────────────────────────────
    /**
     * nome: seguir | ficar | vir | ir (arg: Vector3, ou nada = onde a câmera olha) | passear | pegar (arg: corpo, ou nada
     * = o que a câmera aponta / o mais perto) | jogar (traz e joga para você) | soltar | entregar | acenar.
     * Devolve false quando não deu (nada para pegar, nenhum lugar para ir).
     */
    ordem(nome, arg) {
      if (!this.ativo) return false;
      switch (nome) {
        case "seguir": case "ficar": case "vir":
          this.modo = nome; this.destino = null;
          if (nome !== "vir" && !this.segurando) this.corpo = null;
          break;
        case "ir": {
          const p = arg || this.ondeOlha();
          if (!p) return false;
          this.modo = "ir"; this.destino = p.clone(); this.preso = 0;
          break;
        }
        case "passear":
          this.modo = "passear"; this.casa = this.grupo.position.clone(); this.destino = null; this.esperar = 0;
          break;
        case "pegar": case "jogar": {
          if (this.segurando) { this.modo = "trazer"; this.jogarDepois = nome === "jogar"; break; }
          const c = arg || this.objetoParaPegar();
          if (!c) { this.falar(this.frase("nada")); return false; }
          this.corpo = c; this.modo = "pegar"; this.jogarDepois = nome === "jogar"; this.preso = 0;
          break;
        }
        case "entregar": if (!this.segurando) return false; this.modo = "trazer"; this.jogarDepois = false; break;
        case "soltar": if (!this.segurando) return false; this.largar(true); this.falar(this.frase("soltar")); this.emitir(); return true;
        case "acenar": this.acenar = performance.now() / 1000; return true;
        default: return false;
      }
      if (this.anim && this.anim.info && this.anim.info.tipo === "acao" && nome !== "ficar") this.anim.parar(0.3);
      this.falar(this.frase({ jogar: "pegar", entregar: "vir" }[nome] || nome));
      this.emitir();
      return true;
    }
    /** O ponto do mapa no meio da tela (para onde a câmera olha), até 40 m; ou null. */
    ondeOlha() {
      const m = this.mundo, col = m.colisor, cam = m.palco.camera, T = window.THREE;
      cam.updateMatrixWorld();
      const o = cam.getWorldPosition(new T.Vector3()), d = cam.getWorldDirection(new T.Vector3());
      if (!col) { // chão simples (y = 0)
        if (d.y > -0.02) return null;
        const k = -o.y / d.y;
        return k > 0 && k < 40 ? o.addScaledVector(d, k) : null;
      }
      this._raio.set(o, d);
      const toque = col.geometry.boundsTree.raycastFirst(this._raio, T.DoubleSide);
      if (!toque || toque.distance > 40) return null;
      const p = toque.point.clone();
      // bateu numa parede: o chão logo antes dela
      const y = this.chao(p.x - d.x * this.raio * 2, p.y + this.altura, p.z - d.z * this.raio * 2, this.altura * 3);
      if (y !== null) { p.x -= d.x * this.raio * 2; p.z -= d.z * this.raio * 2; p.y = y; }
      return p;
    }
    /** O objeto de pegar que a câmera aponta (até 2 m da linha do olhar), ou o mais perto do companheiro (até 25 m). */
    objetoParaPegar() {
      const f = this.mundo.fisica;
      if (!f || !f.corpos.length) return null;
      const T = window.THREE, cam = this.mundo.palco.camera;
      const o = cam.getWorldPosition(new T.Vector3()), d = cam.getWorldDirection(new T.Vector3()), c0 = new T.Vector3();
      let melhor = null, nota = Infinity;
      for (const c of f.corpos) {
        if (!c.pegavel || c.dono || c === f.segurando) continue;
        f.centroDe(c, c0);
        const rel = c0.clone().sub(o), longe = rel.dot(d), lado = rel.clone().addScaledVector(d, -longe).length();
        const apontado = longe > 0 && lado < 2 ? lado : Infinity;
        const dist = c0.distanceTo(this.grupo.position);
        const n = apontado < Infinity ? apontado - 100 : dist; // o apontado ganha
        if ((apontado < Infinity || dist < 25) && n < nota) { nota = n; melhor = c; }
      }
      return melhor;
    }
    /** Solta o que estiver segurando (com jogar: só deixa cair onde está). vel: a velocidade de saída. */
    largar(cair = false, vel = null, paraMim = false) {
      const f = this.mundo.fisica, c = this.corpo;
      if (c && this.segurando && f) f.soltarDe(c, vel || (cair ? this.vel.clone().multiplyScalar(0.5) : null), paraMim);
      this.segurando = false;
      this.corpo = null;
      if (this.modo === "pegar" || this.modo === "trazer") this.modo = "seguir";
    }
    /** Onde fica o que ele segura: um pouco à frente da mão direita (para o js/fisica.js). */
    ondeSegura(alvo, c) {
      const av = this.av, frente = this._frente.set(Math.sin(this.rumo), 0, Math.cos(this.rumo));
      const mao = av && av.vrm.humanoid && av.vrm.humanoid.getRawBoneNode("rightHand"); // (o osso de verdade: o "normalizado" não fica na cena)
      if (mao) mao.getWorldPosition(alvo);
      else alvo.copy(this.grupo.position).y += this.altura * 0.55;
      return alvo.addScaledVector(frente, (c ? c.raio : 0.1) + 0.06);
    }
    get rumoDeSegurar() { return this.rumo; }

    // ── animações e expressões ──────────────────────────────────────
    /** Toca um movimento dos seus pacotes (id de C.movimentos). repetir: null = o que o movimento diz. */
    async tocar(id, repetir = null) {
      if (!this.ativo || !this.anim) return false;
      const reg = (await C.movimentos.lista()).find((x) => x.id === id);
      const clip = await C.movimentos.clip(id);
      this.anim.tocar(clip, { repetir: repetir === null ? !(reg && reg.repetir === false) : !!repetir, velocidade: 1, transicao: 0.4, info: { tipo: "acao", id, nome: reg ? reg.nome : clip.name } });
      this.imitado = null;
      this.emitir();
      return true;
    }
    pararAnimacao() { if (this.anim && this.anim.info && this.anim.info.tipo === "acao") this.anim.parar(0.35); this.imitado = null; this.emitir(); }
    get animacao() { const a = this.anim; return a && a.alvo > 0 && a.info && a.info.tipo === "acao" ? a.info : null; }
    /** Uma expressão por uns segundos (a mesma de novo volta ao normal). */
    expressar(nome) {
      if (nome === "acenar") { this.acenar = performance.now() / 1000; return; }
      this.emocao = this.emocao === nome ? "neutra" : nome;
      this.emocaoAte = performance.now() + 6000;
    }
    /** Para os outros (o mundo, a física e as plantas): o companheiro é uma pessoa em pé. */
    comoPessoa() { return this.ativo && this.grupo.visible ? [{ p: this.grupo.position, raio: this.raio, altura: this.altura, vel: this.vel, caido: false, bot: true }] : []; }

    // ── a cada quadro ───────────────────────────────────────────────
    atualizar(dt) {
      if (!this.av) return;
      const m = this.mundo, ativo = m.andando && this.cfg.ligado && !!m.palco.vrm;
      this.grupo.visible = ativo;
      if (!ativo) { if (this.segurando) this.largar(true); this.precisaAparecer = true; return; }
      if (this.precisaAparecer) this.aparecer();
      const f = m.fisica;
      if (this.corpo && (!f || !f.corpos.includes(this.corpo) || (this.segurando && this.corpo.dono !== this))) { this.segurando = false; this.corpo = null; if (this.modo === "pegar" || this.modo === "trazer") this.modo = "seguir"; }
      dt = Math.min(dt, 0.1);
      const plano = this.pensar(dt);
      this.mover(dt, plano);
      this.posar(dt);
      if (this.balao && performance.now() > this.balaoAte) { C.avatarDeFora.soltarPlaca(this.balao); this.balao = null; }
    }
    /** Decide para onde ir: {alvo: Vector3 | null, parar (m), correr}. */
    pensar(dt) {
      const m = this.mundo, eu = m.palco.raiz.position, p = this.grupo.position, d = this.cfg.distancia || 1.4;
      const distEu = Math.hypot(eu.x - p.x, eu.z - p.z), esc = this.altura / 1.5;
      const longe = distEu > 35 * esc || p.y < m.caixa.min.y - 20 || (Math.abs(eu.y - p.y) > 12 && /^(seguir|vir|trazer)$/.test(this.modo));
      if (longe && this.modo !== "ficar" && this.modo !== "passear") { this.aparecer(); return { alvo: null }; }
      const rumoParaMim = Math.atan2(eu.x - p.x, eu.z - p.z);
      this.rumoAlvo = null;
      switch (this.modo) {
        case "seguir": {
          // o lugar dele: atrás de você, um pouco à direita
          const r = m.rumo, fx = Math.sin(r), fz = Math.cos(r);
          const lx = eu.x - fx * d + fz * 0.55, lz = eu.z - fz * d - fx * 0.55;
          // começa a andar quando você se afasta; para quando chega no lugar (ou já está bem perto de você)
          const noLugar = Math.hypot(lx - p.x, lz - p.z) < 0.35 || distEu < d * 0.75;
          const quer = this.andandoAte ? !noLugar : distEu > d + 0.9;
          if (!quer) { this.andandoAte = false; if (distEu < 6) this.rumoAlvo = rumoParaMim; return { alvo: null }; }
          this.andandoAte = true;
          return { alvo: this._v.set(lx, eu.y, lz), parar: 0.25, correr: distEu > 4.5 * esc || (m.estado === "correndo" && distEu > 2.2 * esc) };
        }
        case "vir":
          if (distEu <= d) { this.modo = "ficar"; this.falar(this.frase("cheguei")); this.emitir(); this.rumoAlvo = rumoParaMim; return { alvo: null }; }
          return { alvo: this._v.copy(eu), parar: d * 0.9, correr: distEu > 5 * esc };
        case "ir":
          if (Math.hypot(this.destino.x - p.x, this.destino.z - p.z) < 0.35) { this.modo = "ficar"; this.falar(this.frase("cheguei")); this.emitir(); return { alvo: null }; }
          return { alvo: this.destino, parar: 0.3, correr: Math.hypot(this.destino.x - p.x, this.destino.z - p.z) > 6 * esc, desiste: true };
        case "passear": {
          if (!this.destino) {
            this.esperar -= dt;
            if (this.esperar > 0) return { alvo: null };
            this.destino = this.lugarParaPassear();
            if (!this.destino) { this.esperar = 1.5; return { alvo: null }; }
          }
          if (Math.hypot(this.destino.x - p.x, this.destino.z - p.z) < 0.4) { this.destino = null; this.esperar = 1.5 + Math.random() * 3; return { alvo: null }; }
          return { alvo: this.destino, parar: 0.3, correr: false, desiste: true };
        }
        case "pegar": {
          const f = m.fisica, c = this.corpo;
          if (!f || !c || c.dono || c === f.segurando) { this.modo = "seguir"; this.corpo = null; this.emitir(); return { alvo: null }; }
          const centro = f.centroDe(c, this._v2);
          const dh = Math.hypot(centro.x - p.x, centro.z - p.z);
          if (dh < this.raio + c.raio + 0.35 && centro.y > p.y - 0.5 && centro.y < p.y + this.altura * 1.1) {
            if (f.pegarPara(c, this)) { this.segurando = true; this.modo = "trazer"; this.falar(this.frase("peguei")); this.emitir(); }
            return { alvo: null };
          }
          return { alvo: this._v.set(centro.x, centro.y, centro.z), parar: this.raio + c.raio + 0.2, correr: dh > 5 * esc, desiste: true };
        }
        case "trazer": {
          if (!this.segurando) { this.modo = "seguir"; return { alvo: null }; }
          const perto = this.jogarDepois ? 3.2 * esc : d + 0.15;
          if (distEu <= perto) {
            this.rumo = rumoParaMim;
            const T = window.THREE, para = new T.Vector3(eu.x - p.x, 0, eu.z - p.z).normalize();
            if (this.jogarDepois) { // um arco até as suas mãos
              const f = m.fisica, de = f.centroDe(this.corpo, new T.Vector3()), mao = f.minhaMao(new T.Vector3()), tempo = Math.max(0.5, distEu / 5);
              this.largar(false, mao.sub(de).multiplyScalar(1 / tempo).setY((mao.y) + 0.5 * 9.81 * tempo), true);
              this.falar(this.frase("jogar"));
            } else { // cai na sua frente (a uns 60 cm de você)
              const alto = Math.max(0.2, p.y + this.altura * 0.55 - eu.y), vy = 1, tempo = (vy + Math.sqrt(vy * vy + 2 * 9.81 * alto)) / 9.81, anda = Math.max(0, distEu - 0.6) / tempo;
              this.largar(false, new T.Vector3(para.x * anda, vy, para.z * anda));
              this.falar(this.frase("entregar"));
            }
            this.vel.x = this.vel.z = 0;
            this.modo = "seguir";
            this.emitir();
            return { alvo: null };
          }
          return { alvo: this._v.copy(eu), parar: perto * 0.9, correr: distEu > 5 * esc };
        }
        default: // ficar
          if (distEu < 4) this.rumoAlvo = rumoParaMim;
          return { alvo: null };
      }
    }
    /** Um lugar com chão, até 5 m da casa, que dê para ir andando (sem parede no meio). */
    lugarParaPassear() {
      const T = window.THREE, casa = this.casa || this.grupo.position, p = this.grupo.position;
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2, r = 1.5 + Math.random() * 3.5, x = casa.x + Math.sin(a) * r, z = casa.z + Math.cos(a) * r;
        const y = this.chao(x, casa.y + this.altura, z, this.altura * 2.5);
        if (y === null || Math.abs(y - p.y) > this.altura * 0.6) continue;
        if (!this.livre(p, x, y, z)) continue;
        return new T.Vector3(x, y, z);
      }
      return null;
    }
    /** Anda (ou fica parado), com gravidade e colisão; desvia, pula e desiste quando trava. */
    mover(dt, plano) {
      const m = this.mundo, p = this.grupo.position, esc = this.altura / 1.5;
      let mx = 0, mz = 0, rapidez = 0;
      if (plano.alvo) {
        const dx = plano.alvo.x - p.x, dz = plano.alvo.z - p.z, dist = Math.hypot(dx, dz);
        if (dist > (plano.parar || 0.3)) {
          rapidez = (plano.correr ? 4.4 : 1.7) * esc * (m.cfg.velocidade || 1);
          rapidez *= limitar((dist - (plano.parar || 0.3)) / 0.6 + 0.35, 0.35, 1); // chegando: devagar
          let dir = Math.atan2(dx, dz);
          dir = this.desviar(dir);
          mx = Math.sin(dir); mz = Math.cos(dir);
          // preso: quer andar e não sai do lugar
          const vh = Math.hypot(this.vel.x, this.vel.z);
          if (vh < rapidez * 0.25 && this.noChao) this.preso += dt; else this.preso = Math.max(0, this.preso - dt * 2);
          if (this.preso > 0.7 && this.noChao && this.pulosPreso < 3) { this.pular(); this.pulosPreso++; this.preso = 0.35; }
          if (this.preso > 2.2) {
            this.preso = 0; this.pulosPreso = 0;
            if (plano.desiste) { // não dá para chegar: desiste
              if (this.modo === "passear") { this.destino = null; this.esperar = 1; }
              else { this.falar(this.frase("preso")); if (this.modo === "pegar") this.corpo = null; this.modo = this.modo === "pegar" ? "seguir" : "ficar"; this.emitir(); }
            } else if (Math.hypot(m.palco.raiz.position.x - p.x, m.palco.raiz.position.z - p.z) > 5 * esc) this.aparecer(); // seguindo: aparece do seu lado
          }
        } else this.preso = 0;
      } else { this.preso = 0; this.pulosPreso = 0; }
      // imitar: você pulou, ele pula junto
      if (this.cfg.imitar && m.estado === "pulando" && this.noChao && !this._pulouJunto) { this.pular(); this._pulouJunto = true; }
      if (m.estado !== "pulando") this._pulouJunto = false;
      const acel = 1 - Math.exp(-dt * (this.noChao ? 10 : 2.5));
      this.vel.x += (mx * rapidez - this.vel.x) * acel;
      this.vel.z += (mz * rapidez - this.vel.z) * acel;
      // vira para onde anda (ou, parado, para você)
      const vh = Math.hypot(this.vel.x, this.vel.z);
      let alvoRumo = vh > 0.3 * esc ? Math.atan2(this.vel.x, this.vel.z) : this.rumoAlvo;
      if (alvoRumo !== null && alvoRumo !== undefined && !(this.animacao && vh < 0.3 * esc && !this.rumoAlvo)) this.rumo += angulo(alvoRumo - this.rumo) * (1 - Math.exp(-dt * (vh > 0.3 ? 10 : 4)));
      // gravidade e colisão, em passos pequenos
      const passos = 4, h = dt / passos;
      for (let i = 0; i < passos; i++) {
        this.vel.y = this.noChao && this.vel.y <= 0 ? -22 * esc * h : this.vel.y - 22 * esc * h;
        p.addScaledVector(this.vel, h);
        this.colidir(h);
      }
      this.tempoNoAr = this.noChao ? 0 : this.tempoNoAr + dt;
      this.grupo.rotation.y = this.rumo;
      const novo = this.tempoNoAr > 0.14 ? "pulando" : vh < 0.25 * esc ? "parado" : plano.correr && rapidez > 2.5 * esc ? "correndo" : "andando";
      const k = 1 - Math.exp(-dt * 10);
      this.pesoAndar += ((novo === "andando" || novo === "correndo" ? 1 : 0) - this.pesoAndar) * k;
      this.pesoCorrer += ((novo === "correndo" ? 1 : 0) - this.pesoCorrer) * k;
      this.pesoPulo += ((novo === "pulando" ? 1 : 0) - this.pesoPulo) * k;
      this.fase += dt * (5.6 + 3.6 * this.pesoCorrer) * limitar(vh / Math.max(0.1, rapidez || 1.7 * esc), 0.4, 1.6);
      this.estado = novo;
    }
    pular() { const esc = this.altura / 1.5; this.vel.y = Math.sqrt(2 * 22 * esc * 0.95 * esc); this.noChao = false; this.tempoNoAr = 0.2; }
    /** A direção dir (radianos) tem parede logo à frente? Então tenta para os lados (em leque). */
    desviar(dir) {
      const col = this.mundo.colisor;
      if (!col) return dir;
      const T = window.THREE, p = this.grupo.position, alcance = this.raio + 0.7;
      const livre = (a) => {
        for (const alto of [0.4, 0.8]) {
          this._raio.origin.set(p.x, p.y + this.altura * alto, p.z);
          this._raio.direction.set(Math.sin(a), 0, Math.cos(a));
          const toque = col.geometry.boundsTree.raycastFirst(this._raio, T.DoubleSide);
          if (toque && toque.distance < alcance && Math.abs(toque.face ? toque.face.normal.y : 0) < 0.6) return false;
        }
        return true;
      };
      if (livre(dir)) return dir;
      // com um lado já escolhido, tenta todo ele antes do outro (senão fica indo e voltando na frente da parede)
      const agora = performance.now(), graus = [35, 70, 105, 140];
      const ordem = agora < this.desvioAte && this.desvio
        ? [...graus.map((g) => [this.desvio, g]), ...graus.map((g) => [-this.desvio, g])]
        : graus.flatMap((g) => [[1, g], [-1, g]]);
      for (const [s, g] of ordem) {
        const a = dir + s * g * Math.PI / 180;
        if (livre(a)) { this.desvio = s; this.desvioAte = agora + 1500; return a; }
      }
      return dir;
    }
    /** A cápsula em pé: empurra para fora do mapa e de você (como a sua, em js/mundo.js). */
    colidir(h) {
      const m = this.mundo, p = this.grupo.position, r = this.raio, alto = Math.max(this.altura, r * 2.2), col = m.colisor;
      if (!col) {
        if (p.y <= 0 && this.vel.y <= 0) { p.y = 0; this.vel.y = 0; this.noChao = true; } else this.noChao = false;
      } else {
        const seg = this._seg, caixa = this._caixa, pTri = this._v2, pCap = this._v3;
        seg.start.set(p.x, p.y + r, p.z);
        seg.end.set(p.x, p.y + alto - r, p.z);
        caixa.makeEmpty(); caixa.expandByPoint(seg.start); caixa.expandByPoint(seg.end);
        caixa.min.addScalar(-r); caixa.max.addScalar(r);
        col.geometry.boundsTree.shapecast({
          intersectsBounds: (b) => b.intersectsBox(caixa),
          intersectsTriangle: (tri) => {
            const d = tri.closestPointToSegment(seg, pTri, pCap);
            if (d < r) { const fundo = r - d, dir = pCap.sub(pTri).normalize(); seg.start.addScaledVector(dir, fundo); seg.end.addScaledVector(dir, fundo); }
          },
        });
        const novo = pTri.copy(seg.start); novo.y -= r;
        const desl = pCap.subVectors(novo, p);
        this.noChao = desl.y > Math.abs(h * this.vel.y * 0.25);
        const tam = Math.max(0, desl.length() - 1e-5);
        desl.normalize().multiplyScalar(tam);
        p.add(desl);
        if (!this.noChao) { desl.normalize(); this.vel.addScaledVector(desl, -desl.dot(this.vel)); } else this.vel.y = 0;
      }
      // você (e as pessoas da sala): ninguém atravessa ninguém
      const pessoas = [{ p: m.palco.raiz.position, raio: m.raio, altura: m.altura }];
      if (m.outros) for (const o of m.outros()) if (!o.bot && !o.caido) pessoas.push(o);
      for (const o of pessoas) {
        if (Math.abs(p.y - o.p.y) > Math.max(this.altura, o.altura || 1.6) * 0.9) continue;
        const dx = p.x - o.p.x, dz = p.z - o.p.z, dist = Math.hypot(dx, dz), raio = r + o.raio;
        if (dist >= raio) continue;
        const nx = dist > 1e-4 ? dx / dist : -Math.sin(this.rumo), nz = dist > 1e-4 ? dz / dist : -Math.cos(this.rumo);
        p.x += nx * (raio - dist); p.z += nz * (raio - dist);
        const contra = this.vel.x * nx + this.vel.z * nz;
        if (contra < 0) { this.vel.x -= contra * nx; this.vel.z -= contra * nz; }
      }
    }
    /** Os movimentos de andar dos seus pacotes (Movimento › Pacotes), como os seus; uma animação tocando fica. */
    trocarClip() {
      const an = this.anim, clips = this.mundo.clips || {};
      if (!an || (an.info && an.info.tipo === "acao" && an.alvo > 0)) { this.clipTocando = null; return; }
      const clip = clips[this.estado] || null;
      if (clip !== this.clipTocando) {
        this.clipTocando = clip;
        if (clip) an.tocar(clip, { repetir: this.estado !== "pulando", transicao: 0.22, noLugar: true, info: { tipo: "andar", estado: this.estado } });
        else if (an.info && an.info.tipo === "andar") an.parar(0.22);
      }
    }
    /** Imitar: as mesmas ações (o menu de ações) e a mesma expressão que você. */
    imitar() {
      const meu = this.palco.anim, an = this.anim;
      if (!an) return;
      const tocando = meu && meu.alvo > 0 && meu.info && meu.info.tipo === "acao" && meu.acao ? meu.info : null;
      if (tocando && this.imitado !== tocando.id) {
        an.tocar(meu.acao.getClip(), { repetir: !(meu.opcoes && meu.opcoes.repetir === false), transicao: 0.3, info: { tipo: "acao", id: tocando.id, nome: tocando.nome } });
        an.acao.time = meu.tempo;
        this.imitado = tocando.id;
      } else if (!tocando && this.imitado) { an.parar(0.3); this.imitado = null; }
      const emo = this.palco.emocao || "neutra";
      if (emo !== this._emoImitada) { this._emoImitada = emo; this.emocao = emo; this.emocaoAte = performance.now() + 6000; }
    }
    /** A pose do quadro: descanso → animação → andar → olhar para você → segurar → aceno → ajuste → ossos, pés e rosto. */
    posar(dt) {
      const T = window.THREE, av = this.av, pose = this.pose, an = this.anim, D = C.avatarDeFora, agora = performance.now();
      const descanso = av.descanso || this.descanso;
      for (const n of C.OSSOS_VRM) { if (descanso[n]) pose[n].copy(descanso[n]); else pose[n].identity(); }
      this.quadril.set(0, 0, 0);
      let pesoMov = 0;
      if (an) {
        if (this.cfg.imitar) this.imitar();
        // andar tira a animação (como a sua); imitando, ela fica até você parar
        if (an.info && an.info.tipo === "acao" && an.alvo > 0 && this.estado !== "parado" && !this.imitado) { an.parar(0.25); this.emitir(); }
        this.trocarClip();
        an.atualizar(dt);
        pesoMov = an.peso;
        if (pesoMov > 0.001) {
          for (const n of C.OSSOS_VRM) if (an.nos[n]) pose[n].slerp(an.nos[n].quaternion, pesoMov);
          const hp = an.nos.hips.position, hy = Math.max(0.05, av.hips.y);
          this.quadril.set(an.noLugar ? 0 : hp.x, hp.y, an.noLugar ? 0 : hp.z).multiplyScalar(hy * pesoMov);
        }
      }
      if (C.poseDeAndar) C.poseDeAndar(pose, this.quadril, { fase: this.fase, andar: this.pesoAndar, correr: this.pesoCorrer, pulo: this.pesoPulo, subindo: this.vel.y > 0, altura: this.altura }, 1 - Math.min(1, pesoMov));
      // parado perto de você: a cabeça vira para você
      const eu = this.mundo.palco.raiz.position, p = this.grupo.position;
      if (this.estado === "parado" && pesoMov < 0.5) {
        const olhar = limitar(angulo(Math.atan2(eu.x - p.x, eu.z - p.z) - this.rumo), -1, 1) * (Math.hypot(eu.x - p.x, eu.z - p.z) < 6 ? 1 : 0);
        this.olhar = (this.olhar || 0) + (olhar - (this.olhar || 0)) * (1 - Math.exp(-dt * 5));
      } else this.olhar = (this.olhar || 0) * Math.exp(-dt * 5);
      if (Math.abs(this.olhar || 0) > 0.002) {
        pose.neck.multiply(this._q.setFromEuler(this._e.set(0, this.olhar * 0.35, 0)));
        pose.head.multiply(this._q.setFromEuler(this._e.set(0, this.olhar * 0.5, 0)));
      }
      if (this.segurando && C.poseDeSegurar) C.poseDeSegurar(pose, "rightHand", 0.8);
      // aceno (o mesmo das pessoas da sala)
      const aceno = this.acenar ? (agora / 1000 - this.acenar) / 1.8 : 2, env = aceno < 1 ? Math.sin(Math.PI * aceno) : 0;
      if (env > 0) {
        const q2 = new T.Quaternion();
        pose.rightUpperArm.slerp(this._q.setFromEuler(this._e.set(0, 0, -0.5)), env);
        this._q.setFromEuler(this._e.set(0, 0, -1.07 + Math.sin(aceno * Math.PI * 6) * 0.35)).multiply(q2.setFromEuler(this._e.set(-0.8, 0, 0)));
        pose.rightLowerArm.slerp(this._q, env);
      }
      for (const [n, q] of av.ajusteQ) if (pose[n]) pose[n].premultiply(q);
      D.gravarPose(av, pose, this.quadril);
      const m = this.mundo;
      if (C.ikDosPes && m.colisor) {
        this._frente.set(Math.sin(this.rumo), 0, Math.cos(this.rumo));
        this.grupo.updateMatrixWorld(true);
        C.ikDosPes(av.vrm, { colisor: m.colisor, base: p, frente: this._frente, dt, estado: this.estadoIk, ativo: m.cfg.ik !== false && this.estado !== "pulando" && pesoMov < 0.5 });
      }
      // o rosto: a expressão (volta ao normal sozinha) e o piscar
      if (this.emocao !== "neutra" && agora > this.emocaoAte && !this.cfg.imitar) this.emocao = "neutra";
      const em = av.vrm.expressionManager;
      if (em) {
        const alvo = { ...(D.ROSTO[this.emocao] || {}) };
        if (agora > this.piscar) { alvo.blink = 1; if (agora > this.piscar + 130) this.piscar = agora + 2000 + Math.random() * 4000; }
        for (const n of D.PRESETS_ROSTO) if (av.expressoes.has(n)) em.setValue(n, alvo[n] || 0);
      }
      av.vrm.update(dt);
    }
  }
  C.Companheiro = Companheiro;
  C.Companheiro.YBOT = YBOT;
})();
