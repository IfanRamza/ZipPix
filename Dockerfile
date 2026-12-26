# Pinned to an exact release so security fixes are deliberate upgrades.
# Keep in step with "packageManager" in package.json, which CI installs.
FROM oven/bun:1.4.5-alpine AS base

# ── Stage 1: Install & Build ──
FROM base AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
  bun install --frozen-lockfile
COPY . .
RUN bun run build

# ── Stage 2: Production ──
FROM base
ENV NODE_ENV=production
# Pick up Alpine package fixes released after the base image was built
RUN apk upgrade --no-cache
WORKDIR /app
# Root-owned on purpose: the server only reads these files
COPY --from=build /app/dist ./dist
COPY serve.ts .

USER bun
EXPOSE 4001

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:4001/ || exit 1

CMD ["bun", "run", "serve.ts"]
