# syntax=docker/dockerfile:1.4

# ---------- base ----------
FROM node:20-alpine AS base
WORKDIR /app
ENV CI=true
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable

# ---------- deps ----------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY turbo.json tsconfig.json ./
COPY apps/ai-core/package.json ./apps/ai-core/package.json
RUN --mount=type=cache,target=/root/.pnpm-store \
    pnpm install --frozen-lockfile --filter ./apps/ai-core...

# ---------- build ----------
FROM deps AS build
COPY apps/ai-core ./apps/ai-core
RUN pnpm --filter ./apps/ai-core build
RUN pnpm deploy --filter ./apps/ai-core --prod --legacy /out

# ---------- runtime ----------
FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /out ./
# Службові команди в контейнері:
#   docker compose exec ai-core node dist/chats/list-chats.js
#   docker compose exec ai-core node dist/chats/allow-chat.js allow <id> "<назва>"
CMD ["node", "dist/main.js"]
