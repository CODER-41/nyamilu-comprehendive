# syntax=docker/dockerfile:1.7

# ---------- Stage 1: install deps ----------
FROM oven/bun:1.2-alpine AS deps
WORKDIR /app
COPY package.json bun.lock* bunfig.toml ./
RUN bun install --frozen-lockfile

# ---------- Stage 2: build ----------
FROM oven/bun:1.2-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Build for a Node server target (default preset targets Cloudflare Workers).
ENV NITRO_PRESET=node-server
ENV NODE_ENV=production
RUN bun run build

# ---------- Stage 3: runtime ----------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

# Nitro's node-server preset emits a fully self-contained bundle in .output/
COPY --from=build /app/.output ./.output

EXPOSE 3000
USER node
CMD ["node", ".output/server/index.mjs"]
