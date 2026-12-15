FROM docker.io/node:24-alpine AS dependencies
WORKDIR /app
COPY harvester/package*.json ./
RUN npm ci --no-audit --no-fund \
 && cat package.json package-lock.json | sha256sum | cut -d' ' -f1 > node_modules/.deps-hash

FROM dependencies AS build
COPY harvester/tsconfig.json ./
COPY harvester/src ./src
COPY backend/src/db ./shared-db
RUN npm run build

FROM docker.io/node:24-alpine AS production-deps
WORKDIR /app
COPY harvester/package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

FROM docker.io/node:24-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/package*.json ./
COPY --from=build /app/dist ./dist
EXPOSE 3001
CMD ["npm", "start"]

# The final stage remains the default for the development Compose profile.
FROM dependencies AS development
COPY harvester/tsconfig.json ./
COPY harvester/src ./src
COPY harvester/docker-entrypoint.sh ./docker-entrypoint.sh
COPY backend/src/db ./shared-db
EXPOSE 3001
CMD ["npm", "run", "dev"]
