# syntax=docker/dockerfile:1
# Production image: builds the Vite SPA, then serves API + static from FastAPI.
# Build from repository root:
#   docker build -f deploy/Dockerfile -t visionguard:latest .

FROM node:20-bookworm AS frontend-builder
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.11-bookworm AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8000

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
      libglib2.0-0 libgomp1 ffmpeg \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt run.py ./
COPY backend ./backend
COPY models ./models
COPY --from=frontend-builder /web/dist ./frontend/dist

RUN pip install --no-cache-dir -r requirements.txt

EXPOSE 8000

# run.py loads .env (if mounted) before importing the FastAPI app
CMD ["python", "run.py"]
