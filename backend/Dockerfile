FROM node:22-bookworm-slim AS base

WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

FROM base AS build

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build ./node_modules/.bin/prisma generate \
    && npm run build

FROM base AS runtime

ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && mkdir -p uploads
COPY --from=build /app/dist ./dist

EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=6 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r => r.json()).then(r => { if (r.status !== 'ok') process.exit(1) }).catch(() => process.exit(1))"

CMD ["node", "dist/src/main.js"]
