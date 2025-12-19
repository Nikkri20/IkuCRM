#!/bin/sh
set -e

echo "Waiting for PostgreSQL..."
until python - <<'EOF'
import sys, os
try:
    import psycopg2
    psycopg2.connect(
        dbname=os.getenv("DB_NAME", "ikucrm"),
        user=os.getenv("DB_USER", "ikucrm"),
        password=os.getenv("DB_PASSWORD", ""),
        host=os.getenv("DB_HOST", "postgres"),
        port=os.getenv("DB_PORT", "5432"),
    ).close()
except Exception:
    sys.exit(1)
EOF
do
  echo "PostgreSQL not ready, retrying in 2s..."
  sleep 2
done

echo "Running migrations..."
python manage.py migrate --noinput

echo "Collecting static files..."
python manage.py collectstatic --noinput

echo "Starting gunicorn..."
exec gunicorn config.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers "${GUNICORN_WORKERS:-3}" \
  --timeout "${GUNICORN_TIMEOUT:-60}" \
  --access-logfile - \
  --error-logfile -
