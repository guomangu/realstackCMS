# Étape 1 : build de l'export statique web (Expo Router → dist/)
FROM docker.io/node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# Étape 2 : servir les statiques + fallback SPA via Caddy
FROM docker.io/caddy:2-alpine
COPY --from=build /app/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile
EXPOSE 80
