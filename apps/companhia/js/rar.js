/*
 * WEBC — ler arquivos .rar no navegador (RAR5 e RAR4), quando eles guardam os arquivos sem compressão (o modo
 * "Armazenar"/Store). É o caso comum dos pacotes do Unity, dos shaders e dos avatares vendidos em .rar: o .unitypackage
 * já vem compactado, e o RAR só junta. Um .rar com compressão (o algoritmo do RAR é fechado) ou com senha não abre:
 * o WEBC diz quais arquivos ficaram de fora e pede um ZIP ou .7z.
 *
 * C.lerRar(blob) → Map(caminho → Blob) (com .avisos); C.ehRar(blob) → true se começa com a assinatura do RAR.
 */
(function () {
  "use strict";
  const C = (window.C = window.C || {});
  const RAR = [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07]; // "Rar!\x1a\x07"
  const t = (s, v) => (C.t ? C.t(s, v) : s.replace(/\{(\w+)\}/g, (_, k) => (v && v[k] !== undefined ? v[k] : "")));

  C.ehRar = async function (blob) {
    if (!blob || blob.size < 8) return false;
    const c = new Uint8Array(await blob.slice(0, 7).arrayBuffer());
    return RAR.every((b, i) => c[i] === b);
  };

  /** Um vint do RAR5 (7 bits por byte, o mais alto diz se continua). */
  function vint(d, p) {
    let v = 0, mult = 1, n = 0;
    for (;;) {
      const b = d[p + n++];
      if (b === undefined) throw new Error(t("RAR: o arquivo acabou antes da hora."));
      v += (b & 0x7f) * mult; mult *= 128;
      if (!(b & 0x80)) return [v, n];
      if (n > 9) throw new Error(t("RAR: cabeçalho inválido."));
    }
  }

  function rar5(d, blob, saida, fora) {
    let p = 8;
    while (p < d.length) {
      p += 4; // CRC32 do cabeçalho
      const [tam, n1] = vint(d, p); p += n1;
      const ini = p, fimCab = p + tam;
      let q = p;
      const [tipo, n2] = vint(d, q); q += n2;
      const [flags, n3] = vint(d, q); q += n3;
      let extra = 0, dados = 0;
      if (flags & 1) { const [e, n] = vint(d, q); extra = e; q += n; }
      if (flags & 2) { const [s, n] = vint(d, q); dados = s; q += n; }
      if (tipo === 4) throw new Error(t("Esse .rar tem senha: não dá para abrir aqui."));
      if (tipo === 5) break; // o fim
      if (tipo === 2) {
        const [fflags, a] = vint(d, q); q += a;
        const [desc, b] = vint(d, q); q += b;
        const [, c] = vint(d, q); q += c; // atributos
        if (fflags & 2) q += 4; // data
        if (fflags & 4) q += 4; // CRC
        const [comp, e] = vint(d, q); q += e;
        const [, f] = vint(d, q); q += f; // sistema
        const [nlen, g] = vint(d, q); q += g;
        const nome = new TextDecoder().decode(d.subarray(q, q + nlen)).replace(/\\/g, "/"); q += nlen;
        // a área extra: o registro 1 é a senha do arquivo
        let senha = false;
        for (let x = fimCab - extra; x < fimCab;) {
          const [rt, h] = vint(d, x); const [rtipo] = vint(d, x + h);
          if (rtipo === 1) senha = true;
          x += h + rt;
          if (!rt) break;
        }
        const metodo = (comp >> 7) & 7, pasta = !!(fflags & 1), dividido = !!(flags & 0x18);
        if (!pasta) {
          if (senha) fora.push({ nome, motivo: "senha" });
          else if (metodo !== 0) fora.push({ nome, motivo: "comprimido" });
          else if (dividido) fora.push({ nome, motivo: "volumes" });
          else saida.set(nome, blob.slice(ini + tam, ini + tam + Math.min(dados, desc)));
        }
      }
      p = fimCab + dados;
    }
  }

  function rar4(d, blob, saida, fora) {
    const dv = new DataView(d.buffer, d.byteOffset, d.byteLength);
    let p = 7;
    while (p + 7 <= d.length) {
      const tipo = d[p + 2], flags = dv.getUint16(p + 3, true), tam = dv.getUint16(p + 5, true);
      if (tam < 7) throw new Error(t("RAR: cabeçalho inválido."));
      let add = 0;
      if (tipo === 0x73 && (flags & 0x80)) throw new Error(t("Esse .rar tem senha: não dá para abrir aqui."));
      if (tipo === 0x74) {
        let pack = dv.getUint32(p + 7, true), desc = dv.getUint32(p + 11, true);
        const metodo = d[p + 25], nlen = dv.getUint16(p + 26, true);
        let q = p + 32;
        if (flags & 0x100) { pack += dv.getUint32(q, true) * 4294967296; desc += dv.getUint32(q + 4, true) * 4294967296; q += 8; }
        let bruto = d.subarray(q, q + nlen);
        const zero = bruto.indexOf(0);
        if (zero >= 0) bruto = bruto.subarray(0, zero); // (o nome em Unicode vem depois do zero; a parte de antes basta)
        const nome = new TextDecoder(flags & 0x200 && zero < 0 ? "utf-8" : "latin1").decode(bruto).replace(/\\/g, "/");
        const pasta = (flags & 0xe0) === 0xe0;
        if (!pasta) {
          if (flags & 0x04) fora.push({ nome, motivo: "senha" });
          else if (metodo !== 0x30) fora.push({ nome, motivo: "comprimido" });
          else if (flags & 0x03) fora.push({ nome, motivo: "volumes" });
          else saida.set(nome, blob.slice(p + tam, p + tam + Math.min(pack, desc)));
        }
        add = pack;
      } else if (tipo === 0x7b) break;
      else if (flags & 0x8000) add = dv.getUint32(p + 7, true);
      p += tam + add;
    }
  }

  C.lerRar = async function (blob) {
    const d = new Uint8Array(await blob.arrayBuffer());
    if (!RAR.every((b, i) => d[i] === b)) throw new Error(t("Esse arquivo não é um .rar."));
    const saida = new Map(), fora = [];
    saida.avisos = [];
    if (d[6] === 0x01) rar5(d, blob, saida, fora); else rar4(d, blob, saida, fora);
    if (fora.length) {
      const nomes = fora.map((x) => x.nome.split("/").pop());
      const motivo = fora.some((x) => x.motivo === "senha") ? t("tem senha") : fora.some((x) => x.motivo === "volumes") ? t("está dividido em partes") : t("está comprimido (o RAR só abre aqui sem compressão, no modo \"Armazenar\")");
      saida.avisos.push(t("O .rar {motivo}: ficaram de fora {nomes}. Refaça como ZIP ou .7z.", { motivo, nomes: nomes.slice(0, 4).join(", ") + (nomes.length > 4 ? "..." : "") }));
    }
    if (!saida.size && saida.avisos.length) throw new Error(saida.avisos[0]);
    return saida;
  };
})();
