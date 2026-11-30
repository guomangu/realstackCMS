# Postgres 16 + PostGIS (image officielle) + pgvector (dépôt PGDG) :
# requis par les migrations 0001 (postgis, geometry Point 4326) et 0015 (extension vector, D14).
FROM postgis/postgis:16-3.4
USER root
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends postgresql-16-pgvector && rm -rf /var/lib/apt/lists/*
USER postgres
