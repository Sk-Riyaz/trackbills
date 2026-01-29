# Use a specific python version
FROM python:3.13-slim

# Install uv binary
COPY --from=ghcr.io/astral-sh/uv:latest /uv /bin/uv

WORKDIR /app

# 1. Copy dependency definitions
COPY pyproject.toml uv.lock ./

# 2. Install dependencies (System-wide, no venv needed inside Docker)
# --frozen ensures it fails if the lockfile is out of date
RUN uv sync --frozen --system

# 3. Copy your project code
COPY . .

# 4. Run Gunicorn
# Note: We don't need 'uv run' here because we installed packages to the system
CMD ["gunicorn", "trackbills.wsgi:application", "--bind", "localhost:8000"]
