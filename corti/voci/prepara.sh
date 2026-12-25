#!/bin/sh
# voci/prepara.sh — scarica il motore delle voci e lo confeziona in voci/modello/, se non c'è già. Se non riesce lo dice, e il sito va senza voci.

[ -f voci/modello/elenco.json ] && exit 0
P=$(mktemp -d)
python3 -m venv "$P" \
  && { "$P/bin/pip" install -q onnx==1.24.0 numpy==2.5.5 huggingface_hub==2.8.0 || "$P/bin/pip" install -q onnx numpy huggingface_hub; } \
  && HF_HOME="$P/hf" HF_HUB_DISABLE_XET=1 timeout 900 "$P/bin/python" voci/confeziona.py \
  || { echo "Le voci non si sono preparate: il sito esce senza."; rm -rf voci/modello; }
rm -rf "$P"
