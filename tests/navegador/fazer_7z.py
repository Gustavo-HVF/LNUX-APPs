#!/usr/bin/env python3
"""Faz um .7z para os testes do WEBC, só com a biblioteca padrão do Python (lzma e zlib).

Uso: fazer_7z.py saida.7z [--metodo lzma2|lzma|ppmd] caminho_no_7z=arquivo_no_disco ...

Os arquivos vão num bloco só ("sólido"), como o 7-Zip faz. Um caminho terminado em "/" vira uma pasta.
--metodo ppmd grava o id do PPMd (sem comprimir de verdade): é para o teste do aviso de método não aceito.
"""
import lzma
import struct
import sys
import zlib


def numero(n: int) -> bytes:
    """O NUMBER do 7z (o primeiro byte diz quantos bytes vêm depois)."""
    for k in range(9):
        if n < (1 << (7 * (k + 1))) or k == 8:
            if k == 8:
                return b"\xff" + struct.pack("<Q", n)
            primeiro = (0xff << (8 - k)) & 0xff
            alto = n >> (8 * k)
            return bytes([primeiro | alto]) + n.to_bytes(8, "little")[:k]
    raise ValueError(n)


def bits(lista) -> bytes:
    saida, b, m = bytearray(), 0, 0x80
    for v in lista:
        if v:
            b |= m
        m >>= 1
        if not m:
            saida.append(b); b, m = 0, 0x80
    if m != 0x80:
        saida.append(b)
    return bytes(saida)


def fazer(saida: str, itens, metodo: str = "lzma2") -> None:
    com_dados = [(n, d) for n, d in itens if d is not None and len(d)]
    dados = b"".join(d for _, d in com_dados)
    if metodo == "lzma2":
        pacote = lzma.compress(dados, format=lzma.FORMAT_RAW, filters=[{"id": lzma.FILTER_LZMA2, "preset": 6, "dict_size": 1 << 20}])
        coder = bytes([0x21]) + bytes([0x21]) + numero(1) + bytes([16])
    elif metodo == "lzma":
        pacote = lzma.compress(dados, format=lzma.FORMAT_RAW, filters=[{"id": lzma.FILTER_LZMA1, "preset": 6, "dict_size": 1 << 20}])
        props = bytes([3 + 9 * (0 + 5 * 2)]) + struct.pack("<I", 1 << 20)  # lc=3, lp=0, pb=2
        coder = bytes([0x23]) + b"\x03\x01\x01" + numero(len(props)) + props
    elif metodo == "ppmd":
        pacote = dados
        props = b"\x06\x00\x00\x00\x01"
        coder = bytes([0x23]) + b"\x03\x04\x01" + numero(len(props)) + props
    else:
        raise ValueError(metodo)
    h = bytearray(b"\x01")  # Header
    h += b"\x04"  # MainStreamsInfo
    h += b"\x06" + numero(0) + numero(1) + b"\x09" + numero(len(pacote)) + b"\x00"  # PackInfo
    h += b"\x07" + b"\x0b" + numero(1) + b"\x00"  # UnpackInfo: 1 folder
    h += numero(1) + coder  # 1 coder
    h += b"\x0c" + numero(len(dados)) + b"\x00"
    h += b"\x08" + b"\x0d" + numero(len(com_dados))  # SubStreamsInfo
    if len(com_dados) > 1:
        h += b"\x09" + b"".join(numero(len(d)) for _, d in com_dados[:-1])
    h += b"\x0a" + b"\x01" + b"".join(struct.pack("<I", zlib.crc32(d)) for _, d in com_dados)
    h += b"\x00"
    h += b"\x00"  # fim do MainStreamsInfo
    # FilesInfo
    vazios = [d is None or not len(d) for _, d in itens]
    h += b"\x05" + numero(len(itens))
    if any(vazios):
        v = bits(vazios)
        h += b"\x0e" + numero(len(v)) + v
        arquivo_vazio = bits([d is not None for (_, d), e in zip(itens, vazios) if e])
        h += b"\x0f" + numero(len(arquivo_vazio)) + arquivo_vazio
    nomes = b"\x00" + b"".join((n.rstrip("/")).encode("utf-16le") + b"\x00\x00" for n, _ in itens)
    h += b"\x11" + numero(len(nomes)) + nomes
    atrib = b"\x01\x00" + b"".join(struct.pack("<I", 0x10 if d is None else 0x20) for _, d in itens)  # pasta (0x10) ou arquivo
    h += b"\x15" + numero(len(atrib)) + atrib
    h += b"\x00"  # fim do FilesInfo
    h += b"\x00"  # fim do Header
    cab = bytes(h)
    inicio = struct.pack("<QQI", len(pacote), len(cab), zlib.crc32(cab))
    with open(saida, "wb") as f:
        f.write(b"7z\xbc\xaf\x27\x1c\x00\x04" + struct.pack("<I", zlib.crc32(inicio)) + inicio + pacote + cab)


if __name__ == "__main__":
    args = sys.argv[1:]
    metodo = "lzma2"
    if "--metodo" in args:
        i = args.index("--metodo"); metodo = args[i + 1]; del args[i:i + 2]
    itens = []
    for a in args[1:]:
        n, _, caminho = a.partition("=")
        itens.append((n, None if n.endswith("/") else open(caminho, "rb").read()))
    fazer(args[0], itens, metodo)
