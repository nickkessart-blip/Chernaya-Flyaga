#!/usr/bin/env bash
cd -- "$(dirname -- "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
  CF_PY=python3
elif command -v python >/dev/null 2>&1; then
  CF_PY=python
else
  echo 'Python 3 is required.'
  exit 1
fi
exec "$CF_PY" server.py "$@"
