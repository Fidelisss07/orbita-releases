#!/usr/bin/env bash
# Uso: scripts/e2e/run.sh phase1 [pasta-das-capturas]
# Compila, abre o app de verdade sob Xvfb e roda o roteiro dentro do processo principal.
cd "$(dirname "$0")/../.."
npm run build >/dev/null || { echo "build falhou"; exit 1; }
export ORBITA_TEST_SCRIPT="scripts/e2e/$1.cjs"
export ORBITA_ADBLOCK_LIST="${ORBITA_ADBLOCK_LIST-$PWD/scripts/e2e/adblock-test-list.txt}"
export ORBITA_SHOT_DIR="${2:-}"
export ORBITA_USER_DATA="${ORBITA_USER_DATA:-$(mktemp -d)}"
timeout "${E2E_TIMEOUT:-240}" xvfb-run -a -s "-screen 0 1440x900x24" node_modules/electron/dist/electron . --no-sandbox > /tmp/orbita-e2e.log 2>&1
code=$?
grep -e '\[e2e\]' -e 'Error' /tmp/orbita-e2e.log | grep -v -e dbus -e 'zygote'
exit $code
