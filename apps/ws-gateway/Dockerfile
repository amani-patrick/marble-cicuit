FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-events/package.json ./packages/shared-events/
COPY apps/ws-gateway/package.json ./apps/ws-gateway/
RUN npm install --ignore-scripts
COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps/ws-gateway ./apps/ws-gateway
RUN npm run build -w @marble-circuit/shared-types
RUN npm run build -w @marble-circuit/shared-events
RUN npm run build -w @marble-circuit/ws-gateway

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/ws-gateway/dist ./apps/ws-gateway/dist
COPY --from=builder /app/apps/ws-gateway/package.json ./apps/ws-gateway/
WORKDIR /app/apps/ws-gateway
EXPOSE 3103
CMD ["node", "dist/main.js"]
