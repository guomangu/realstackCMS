# Postgres 16 + PostGIS + pgvector, tous depuis le dépôt PGDG de l'image (cohérence ABI) :
# requis par les migrations 0001 (postgis, geometry Point 4326) et 0015 (extension vector, D14).
# postgis/postgis:16-3.5 est bookworm/trixie (le dépôt PGDG bullseye n'existe plus).
FROM postgis/postgis:16-3.5
USER root
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends postgresql-16-pgvector && rm -rf /var/lib/apt/lists/*
USER postgres
