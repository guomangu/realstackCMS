# Étape 1 : build de l'export statique web (Expo Router → dist/)
FROM docker.io/node:22-alpine AS build
WORKDIR /app
ARG EXPO_PUBLIC_API_URL
COPY scripts/validate-api-url.mjs ./scripts/validate-api-url.mjs
RUN node scripts/validate-api-url.mjs
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# URL API bakée dans l'export statique au build (build-arg transmis par compose.prod.yaml
# depuis .env) : en prod il n'y a pas d'injection runtime (contrairement à start.sh).
ENV EXPO_PUBLIC_API_URL=${EXPO_PUBLIC_API_URL}
ENV EXPO_PUBLIC_USE_SAME_ORIGIN=true
RUN npm run build

# Étape 2 : servir les statiques + fallback SPA via Caddy
FROM docker.io/caddy:2-alpine
COPY --from=build /app/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile
EXPOSE 80
