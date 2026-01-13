# List available recipes
default:
    @just --list

# Run the Django development server
runserver:
    python manage.py runserver

# Apply database migrations
migrate:
    python manage.py migrate

# Create new migrations
makemigrations:
    python manage.py makemigrations

# Apply migrations and run server
dev: migrate runserver

# Create a superuser
createsuperuser:
    python manage.py createsuperuser

# Open Django shell
shell:
    python manage.py shell

# Collect static files
collectstatic:
    python manage.py collectstatic --noinput

# Run tests
test:
    python manage.py test

# Check for deployment issues
check:
    python manage.py check

# Show migrations status
showmigrations:
    python manage.py showmigrations

# Reset database (DANGEROUS: removes all data)
reset-db:
    rm -f db.sqlite3
    python manage.py migrate
    @echo "Database reset complete. Create a new superuser with 'just createsuperuser'"
