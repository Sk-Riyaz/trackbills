PYTHON_COMMAND := "uv run python"

# List available recipes
default:
    @just --list

# ============================================
# Backend Commands
# ============================================

install:
    just migrate

# Run the Django development server
backend:
    cd server && {{PYTHON_COMMAND}} manage.py runserver

# Apply database migrations
migrate:
    cd server && {{PYTHON_COMMAND}} manage.py migrate

# Seed initial data (Units and Categories)
seed:
    cd server && {{PYTHON_COMMAND}} manage.py seed_initial_data

# Create new migrations for all apps
makemigrations:
    cd server && {{PYTHON_COMMAND}} manage.py makemigrations parties items transactions manufacturing

# ============================================
# Frontend Commands
# ============================================

# Install frontend dependencies
frontend-install:
    cd frontend && npm install

# Run the React development server
frontend:
    cd frontend && npm run dev

# Build frontend for production
frontend-build:
    cd frontend && npm run build

# Preview production build
frontend-preview:
    cd frontend && npm run preview

# ============================================
# Development Commands
# ============================================

# Run both backend and frontend servers concurrently
dev:
    @echo "Starting backend and frontend servers..."
    @just backend & just frontend

# Apply migrations and run both servers
start: migrate dev

# Create a superuser
createsuperuser:
    cd server && {{PYTHON_COMMAND}} manage.py createsuperuser

# Open Django shell
shell:
    cd server && {{PYTHON_COMMAND}} manage.py shell

# Run tests
test:
    cd server && {{PYTHON_COMMAND}} manage.py test

# Check for deployment issues
check:
    cd server && {{PYTHON_COMMAND}} manage.py check

# Show migrations status
showmigrations:
    cd server && {{PYTHON_COMMAND}} manage.py showmigrations

# Helper to clean database tables/files
clean-db:
    @echo "Cleaning database (Dropping tables)..."
    cd server && rm -f db.sqlite3
    cd server && {{PYTHON_COMMAND}} reset_db_tables.py

# Reset database: drop tables and re-apply existing migrations
reset-db:
    @echo "⚠️  DANGER: This will DESTROY all data in the configured database."
    @{{PYTHON_COMMAND}} -c "import sys; sys.exit(0 if input('Are you sure you want to reset the database? Type \"I Confirm\" to proceed: ') == 'I Confirm' else 1)"
    just clean-db
    just migrate
    @echo "Database reset complete. Create a new superuser with 'just createsuperuser'"

# Reset migrations: delete migration files, drop tables, remake migrations, and migrate
reset-migrations:
    @echo "⚠️  DANGER: This will DESTROY all data AND migration history."
    @{{PYTHON_COMMAND}} -c "import sys; sys.exit(0 if input('Are you sure you want to reset migrations? Type \"I Confirm\" to proceed: ') == 'I Confirm' else 1)"
    just clean-db
    @echo "Deleting all migration files..."
    cd server && find . -path "*/migrations/*.py" -not -name "__init__.py" -not -path "*/.venv/*" -delete
    @echo "Recreating migrations..."
    just makemigrations
    just migrate
    @echo "Done. Don't forget to create a superuser with 'just createsuperuser'"

lint:
    cd server && flake8 .
    #cd frontend && npm run lint
