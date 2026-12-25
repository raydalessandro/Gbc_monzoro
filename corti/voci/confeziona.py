"""voci/confeziona.py — dal modello Supertonic 3 com'è pubblicato ai file che la pagina scarica, in voci/modello/.

    pip install onnx numpy huggingface_hub
    npm ci                              (serve conti.wasm, dentro onnxruntime-web)
    python voci/confeziona.py [cartella del modello già scaricato]

I conti restano gli stessi: i pesi si scrivono in un byte invece di quattro, con una scala per riga, e si riportano a numeri
interi appena si apre il modello. Da 398 MB a 102. Il modello è di Supertone, licenza OpenRAIL-M: LICENZA-MODELLO.txt va
sempre insieme ai file, e AVVISO.txt dice che cosa è stato cambiato.
"""
import hashlib, json, shutil, sys
from pathlib import Path
import numpy as np, onnx
from onnx import TensorProto as TP, helper as h, numpy_helper as nh

QUI = Path(__file__).resolve().parent
FUORI = QUI / "modello"
MODELLI = ("duration_predictor", "text_encoder", "vector_estimator", "vocoder")
PARTENZE = ("M1", "M2", "M3", "M4", "M5", "F1", "F2", "F3", "F4", "F5")
VERSIONE = "3cadd1ee6394adea1bd021217a0e650ede09a323"  # quella ascoltata: un modello nuovo si prova prima
AVVISO = """Il motore delle voci è Supertonic 3 di Supertone Inc. (https://huggingface.co/Supertone/supertonic-3), licenza OpenRAIL-M.
Il testo intero è in LICENZA-MODELLO.txt: le restrizioni d'uso del paragrafo 5 e dell'allegato A valgono anche per chi usa le voci da qui.
In particolare: non si imita la voce di nessuno senza il suo consenso, e chi pubblica un corto dice che le voci sono fatte dal computer.

File cambiati rispetto all'originale: nei quattro .onnx i pesi sono scritti in 8 bit; stili.bin raccoglie le dieci voci di partenza in 16 bit.
conti.wasm è onnxruntime-web di Microsoft, licenza MIT, senza modifiche.
"""


def riduci(m: onnx.ModelProto) -> onnx.ModelProto:
    g, tieni, nodi, resto = m.graph, [], [], []

    def corto(nome: str, a: np.ndarray) -> None:
        if a.ndim < 2 or a.size < 4096:
            tieni.append(nh.from_array(np.clip(a, -65504, 65504).astype(np.float16), nome + "_q"))
            nodi.append(h.make_node("Cast", [nome + "_q"], [nome], to=TP.FLOAT))
            return
        migliore = None  # una scala per riga, lungo l'asse che sbaglia meno
        for asse in (i for i in range(a.ndim) if a.shape[i] >= 8):
            s = np.abs(a).max(axis=tuple(i for i in range(a.ndim) if i != asse), keepdims=True) / 127
            s[s == 0] = 1
            q = np.clip(np.round(a / s), -127, 127).astype(np.int8)
            e = float(((q * s - a) ** 2).sum())
            if migliore is None or e < migliore[0]:
                migliore = (e, q, s)
        _, q, s = migliore
        tieni.extend([nh.from_array(q, nome + "_q"), nh.from_array(s.astype(np.float32), nome + "_s")])
        nodi.extend([h.make_node("Cast", [nome + "_q"], [nome + "_c"], to=TP.FLOAT), h.make_node("Mul", [nome + "_c", nome + "_s"], [nome])])

    grande = lambda t: t.data_type == TP.FLOAT and np.prod(t.dims) >= 256
    for t in g.initializer:
        corto(t.name, nh.to_array(t)) if grande(t) else tieni.append(t)
    for x in g.node:
        t = next((y.t for y in x.attribute if y.name == "value"), None) if x.op_type == "Constant" else None
        corto(x.output[0], nh.to_array(t)) if t is not None and grande(t) else resto.append(x)
    del g.initializer[:], g.node[:], g.value_info[:]
    g.initializer.extend(tieni)
    g.node.extend(nodi + resto)
    return m


def principale() -> None:
    if len(sys.argv) > 1:
        da = Path(sys.argv[1])
    else:
        from huggingface_hub import snapshot_download
        da = Path(snapshot_download("Supertone/supertonic-3", revision=VERSIONE, allow_patterns=["onnx/*", "voice_styles/*", "LICENSE"]))
    FUORI.mkdir(exist_ok=True)
    for n in MODELLI:
        onnx.save(riduci(onnx.load(str(da / "onnx" / f"{n}.onnx"))), str(FUORI / f"{n}.onnx"))
    with open(FUORI / "stili.bin", "wb") as f:
        for p in PARTENZE:
            s = json.loads((da / "voice_styles" / f"{p}.json").read_text())
            a = np.concatenate([np.array(s[k]["data"], np.float32).reshape(-1) for k in ("style_ttl", "style_dp")])
            k = np.float32(np.abs(a).max() / 32767)
            f.write(np.array([k], "<f4").tobytes() + np.round(a / k).astype("<i2").tobytes())
    shutil.copy(QUI.parent / "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm", FUORI / "conti.wasm")
    shutil.copy(da / "LICENSE", FUORI / "LICENZA-MODELLO.txt")
    (FUORI / "AVVISO.txt").write_text(AVVISO)
    nomi = ["conti.wasm", "stili.bin", *(f"{n}.onnx" for n in MODELLI)]
    impronta = hashlib.sha256(b"".join(hashlib.sha256((FUORI / n).read_bytes()).digest() for n in nomi)).hexdigest()[:12]
    (FUORI / "elenco.json").write_text(json.dumps({"versione": impronta, "file": {n: (FUORI / n).stat().st_size for n in nomi}}, indent=1))
    print((FUORI / "elenco.json").read_text())


if __name__ == "__main__":
    principale()
