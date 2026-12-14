# Étape 1 : build de l'export statique web (Expo Router → dist/)
FROM docker.io/node:22-alpine AS build
WORKDIR /app
ARG EXPO_PUBLIC_API_URL
RUN if [ -z "$EXPO_PUBLIC_API_URL" ]; then \
      echo "EXPO_PUBLIC_API_URL is required to build the production frontend" >&2; \
      exit 1; \
    fi
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# URL API bakée dans l'export statique au build (build-arg transmis par compose.prod.yaml
# depuis .env) : en prod il n'y a pas d'injection runtime (contrairement à start.sh).
ENV EXPO_PUBLIC_API_URL=${EXPO_PUBLIC_API_URL}
RUN npm run build

# Étape 2 : servir les statiques + fallback SPA via Caddy
FROM docker.io/caddy:2-alpine
COPY --from=build /app/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile
EXPOSE 80
