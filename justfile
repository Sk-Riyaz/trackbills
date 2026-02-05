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
    cd server && uv run python manage.py runserver

# Apply database migrations
migrate:
    cd server && uv run python manage.py migrate

# Seed initial data (Units and Categories)
seed:
    cd server && uv run python manage.py seed_initial_data

# Create new migrations for all apps
makemigrations:
    cd server && uv run python manage.py makemigrations parties items transactions manufacturing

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
    cd server && uv run python manage.py createsuperuser

# Open Django shell
shell:
    cd server && uv run python manage.py shell

# Run tests
test:
    cd server && uv run python manage.py test

# Check for deployment issues
check:
    cd server && uv run python manage.py check

# Show migrations status
showmigrations:
    cd server && uv run python manage.py showmigrations

# Reset database (DANGEROUS: removes all data)
reset-db:
    cd server && rm -f db.sqlite3
    cd server && python manage.py migrate
    @echo "Database reset complete. Create a new superuser with 'just createsuperuser'"

# Reset migrations: delete migration files, remove db, remake migrations, and migrate
reset-migrations:
    @echo "Deleting all migration files..."
    cd server && find . -path "*/migrations/*.py" -not -name "__init__.py" -delete
    @echo "Deleting database..."
    cd server && rm -f db.sqlite3
    @echo "Recreating migrations..."
    cd server && {{python_path}} manage.py makemigrations parties items transactions manufacturing
    @echo "Applying migrations..."
    cd server && {{python_path}} manage.py migrate
    @echo "Done. Don't forget to create a superuser with 'just createsuperuser'"

lint:
    cd server && flake8 .
    #cd frontend && npm run lint
