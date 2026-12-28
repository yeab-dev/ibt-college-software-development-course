#!/usr/bin/env bash
set -euo pipefail
npm run test
npm run test:api
./scripts/authz-matrix.sh
./scripts/attack.sh
