# TrackBills

A comprehensive inventory, billing, and manufacturing management system built with Django and React.

## 🚀 Features

- **Party Management**: Manage customers and suppliers with balance tracking
- **Item Management**: Track products/services with batch support
- **Transaction Management**: Handle purchases and sales with automated stock updates
- **Manufacturing**: Bill of Materials (BOM) and Production Order management
- **PDF Invoices**: Generate professional invoices for sales
- **REST API**: Complete API for frontend integration
- **Responsive UI**: Modern React interface with beautiful design

## 🛠️ Technology Stack

### Backend
- **Django 6.0** - Web framework
- **Django REST Framework** - API development
- **WeasyPrint** - PDF generation
- **SQLite** - Database (development)
- **drf-spectacular** - API documentation

### Frontend
- **React 19** - UI library
- **React Router** - Navigation
- **Axios** - HTTP client
- **Vite** - Build tool
- **CSS3** - Styling


## 📋 Prerequisites

Before you begin, ensure you have the following installed:

- **Python 3.13+** (with pip)
- **Node.js 18+** (with npm)
- **virtualenvwrapper** (for Python virtual environments)
- **just** (command runner) - Install with `brew install just` on macOS

## 🔧 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Sk-Riyaz/trackbills.git
cd trackbills
```

### 2. Backend Setup

Create and activate a virtual environment:

```bash
mkvirtualenv trackbills
workon trackbills
```

Install backend dependencies:

```bash
cd server
pip install -r requirements.txt
```

Apply database migrations:

```bash
python manage.py migrate
```

Create a superuser (for admin access):

```bash
python manage.py createsuperuser
```

### 3. Frontend Setup

Install frontend dependencies:

```bash
cd ../frontend
npm install
```

## 🚀 Running the Application

### Option 1: Run Both Servers Simultaneously (Recommended)

From the project root directory:

```bash
just dev
```

This will start:
- **Backend** at `http://localhost:8000`
- **Frontend** at `http://localhost:5173`

### Option 2: Run Servers Separately

**Terminal 1 - Backend:**
```bash
just backend
# or
cd server && python manage.py runserver
```

**Terminal 2 - Frontend:**
```bash
just frontend
# or
cd frontend && npm run dev
```

### Option 3: With Migrations (First Time)

```bash
just start
```

This applies migrations and then runs both servers.

## 📖 Available Just Commands

```bash
just                    # List all available commands

# Backend
just backend            # Run Django development server
just migrate            # Apply database migrations
just makemigrations     # Create new migrations
just createsuperuser    # Create Django superuser
just shell              # Open Django shell
just test               # Run tests
just reset-db           # Reset database (WARNING: deletes all data)

# Frontend
just frontend           # Run React development server
just frontend-install   # Install npm dependencies
just frontend-build     # Build for production
just frontend-preview   # Preview production build

# Development
just dev                # Run both backend and frontend
just start              # Migrate and run both servers
```

## 🌐 Access Points

Once running, you can access:

- **Frontend UI**: http://localhost:5173
- **Django Admin**: http://localhost:8000/admin
- **API Root**: http://localhost:8000/api/v1/
- **API Docs (Swagger)**: http://localhost:8000/api/docs/
- **API Docs (ReDoc)**: http://localhost:8000/api/redoc/

## 📁 Project Structure

```
trackbills/
├── server/                      # Django backend
│   ├── trackbills/              # Project settings
│   ├── parties/                 # Customers/Suppliers app
│   ├── items/                   # Products/Services app
│   ├── transactions/            # Purchase/Sale transactions
│   ├── manufacturing/           # BOM & Production Orders
│   ├── templates/               # Django templates
│   ├── static/                  # Static files
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/                    # React frontend
│   ├── src/
│   │   ├── components/          # React components
│   │   ├── services/            # API services
│   │   ├── App.jsx              # Main app component
│   │   └── main.jsx             # Entry point
│   ├── package.json
│   └── vite.config.js
│
├── justfile                     # Command runner recipes
└── README.md
```

## 🔌 API Endpoints

### Parties
- `GET /api/v1/parties/` - List all parties
- `POST /api/v1/parties/` - Create a party
- `GET /api/v1/parties/{id}/` - Get party details
- `PUT /api/v1/parties/{id}/` - Update party
- `DELETE /api/v1/parties/{id}/` - Delete party

### Items
- `GET /api/v1/items/` - List all items
- `POST /api/v1/items/` - Create an item
- `GET /api/v1/batches/` - List batches

### Transactions
- `GET /api/v1/transactions/` - List transactions
- `POST /api/v1/transactions/` - Create transaction

### Manufacturing
- `GET /api/v1/boms/` - List Bills of Materials
- `GET /api/v1/production-orders/` - List production orders

For complete API documentation, visit http://localhost:8000/api/docs/ when the server is running.

## 🎨 Frontend Features

The React frontend currently includes:

- **Party Management**
  - List all parties with search
  - Create new parties with validation
  - Edit existing parties
  - Delete parties with confirmation
  - Balance status tracking (To Receive/To Pay)

More features coming soon for Items and Transactions!

## 🧪 Development

### Running Tests

```bash
just test
```

### Database Migrations

When you make model changes:

```bash
just makemigrations
just migrate
```

### Building for Production

Frontend:
```bash
just frontend-build
```

This creates optimized production files in `frontend/dist/`.

## 🐛 Troubleshooting

### CORS Issues

If you get CORS errors, ensure:
1. `django-cors-headers` is installed: `pip install django-cors-headers`
2. Backend is running on port 8000
3. Frontend is running on port 5173

### Database Issues

Reset the database (WARNING: deletes all data):
```bash
just reset-db
```

### Module Not Found Errors

Backend:
```bash
workon trackbills
pip install -r server/requirements.txt
```

Frontend:
```bash
cd frontend
npm install
```

## 📝 License

This project is open source and available under the MIT License.

## 👥 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Contact

For questions or support, please open an issue on GitHub.

---

**Happy Billing! 🎉**
