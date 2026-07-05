FROM python:3.11-bookworm

WORKDIR /app


COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv


COPY pyproject.toml uv.lock ./


RUN uv sync --frozen


COPY . .


HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/', timeout=5).read()" || exit 1


CMD ["uv", "run", "uvicorn", "backend.src.main:app", "--host", "0.0.0.0", "--port", "8000"]
