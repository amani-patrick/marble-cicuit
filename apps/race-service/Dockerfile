FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/shared-events/package.json ./packages/shared-events/
COPY packages/track-data/package.json ./packages/track-data/
COPY packages/physics-core/package.json ./packages/physics-core/
COPY packages/verify/package.json ./packages/verify/
COPY apps/race-service/package.json ./apps/race-service/
RUN npm install --ignore-scripts
COPY tsconfig.base.json ./
COPY packages ./packages
COPY apps/race-service ./apps/race-service
RUN npm run build -w @marble-circuit/shared-types
RUN npm run build -w @marble-circuit/shared-events
RUN npm run build -w @marble-circuit/track-data
RUN npm run build -w @marble-circuit/physics-core
RUN npm run build -w @marble-circuit/verify
RUN npm run build -w @marble-circuit/race-service

FROM node:20-alpine
RUN apk add --no-cache curl
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/race-service/dist ./apps/race-service/dist
COPY --from=builder /app/apps/race-service/package.json ./apps/race-service/
WORKDIR /app/apps/race-service
EXPOSE 4110
CMD ["node", "dist/main.js"]
