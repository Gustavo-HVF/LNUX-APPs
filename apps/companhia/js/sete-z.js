/*
 * WEBC — ler arquivos .7z (7-Zip) no navegador, sem nada de fora: os mapas, as personagens e as roupas podem vir em
 * .7z como vêm em ZIP. Entende o que o 7-Zip usa: LZMA2 (o padrão) e LZMA, sem compressão (Copy), Deflate (pelo
 * próprio navegador), os filtros BCJ (x86) e Delta, o cabeçalho comprimido e os arquivos "sólidos" (vários arquivos
 * num bloco só). Não entende: senha (AES), PPMd, BZip2 e BCJ2 — esses blocos ficam de fora, com o aviso.
 *
 * C.ler7z(blob) → Map(caminho → Blob) (com .avisos: [texto]); C.eh7z(blob) → true se começa com a assinatura do 7z.
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const ASSINATURA = [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c];

  // ── LZMA ───────────────────────────────────────────────────────────────

  /** O decodificador de faixa (range coder) do LZMA. */
  class Faixa {
    constructor(dados, pos) {
      this.d = dados; this.p = pos + 1; // (o primeiro byte é sempre 0)
      this.range = 0xffffffff; this.code = 0;
      for (let i = 0; i < 4; i++) this.code = ((this.code << 8) | this.d[this.p++]) >>> 0;
    }
    bit(probs, i) {
      const p = probs[i], bound = (this.range >>> 11) * p;
      let r;
      if (this.code < bound) { this.range = bound; probs[i] = p + ((2048 - p) >>> 5); r = 0; }
      else { this.range -= bound; this.code -= bound; probs[i] = p - (p >>> 5); r = 1; }
      if (this.range < 0x1000000) { this.range = (this.range * 256) >>> 0; this.code = ((this.code * 256) + this.d[this.p++]) >>> 0; }
      return r;
    }
    diretos(n) {
      let r = 0;
      while (n-- > 0) {
        this.range >>>= 1;
        let b = 0;
        if (this.code >= this.range) { this.code -= this.range; b = 1; }
        r = r * 2 + b;
        if (this.range < 0x1000000) { this.range = (this.range * 256) >>> 0; this.code = ((this.code * 256) + this.d[this.p++]) >>> 0; }
      }
      return r;
    }
    arvore(probs, base, bits) { let m = 1; for (let i = 0; i < bits; i++) m = (m << 1) | this.bit(probs, base + m); return m - (1 << bits); }
    arvoreInversa(probs, base, bits) { let m = 1, s = 0; for (let i = 0; i < bits; i++) { const b = this.bit(probs, base + m); m = (m << 1) | b; s |= b << i; } return s; }
  }

  /** O LZMA, escrevendo direto na saída (a saída inteira é o dicionário). Serve ao LZMA e ao LZMA2. */
  class Lzma {
    constructor(saida) { this.out = saida; this.pos = 0; this.inicioDic = 0; }
    propriedades(lc, lp, pb) {
      if (lc > 8 || lp > 4 || pb > 4) throw new Error("LZMA: propriedades inválidas.");
      this.lc = lc; this.lp = lp; this.pb = pb;
      this.lit = new Uint16Array(0x300 << (lc + lp));
      this.zerar();
    }
    zerar() {
      const P = (n) => new Uint16Array(n).fill(1024);
      this.lit.fill(1024);
      this.isMatch = P(192); this.isRep = P(12); this.isRepG0 = P(12); this.isRepG1 = P(12); this.isRepG2 = P(12); this.isRep0Long = P(192);
      this.posSlot = P(256); this.posDec = P(115); this.align = P(16);
      this.len = P(514); this.repLen = P(514); // escolha, escolha2, baixo[16×8], meio[16×8], alto[256]
      this.estado = 0; this.rep0 = this.rep1 = this.rep2 = this.rep3 = 0;
    }
    comprimento(probs, ps, rc) {
      if (rc.bit(probs, 0) === 0) return rc.arvore(probs, 2 + ps * 8, 3);
      if (rc.bit(probs, 1) === 0) return 8 + rc.arvore(probs, 130 + ps * 8, 3);
      return 16 + rc.arvore(probs, 258, 8);
    }
    /** Decodifica até a saída chegar em "fim" (ou até a marca de fim). */
    decodificar(rc, fim) {
      const out = this.out, lc = this.lc, lpMask = (1 << this.lp) - 1, pbMask = (1 << this.pb) - 1;
      let pos = this.pos, estado = this.estado, rep0 = this.rep0, rep1 = this.rep1, rep2 = this.rep2, rep3 = this.rep3;
      while (pos < fim) {
        const ps = pos & pbMask;
        if (rc.bit(this.isMatch, (estado << 4) + ps) === 0) {
          const ant = pos > this.inicioDic ? out[pos - 1] : 0;
          const base = 0x300 * (((pos & lpMask) << lc) + (ant >> (8 - lc)));
          let s = 1;
          if (estado >= 7) {
            let mb = out[pos - rep0 - 1];
            do {
              const bitM = (mb >> 7) & 1; mb <<= 1;
              const b = rc.bit(this.lit, base + ((1 + bitM) << 8) + s);
              s = (s << 1) | b;
              if (bitM !== b) break;
            } while (s < 0x100);
          }
          while (s < 0x100) s = (s << 1) | rc.bit(this.lit, base + s);
          out[pos++] = s & 0xff;
          estado = estado < 4 ? 0 : estado < 10 ? estado - 3 : estado - 6;
          continue;
        }
        let len;
        if (rc.bit(this.isRep, estado)) {
          if (pos === this.inicioDic) throw new Error("LZMA: dados corrompidos.");
          if (rc.bit(this.isRepG0, estado) === 0) {
            if (rc.bit(this.isRep0Long, (estado << 4) + ps) === 0) {
              estado = estado < 7 ? 9 : 11;
              out[pos] = out[pos - rep0 - 1]; pos++;
              continue;
            }
          } else {
            let d;
            if (rc.bit(this.isRepG1, estado) === 0) d = rep1;
            else { if (rc.bit(this.isRepG2, estado) === 0) d = rep2; else { d = rep3; rep3 = rep2; } rep2 = rep1; }
            rep1 = rep0; rep0 = d;
          }
          len = this.comprimento(this.repLen, ps, rc);
          estado = estado < 7 ? 8 : 11;
        } else {
          rep3 = rep2; rep2 = rep1; rep1 = rep0;
          len = this.comprimento(this.len, ps, rc);
          estado = estado < 7 ? 7 : 10;
          // a distância
          const slot = rc.arvore(this.posSlot, (len < 4 ? len : 3) << 6, 6);
          if (slot < 4) rep0 = slot;
          else {
            const n = (slot >> 1) - 1;
            let d = (2 | (slot & 1)) * Math.pow(2, n);
            if (slot < 14) d += rc.arvoreInversa(this.posDec, d - slot, n);
            else d += rc.diretos(n - 4) * 16 + rc.arvoreInversa(this.align, 0, 4);
            if (d === 0xffffffff) break; // a marca de fim
            rep0 = d;
          }
          if (rep0 >= pos - this.inicioDic) throw new Error("LZMA: distância fora do dicionário (dados corrompidos).");
        }
        len += 2;
        const ate = Math.min(fim, pos + len);
        let de = pos - rep0 - 1;
        while (pos < ate) out[pos++] = out[de++];
      }
      Object.assign(this, { pos, estado, rep0, rep1, rep2, rep3 });
    }
  }
  function propsLzma(byte) { const lc = byte % 9; byte = (byte / 9) | 0; return [lc, byte % 5, (byte / 5) | 0]; }

  function lzma(entrada, props, tamanho) {
    const out = new Uint8Array(tamanho), d = new Lzma(out);
    d.propriedades(...propsLzma(props[0]));
    if (tamanho) d.decodificar(new Faixa(entrada, 0), tamanho);
    return out;
  }
  function lzma2(entrada, tamanho) {
    const out = new Uint8Array(tamanho), d = new Lzma(out);
    let p = 0, temProps = false;
    while (p < entrada.length) {
      const c = entrada[p++];
      if (c === 0) break;
      if (c === 1 || c === 2) { // sem compressão (1: zera o dicionário)
        const n = ((entrada[p] << 8) | entrada[p + 1]) + 1; p += 2;
        if (c === 1) d.inicioDic = d.pos;
        out.set(entrada.subarray(p, p + n), d.pos); d.pos += n; p += n;
        continue;
      }
      if (c < 0x80) throw new Error("LZMA2: dados corrompidos.");
      const desc = ((c & 0x1f) << 16) + (entrada[p] << 8) + entrada[p + 1] + 1;
      const comp = (entrada[p + 2] << 8) + entrada[p + 3] + 1; p += 4;
      const modo = (c >> 5) & 3;
      if (modo === 3) d.inicioDic = d.pos;
      if (modo >= 2) { d.propriedades(...propsLzma(entrada[p++])); temProps = true; }
      else if (!temProps) throw new Error("LZMA2: faltam as propriedades.");
      else if (modo === 1) d.zerar();
      d.decodificar(new Faixa(entrada.subarray(p, p + comp), 0), d.pos + desc);
      p += comp;
    }
    return d.pos === tamanho ? out : out.subarray(0, d.pos);
  }

  // ── os filtros ─────────────────────────────────────────────────────────

  function bcjX86(dados) {
    // o filtro x86 do 7-Zip (as chamadas E8/E9 voltam do endereço absoluto para o relativo)
    const d = dados, n = d.length;
    let estado = 0, prev = -5;
    const teste = (b) => b === 0 || b === 0xff;
    const mascara = [true, true, true, false, true, false, false, false];
    const bitNum = [0, 1, 2, 2, 3, 3, 3, 3];
    for (let i = 0; i + 4 < n; i++) {
      if ((d[i] & 0xfe) !== 0xe8) continue;
      const dist = i - prev;
      if (dist > 3) estado = 0;
      else { estado = (estado << (dist - 1)) & 7; if (estado && (!mascara[estado] || teste(d[i + 4 - bitNum[estado]]))) { prev = i; estado = (estado << 1) | 1; continue; } }
      prev = i;
      if (teste(d[i + 4])) {
        let src = (d[i + 1] | (d[i + 2] << 8) | (d[i + 3] << 16) | (d[i + 4] << 24)) >>> 0;
        let dest;
        for (;;) {
          dest = (src - (i + 5)) >>> 0;
          if (estado === 0) break;
          const idx = bitNum[estado] * 8, b = (dest >>> (24 - idx)) & 0xff;
          if (!teste(b)) break;
          src = (dest ^ ((1 << (32 - idx)) - 1)) >>> 0;
        }
        dest = (dest & 0x01ffffff) | (((dest >>> 24) & 1) ? 0xfe000000 : 0); dest >>>= 0;
        d[i + 1] = dest & 0xff; d[i + 2] = (dest >>> 8) & 0xff; d[i + 3] = (dest >>> 16) & 0xff; d[i + 4] = (dest >>> 24) & 0xff;
        i += 4; estado = 0;
      } else estado = (estado << 1) | 1;
    }
    return d;
  }
  function delta(dados, props) {
    const dist = (props && props.length ? props[0] : 0) + 1;
    for (let i = dist; i < dados.length; i++) dados[i] = (dados[i] + dados[i - dist]) & 0xff;
    return dados;
  }
  async function deflate(dados) {
    if (typeof DecompressionStream === "undefined") throw new Error("Este navegador não descompacta Deflate.");
    return new Uint8Array(await new Response(new Blob([dados]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  }

  const METODOS = { "00": "copy", "030101": "lzma", "21": "lzma2", "03030103": "bcj", "04": "bcj", "03": "delta", "040108": "deflate",
    "06f10701": "aes", "030401": "ppmd", "040202": "bzip2", "0303011b": "bcj2" };
  const NOMES = { aes: "senha (AES)", ppmd: "PPMd", bzip2: "BZip2", bcj2: "BCJ2" };

  // ── o cabeçalho do 7z ──────────────────────────────────────────────────

  class Leitor {
    constructor(d) { this.d = d; this.p = 0; }
    byte() { if (this.p >= this.d.length) throw new Error("7z: o cabeçalho acabou antes da hora."); return this.d[this.p++]; }
    numero() {
      const primeiro = this.byte();
      let mascara = 0x80, valor = 0;
      for (let i = 0; i < 8; i++) {
        if ((primeiro & mascara) === 0) return valor + (primeiro & (mascara - 1)) * Math.pow(2, 8 * i);
        valor += this.byte() * Math.pow(2, 8 * i);
        mascara >>= 1;
      }
      return valor;
    }
    u32() { const v = this.d[this.p] | (this.d[this.p + 1] << 8) | (this.d[this.p + 2] << 16) | (this.d[this.p + 3] << 24); this.p += 4; return v >>> 0; }
    bits(n) { const r = []; let b = 0, m = 0; for (let i = 0; i < n; i++) { if (m === 0) { b = this.byte(); m = 0x80; } r.push(!!(b & m)); m >>= 1; } return r; }
    bitsTodos(n) { const todos = this.byte(); return todos ? new Array(n).fill(true) : this.bits(n); }
    pular(n) { this.p += n; }
  }

  function lerPackInfo(r) {
    const info = { posicao: r.numero(), tamanhos: [] };
    const n = r.numero();
    for (;;) {
      const id = r.numero();
      if (id === 0) break;
      if (id === 0x09) for (let i = 0; i < n; i++) info.tamanhos.push(r.numero());
      else if (id === 0x0a) { const def = r.bitsTodos(n); for (let i = 0; i < n; i++) if (def[i]) r.u32(); }
      else throw new Error("7z: cabeçalho desconhecido (PackInfo).");
    }
    return info;
  }
  function lerFolder(r) {
    const n = r.numero(), coders = [];
    let entradas = 0, saidas = 0;
    for (let i = 0; i < n; i++) {
      const f = r.byte();
      if (f & 0x80) throw new Error("7z: métodos alternativos não são aceitos.");
      const id = [...r.d.subarray(r.p, r.p + (f & 0x0f))].map((b) => b.toString(16).padStart(2, "0")).join(""); r.pular(f & 0x0f);
      const ne = f & 0x10 ? r.numero() : 1, ns = f & 0x10 ? r.numero() : 1;
      let props = null;
      if (f & 0x20) { const t = r.numero(); props = r.d.slice(r.p, r.p + t); r.pular(t); }
      coders.push({ id, metodo: METODOS[id] || id, entradas: ne, saidas: ns, props, primeiraEntrada: entradas, primeiraSaida: saidas });
      entradas += ne; saidas += ns;
    }
    const pares = [];
    for (let i = 0; i < saidas - 1; i++) pares.push({ entrada: r.numero(), saida: r.numero() });
    const nPack = entradas - pares.length, empacotados = [];
    if (nPack === 1) { for (let i = 0; i < entradas; i++) if (!pares.some((x) => x.entrada === i)) { empacotados.push(i); break; } }
    else for (let i = 0; i < nPack; i++) empacotados.push(r.numero());
    return { coders, pares, empacotados, totalSaidas: saidas, tamanhos: [] };
  }
  function lerUnpackInfo(r) {
    if (r.numero() !== 0x0b) throw new Error("7z: cabeçalho desconhecido (Folder).");
    const n = r.numero();
    if (r.byte() !== 0) throw new Error("7z: cabeçalho externo não é aceito.");
    const folders = [];
    for (let i = 0; i < n; i++) folders.push(lerFolder(r));
    if (r.numero() !== 0x0c) throw new Error("7z: cabeçalho desconhecido (tamanhos).");
    for (const f of folders) for (let i = 0; i < f.totalSaidas; i++) f.tamanhos.push(r.numero());
    for (;;) {
      const id = r.numero();
      if (id === 0) break;
      if (id === 0x0a) { const def = r.bitsTodos(n); for (let i = 0; i < n; i++) { folders[i].temCrc = def[i]; if (def[i]) r.u32(); } }
      else throw new Error("7z: cabeçalho desconhecido (UnpackInfo).");
    }
    return folders;
  }
  /** O tamanho final de um folder: o da saída que não alimenta nenhum outro coder. */
  const tamanhoDoFolder = (f) => { for (let i = f.totalSaidas - 1; i >= 0; i--) if (!f.pares.some((x) => x.saida === i)) return f.tamanhos[i]; return 0; };
  function lerSubStreams(r, folders) {
    const quantos = folders.map(() => 1), tamanhos = [];
    let id = r.numero();
    if (id === 0x0d) { for (let i = 0; i < folders.length; i++) quantos[i] = r.numero(); id = r.numero(); }
    const temTamanhos = id === 0x09;
    folders.forEach((f, i) => {
      if (!quantos[i]) return;
      let soma = 0;
      if (temTamanhos) for (let k = 1; k < quantos[i]; k++) { const t = r.numero(); tamanhos.push(t); soma += t; }
      tamanhos.push(tamanhoDoFolder(f) - soma);
    });
    if (temTamanhos) id = r.numero();
    while (id !== 0) {
      if (id === 0x0a) {
        // os CRCs dos que ainda não têm (um folder de um arquivo só, com o CRC no UnpackInfo, já tem)
        const semCrc = folders.reduce((soma, f, i) => soma + (quantos[i] === 1 && f.temCrc ? 0 : quantos[i]), 0);
        const def = r.bitsTodos(semCrc);
        for (let i = 0; i < semCrc; i++) if (def[i]) r.u32();
      } else throw new Error("7z: cabeçalho desconhecido (SubStreams).");
      id = r.numero();
    }
    return { quantos, tamanhos };
  }
  function lerStreamsInfo(r) {
    const s = { pack: null, folders: [], sub: null };
    for (;;) {
      const id = r.numero();
      if (id === 0) break;
      if (id === 0x06) s.pack = lerPackInfo(r);
      else if (id === 0x07) s.folders = lerUnpackInfo(r);
      else if (id === 0x08) s.sub = lerSubStreams(r, s.folders);
      else throw new Error("7z: cabeçalho desconhecido (StreamsInfo).");
    }
    if (!s.sub) s.sub = { quantos: s.folders.map(() => 1), tamanhos: s.folders.map(tamanhoDoFolder) };
    return s;
  }
  function lerArquivos(r) {
    const n = r.numero(), arquivos = Array.from({ length: n }, () => ({ nome: "", vazio: false, pasta: false }));
    let vazios = null;
    for (;;) {
      const tipo = r.numero();
      if (tipo === 0) break;
      const tam = r.numero(), fim = r.p + tam;
      if (tipo === 0x0e) { vazios = r.bits(n); vazios.forEach((v, i) => { arquivos[i].vazio = v; arquivos[i].pasta = v; }); }
      else if (tipo === 0x0f && vazios) { const nv = vazios.filter(Boolean).length, arqVazio = r.bits(nv); let k = 0; arquivos.forEach((a) => { if (a.vazio) { if (arqVazio[k++]) a.pasta = false; } }); }
      else if (tipo === 0x11) {
        if (r.byte() !== 0) throw new Error("7z: nomes externos não são aceitos.");
        const dec = new TextDecoder("utf-16le");
        for (const a of arquivos) { const ini = r.p; while (r.d[r.p] | r.d[r.p + 1]) r.p += 2; a.nome = dec.decode(r.d.subarray(ini, r.p)).replace(/\\/g, "/"); r.p += 2; }
      } else if (tipo === 0x15) {
        const def = r.bitsTodos(n);
        if (r.byte() !== 0) throw new Error("7z: atributos externos não são aceitos.");
        arquivos.forEach((a, i) => { if (def[i]) { const at = r.u32(); if (at & 0x10) a.pasta = true; } });
      }
      r.p = fim;
    }
    return arquivos;
  }

  // ── abrir ──────────────────────────────────────────────────────────────

  C.eh7z = async function (blob) {
    if (!blob || blob.size < 32) return false;
    const c = new Uint8Array(await blob.slice(0, 6).arrayBuffer());
    return ASSINATURA.every((b, i) => c[i] === b);
  };

  /** Descompacta um folder (a cadeia de coders) → Uint8Array. dados: o arquivo inteiro; inicio: onde os pacotes dele começam. */
  async function abrirFolder(dados, f, inicioPacotes, tamanhosPacotes) {
    // cada pacote do folder, na ordem
    const pacotes = [];
    let p = inicioPacotes;
    for (let i = 0; i < f.empacotados.length; i++) { pacotes.push(dados.subarray(p, p + tamanhosPacotes[i])); p += tamanhosPacotes[i]; }
    const saida = async (indice) => {
      const c = f.coders.find((x) => indice >= x.primeiraSaida && indice < x.primeiraSaida + x.saidas);
      if (c.entradas !== 1 || c.saidas !== 1) throw Object.assign(new Error("7z: o método " + (NOMES[c.metodo] || c.metodo) + " não é aceito."), { metodo: c.metodo });
      const ie = c.primeiraEntrada, par = f.pares.find((x) => x.entrada === ie);
      const entrada = par ? await saida(par.saida) : pacotes[f.empacotados.indexOf(ie)];
      const tam = f.tamanhos[indice];
      switch (c.metodo) {
        case "copy": return entrada.slice(0, tam);
        case "lzma": return lzma(entrada, c.props, tam);
        case "lzma2": return lzma2(entrada, tam);
        case "bcj": return bcjX86(entrada.slice(0, tam));
        case "delta": return delta(entrada.slice(0, tam), c.props);
        case "deflate": return (await deflate(entrada)).subarray(0, tam);
        default: throw Object.assign(new Error("7z: o método " + (NOMES[c.metodo] || c.metodo) + " não é aceito" + (c.metodo === "aes" ? " (o arquivo tem senha)." : ".")), { metodo: c.metodo });
      }
    };
    for (let i = f.totalSaidas - 1; i >= 0; i--) if (!f.pares.some((x) => x.saida === i)) return saida(i);
    throw new Error("7z: folder sem saída.");
  }

  C.ler7z = async function (blob) {
    const dados = new Uint8Array(await blob.arrayBuffer());
    if (!ASSINATURA.every((b, i) => dados[i] === b)) throw new Error(C.t ? C.t("Esse arquivo não é um .7z.") : "Esse arquivo não é um .7z.");
    const dv = new DataView(dados.buffer, dados.byteOffset);
    const prox = dv.getUint32(12, true) + dv.getUint32(16, true) * 4294967296, tamCab = dv.getUint32(20, true) + dv.getUint32(24, true) * 4294967296;
    let cab = dados.subarray(32 + prox, 32 + prox + tamCab);
    const saida = new Map();
    saida.avisos = [];
    if (!cab.length) return saida; // (um .7z vazio)
    let r = new Leitor(cab);
    let id = r.numero();
    // o cabeçalho comprimido (o padrão do 7-Zip): descompacta e lê de novo
    while (id === 0x17) {
      const s = lerStreamsInfo(r);
      let ini = 32 + s.pack.posicao, k = 0;
      const partes = [];
      for (const f of s.folders) { const tams = s.pack.tamanhos.slice(k, k + f.empacotados.length); partes.push(await abrirFolder(dados, f, ini, tams)); ini += tams.reduce((a, b) => a + b, 0); k += f.empacotados.length; }
      cab = partes[0];
      r = new Leitor(cab);
      id = r.numero();
    }
    if (id !== 0x01) throw new Error("7z: cabeçalho desconhecido.");
    let streams = null, arquivos = [];
    for (;;) {
      const t = r.numero();
      if (t === 0) break;
      if (t === 0x02) { for (;;) { const p = r.numero(); if (p === 0) break; r.pular(r.numero()); } }
      else if (t === 0x03) lerStreamsInfo(r);
      else if (t === 0x04) streams = lerStreamsInfo(r);
      else if (t === 0x05) arquivos = lerArquivos(r);
      else throw new Error("7z: cabeçalho desconhecido (Header).");
    }
    if (!streams) { for (const a of arquivos) if (!a.pasta && a.nome) saida.set(a.nome, new Blob([])); return saida; }
    // cada folder descompactado dá os arquivos dele, na ordem (os vazios não têm dados)
    let ini = 32 + streams.pack.posicao, k = 0, tamIdx = 0, arq = 0;
    const comDados = arquivos.filter((a) => !a.vazio);
    for (let fi = 0; fi < streams.folders.length; fi++) {
      const f = streams.folders[fi], tams = streams.pack.tamanhos.slice(k, k + f.empacotados.length);
      const n = streams.sub.quantos[fi];
      let bloco = null;
      try { bloco = await abrirFolder(dados, f, ini, tams); }
      catch (e) {
        const nomes = comDados.slice(arq, arq + n).map((a) => a.nome.split("/").pop());
        saida.avisos.push(`${e.message} Ficaram de fora: ${nomes.slice(0, 4).join(", ")}${nomes.length > 4 ? "..." : ""}.`);
      }
      let pos = 0;
      for (let i = 0; i < n; i++) {
        const t = streams.sub.tamanhos[tamIdx++], a = comDados[arq++];
        if (bloco && a && !a.pasta) saida.set(a.nome, new Blob([bloco.subarray(pos, pos + t)]));
        pos += t;
      }
      ini += tams.reduce((x, y) => x + y, 0); k += f.empacotados.length;
    }
    for (const a of arquivos) if (a.vazio && !a.pasta && a.nome) saida.set(a.nome, new Blob([]));
    if (!saida.size && saida.avisos.length) throw new Error(saida.avisos[0]);
    return saida;
  };
})();
