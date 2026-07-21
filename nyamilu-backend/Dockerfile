# ---- base ----
FROM python:3.12-slim-bookworm AS base
WORKDIR /app

# System deps needed by WeasyPrint (PDF rendering) + psycopg2
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpango-1.0-0 libpangocairo-1.0-0 libgdk-pixbuf-2.0-0 libffi-dev \
    libcairo2 gcc libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ---- api runtime ----
FROM base AS api
COPY . .
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

# ---- worker runtime ----
FROM base AS worker
COPY . .
CMD ["celery", "-A", "app.worker", "worker", "--loglevel=info"]

# ---- beat (scheduler) runtime ----
FROM base AS beat
COPY . .
CMD ["celery", "-A", "app.worker", "beat", "--loglevel=info"]
