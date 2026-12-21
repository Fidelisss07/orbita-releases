#!/usr/bin/env bash
# Copia o código deste repositório (o commit atual, só arquivos versionados) para o clone do repositório
# público orbita-releases, faz um commit e envia. O workflow de lá gera o instalador e publica a versão
# do package.json, se ela ainda não tiver Release. Uso: scripts/publicar.sh ../orbita-releases
set -euo pipefail
destino=${1:?informe a pasta do clone do orbita-releases}
origem=$(git rev-parse --show-toplevel)
[ -d "$destino/.git" ] || { echo "$destino não é um clone git"; exit 1; }
[ -z "$(git -C "$origem" status --porcelain)" ] || { echo "há mudanças não commitadas aqui"; exit 1; }
versao=$(node -p "require('$origem/package.json').version")
commit=$(git -C "$origem" rev-parse --short HEAD)

git -C "$destino" pull --ff-only
# Apaga tudo no destino (menos o .git) e põe a cópia nova, para arquivos removidos aqui sumirem lá.
find "$destino" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
git -C "$origem" archive HEAD | tar -x -C "$destino"
git -C "$destino" add -A
if git -C "$destino" diff --cached --quiet; then echo "nada mudou"; exit 0; fi
git -C "$destino" commit -m "Orbita $versao (código de $commit)"
git -C "$destino" -c push.negotiate=true push origin HEAD
echo "Enviado. Acompanhe a aba Actions do orbita-releases."
