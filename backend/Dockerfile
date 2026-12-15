FROM docker.io/node:24-alpine AS dependencies
WORKDIR /app
COPY package*.json ./
# Argon2 may need to compile on musl.
RUN apk add --no-cache python3 make g++ \
 && npm ci --no-audit --no-fund \
 && cat package.json package-lock.json | sha256sum | cut -d' ' -f1 > node_modules/.deps-hash

FROM dependencies AS build
COPY . .
RUN npm run build

FROM docker.io/node:24-alpine AS production-deps
WORKDIR /app
COPY package*.json ./
RUN apk add --no-cache python3 make g++ \
 && npm ci --omit=dev --no-audit --no-fund

FROM docker.io/node:24-alpine AS production
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache libstdc++
COPY --from=production-deps /app/node_modules ./node_modules
COPY --from=build /app/package*.json ./
COPY --from=build /app/dist ./dist
COPY --from=build /app/scripts/prod-preflight*.mjs ./scripts/
EXPOSE 3000
CMD ["npm", "start"]

# The final stage remains the default for the development Compose profile.
FROM dependencies AS development
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]
