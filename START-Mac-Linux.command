#!/bin/bash
cd "$(dirname "$0")"
if ! command -v node >/dev/null; then echo "Brakuje Node.js. Zainstaluj wersję LTS z https://nodejs.org"; read -r; exit 1; fi
node server/server.js
