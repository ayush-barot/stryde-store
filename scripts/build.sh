#!/bin/bash
set -eu
mkdir -p dist/server dist/.openai
if [ -f .openai/hosting.json ]; then cp .openai/hosting.json dist/.openai/; else echo "{}" >dist/.openai/hosting.json; fi
cp -R drizzle dist/
node scripts/build.mjs
