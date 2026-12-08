#!/bin/sh
set -eu

secret_length=$(printf '%s' "${JWT_SECRET:-}" | wc -c)
if [ "$secret_length" -lt 32 ]; then
  JWT_SECRET=$(openssl rand -hex 32)
  export JWT_SECRET
  echo "JWT_SECRET is missing or too short; generated an ephemeral local-development secret."
fi

if [ "${PRISMA_DB_PUSH:-false}" = "true" ]; then
  initial_admin_password=${INITIAL_ADMIN_PASSWORD:-}
  if [ "${#initial_admin_password}" -lt 12 ]; then
    INITIAL_ADMIN_PASSWORD=CampusAdmin2026!
    export INITIAL_ADMIN_PASSWORD
    echo "Using the public local demo admin password; change it at first login."
  fi
  npx prisma db push
else
  npx prisma migrate deploy
fi

node prisma/seed.js
npm start
