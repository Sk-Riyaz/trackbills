import os
import sys
import django
from django.db import connection

# Add the server directory to python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Ensure settings module is accessible
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'trackbills.settings')

try:
    django.setup()
except Exception as e:
    print(f"Error setting up Django: {e}")
    sys.exit(1)

def reset_database():
    vendor = connection.vendor
    print(f"Resetting database (Vendor: {vendor})...")
    
    with connection.cursor() as cursor:
        if vendor == 'sqlite':
            db_path = connection.settings_dict['NAME']
            print(f"SQLite database handled via file deletion (check Justfile). Path: {db_path}")
            return

        elif vendor == 'mysql':
            print("Detecting tables...")
            cursor.execute("SET FOREIGN_KEY_CHECKS = 0;")
            cursor.execute("SHOW TABLES")
            rows = cursor.fetchall()
            tables = [x[0] for x in rows]
            
            if not tables:
                print("No tables found in the database.")
            else:
                print(f"Found {len(tables)} tables. Dropping...")
                for table in tables:
                    print(f"  Dropping {table}...")
                    cursor.execute(f"DROP TABLE IF EXISTS `{table}`")
            
            cursor.execute("SET FOREIGN_KEY_CHECKS = 1;")
            print("Database cleaned successfully.")
            
        elif vendor == 'postgresql':
            print("Dropping public schema...")
            cursor.execute("DROP SCHEMA public CASCADE;")
            cursor.execute("CREATE SCHEMA public;")
            print("Schema reset.")
            
        else:
            print(f"Warning: Automatic reset not implemented for vendor '{vendor}'. Please drop tables manually.")

if __name__ == '__main__':
    reset_database()
