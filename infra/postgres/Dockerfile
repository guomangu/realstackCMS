# Postgres 16 + pgvector (image officielle pgvector, bookworm) + PostGIS (dépôt Debian main) :
# requis par les migrations 0015 (extension vector, D14) et 0001 (postgis, geometry Point 4326).
# Note : postgis/postgis:16-3.4 est bullseye (dépôt PGDG bullseye-pgdg supprimé) -> on part de pgvector.
FROM pgvector/pgvector:0.8.1-pg16
USER root
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends postgresql-16-postgis-3 && rm -rf /var/lib/apt/lists/*
USER postgres
