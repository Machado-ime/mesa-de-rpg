#!/usr/bin/env bash
# Roda todos os testes da Mesa contra um servidor local.
# Uso: testes/rodar-todos.sh [caminho do axe.min.js]   (precisa de node + playwright; o axe é opcional)
set -u
cd "$(dirname "$0")/.."
PORT=8765; URL="http://localhost:$PORT/"
if ! curl -s -o /dev/null "$URL"; then (cd site && python3 -m http.server $PORT >/dev/null 2>&1 &) ; sleep 1; fi
falhas=0
for t in conformidade fumaca sem-padrao classes rapida campanha documentos biblioteca magicos homebrew carga duplicar particular importador sessao; do
  [ -f "testes/$t.js" ] || continue
  out=$(node "testes/$t.js" "$URL" 2>&1); fim=$(echo "$out" | grep -E "ERROS \(|errs" | tail -1)
  echo "$t: ${fim:-sem resumo}"
  echo "$fim" | grep -qE "ERROS \(0\)|errs \[\]" || { falhas=$((falhas+1)); echo "$out" | tail -15; }
done
if [ -n "${1:-}" ]; then v=$(node testes/acessibilidade.js "$URL" "$1" 2>&1 | grep "regras violadas" | grep -vc ": 0 regras"); echo "acessibilidade: $v tela(s) com problema"; [ "$v" = 0 ] || falhas=$((falhas+1)); fi
# Firebase (site próprio): só se o emulador estiver ligado (scripts/firebase: npm run emulador)
if curl -s -o /dev/null http://127.0.0.1:8080/; then for t in firebase-regras firebase-site; do
  out=$(node "testes/$t.js" "$URL" 2>&1); fim=$(echo "$out" | grep -E "ERROS \(" | tail -1); echo "$t: ${fim:-sem resumo}"
  echo "$fim" | grep -q "ERROS (0)" || { falhas=$((falhas+1)); echo "$out" | tail -15; }
done; else echo "firebase: emulador desligado, pulei"; fi
echo; [ $falhas = 0 ] && echo "Tudo certo." || echo "$falhas teste(s) com problema."
exit $falhas
