FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY apps/api-gateway/package.json ./apps/api-gateway/
RUN npm install --ignore-scripts
COPY tsconfig.base.json ./
COPY packages/shared-types ./packages/shared-types
COPY apps/api-gateway ./apps/api-gateway
RUN npm run build -w @marble-circuit/shared-types
RUN npm run build -w @marble-circuit/api-gateway

FROM node:20-alpine
RUN apk add --no-cache curl
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/api-gateway/dist ./apps/api-gateway/dist
COPY --from=builder /app/apps/api-gateway/package.json ./apps/api-gateway/
WORKDIR /app/apps/api-gateway
EXPOSE 4100
CMD ["node", "dist/main.js"]
