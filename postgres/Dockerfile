FROM postgres:16-alpine

# Environment variables are passed from docker-compose.yml
# Do not hardcode credentials here

EXPOSE 5432

# Health check
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=5 \
  CMD pg_isready -U ${POSTGRES_USER:-postgres} -d ${POSTGRES_DB:-postgres} || exit 1
