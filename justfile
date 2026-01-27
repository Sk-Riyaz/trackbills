wrapper_path := `which virtualenvwrapper.sh`
venv_name := 'trackbills'
venv_path := env_var("WORKON_HOME") + venv_name

python_path := env_var("WORKON_HOME") + "/" + venv_name + "/bin/python"

# List available recipes
default:
    @just --list

# ============================================
# Backend Commands
# ============================================

install:
    #!/bin/bash
    set -e
    cd server && {{python_path}} -m pip install -r requirements.txt

# Run the Django development server
backend:
    cd server && {{python_path}} manage.py runserver

# Apply database migrations
migrate: install
    cd server && {{python_path}} manage.py migrate
    cd server && {{python_path}} manage.py seed_initial_data

# Seed initial data (Units and Categories)
seed:
    cd server && {{python_path}} manage.py seed_initial_data

# Create new migrations for all apps
makemigrations: install
    cd server && {{python_path}} manage.py makemigrations parties items transactions manufacturing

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
    cd server && python manage.py createsuperuser

# Open Django shell
shell:
    cd server && python manage.py shell

# Collect static files
collectstatic:
    cd server && python manage.py collectstatic --noinput

# Run tests
test:
    cd server && python manage.py test

# Check for deployment issues
check:
    cd server && python manage.py check

# Show migrations status
showmigrations:
    cd server && python manage.py showmigrations

# Reset database (DANGEROUS: removes all data)
reset-db:
    cd server && rm -f db.sqlite3
    cd server && python manage.py migrate
    cd server && {{python_path}} manage.py seed_initial_data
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
    @echo "Seeding initial data..."
    cd server && {{python_path}} manage.py seed_initial_data
    @echo "Done. Don't forget to create a superuser with 'just createsuperuser'"

lint:
    cd server && flake8 .
    #cd frontend && npm run lint

# reset-all:
#     rm -rf server/db.sqlite3
#     rm -rf server/items/migrations server/parties/migrations server/transactions/migrations server/manufacturing/migrations
#     @echo "All reset complete. Create a new superuser with 'just createsuperuser'"
#     @just makemigrations
#     @just migrate
