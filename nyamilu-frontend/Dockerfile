# syntax=docker/dockerfile:1.7

# ---------- Stage 1: install deps ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- Stage 2: build ----------
FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=production

# VITE_* vars are inlined into the client bundle at build time, so they must
# be passed as build args (via docker-compose.yml's build.args), not just
# as runtime environment variables in the final container.
ARG VITE_MOCK_AUTH=true
ARG VITE_API_BASE_URL=http://localhost:8000
ENV VITE_MOCK_AUTH=$VITE_MOCK_AUTH
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

# ---------- Stage 3: runtime ----------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

COPY --from=build /app/.output ./.output

EXPOSE 3000
USER node
CMD ["node", ".output/server/index.mjs"]