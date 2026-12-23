#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/engine"
blood check
blood lint
blood test
blood build calibre --release --target wasm32-unknown-unknown --emit cdylib -o ../public/movement.wasm
