FROM oven/bun:1-alpine AS base

FROM base AS installer
WORKDIR /usr/src/app

COPY package.json bun.lock turbo.json ./
COPY apps/server/package.json ./apps/server/
COPY packages/api/package.json ./packages/api/
COPY packages/contract/package.json ./packages/contract/
COPY packages/auth/package.json ./packages/auth/
COPY packages/config/package.json ./packages/config/
COPY packages/db/package.json ./packages/db/

RUN bun install

FROM base AS builder
ARG TURBO_TEAM
ARG TURBO_TOKEN
ENV TURBO_TEAM=${TURBO_TEAM}
ENV TURBO_TOKEN=${TURBO_TOKEN}
WORKDIR /usr/src/app

COPY --from=installer /usr/src/app/ .
COPY . .
RUN bunx turbo build --filter=server

FROM alpine:3.24 AS runner
RUN apk add --no-cache libstdc++ libgcc
ENV NODE_ENV=production \
    PORT=3001 \
    HOSTNAME="0.0.0.0" \
    BETTER_AUTH_URL=https://api.bimbelbeta.com
WORKDIR /app
COPY --from=builder /usr/src/app/apps/server/dist/server .
COPY --from=builder /usr/src/app/packages/db/src/migrations ./migrations

EXPOSE 3001
CMD ["./server"]
