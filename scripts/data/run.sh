#!/bin/sh
# Runs one of the data scripts: scripts/data/run.sh find-duplicates [saved catalogue.json]
cd "$(dirname "$0")/../.." || exit 1
name=$1
shift
out=$(mktemp -d)/$name.mjs
npx -y esbuild "scripts/data/$name.ts" --bundle --platform=node --format=esm --loader:.jpg=empty \
  --alias:@=./src --define:import.meta.env={} --log-level=error --outfile="$out" && NODE_USE_ENV_PROXY=1 node "$out" "$@"
