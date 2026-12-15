FROM postgres:17-alpine

COPY --chown=postgres:postgres init.sql /docker-entrypoint-initdb.d/01-init.sql

RUN rm -f /usr/local/bin/gosu

USER postgres
