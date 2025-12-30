# Invoicer

A modern, full-stack invoicing application built with React, Fastify, and PostgreSQL.

## Features

- 📊 **Account Management** - Manage multiple business accounts with custom branding
- 👥 **Client Management** - Track clients and their contact information
- 🧾 **Invoice Creation** - Generate professional invoices with itemized services
- 📁 **File Uploads** - Upload and manage company logos
- 🔐 **Authentication** - Secure JWT-based authentication
- 🎨 **Modern UI** - Clean interface built with Ant Design
- 📱 **Responsive** - Works seamlessly on desktop and mobile devices

## Tech Stack

### Frontend
- **React 19** - UI framework
- **Refine** - Admin panel framework
- **Ant Design** - UI component library
- **React Router v7** - Routing
- **TypeScript** - Type safety
- **Vite** - Build tool

### Backend
- **Fastify** - Web framework
- **Prisma** - ORM and database toolkit
- **PostgreSQL** - Database
- **JWT** - Authentication
- **Zod** - Schema validation
- **Pino** - Logging
- **TypeScript** - Type safety

## Prerequisites

- Node.js >= 20.x
- PostgreSQL database
- npm or yarn

## Getting Started

### 1. Clone the Repository

```bash
git clone <repository-url>
cd invoicer
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database credentials and JWT secret

# Run setup (generates Prisma client, runs migrations, seeds database)
npm run setup

# Start development server
npm run dev
```

The backend will start on `http://localhost:3000`

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

The frontend will start on `http://localhost:5173`

### 4. Login

Use the default credentials:
- **Email**: `demo@refine.dev`
- **Password**: `demodemo`

## Project Structure

```
invoicer/
├── backend/                 # Fastify API server
│   ├── prisma/
│   │   ├── schema.prisma   # Database schema
│   │   └── seed.ts         # Database seeding
│   ├── src/
│   │   ├── index.ts        # Server entry point
│   │   ├── plugins/        # Fastify plugins
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic
│   │   ├── schemas/        # Validation schemas
│   │   └── utils/          # Utility functions
│   └── uploads/            # File storage
│
└── frontend/               # React application
    └── src/
        ├── App.tsx         # Main app component
        ├── components/     # Reusable components
        ├── pages/          # Page components
        ├── providers/      # Refine providers
        ├── types/          # TypeScript types
        └── utils/          # Utility functions
```

## Environment Variables

### Backend (.env)

```bash
DATABASE_URL="postgresql://user:password@localhost:5432/invoicer?schema=public"
JWT_SECRET="your-secret-key-change-in-production"
PORT=3000
HOST=0.0.0.0
NODE_ENV=development
```

### Frontend (.env.development)

```bash
NODE_OPTIONS=--no-deprecation --no-warnings
```

## Development

### Backend Commands

```bash
# Development server with auto-reload
npm run dev

# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# Open Prisma Studio (database GUI)
npm run prisma:studio

# Seed database with sample data
npm run prisma:seed

# Build for production
npm run build

# Start production server
npm start
```

### Frontend Commands

```bash
# Development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/local` - Login
- `GET /api/auth/me` - Get current user

### Accounts
- `GET /api/accounts` - List accounts
- `GET /api/accounts/:id` - Get account
- `POST /api/accounts` - Create account
- `PUT /api/accounts/:id` - Update account
- `DELETE /api/accounts/:id` - Delete account

### Clients
- `GET /api/clients` - List clients
- `GET /api/clients/:id` - Get client
- `POST /api/clients` - Create client
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client

### Invoices
- `GET /api/invoices` - List invoices
- `GET /api/invoices/:id` - Get invoice
- `POST /api/invoices` - Create invoice
- `PUT /api/invoices/:id` - Update invoice
- `DELETE /api/invoices/:id` - Delete invoice

### File Upload
- `POST /api/upload` - Upload file

All endpoints (except `/api/auth/local`) require JWT authentication via `Authorization: Bearer <token>` header.

## Database Schema

### Core Models

- **User** - Authentication and user management
- **Account** - Business/company accounts
- **Client** - Customers belonging to accounts
- **Invoice** - Invoice records with line items
- **Media** - File uploads (logos, attachments)

### Relationships

- Account has one logo (Media)
- Account has many clients
- Account has many invoices
- Client has many invoices
- Invoice belongs to an account and a client

## Features Walkthrough

### 1. Managing Accounts

Create and manage multiple business accounts, each with:
- Company information
- Logo upload
- Contact details
- Country and address

### 2. Managing Clients

Add clients to your accounts with:
- Client name and contact person
- Email and phone
- Billing address
- Associated account

### 3. Creating Invoices

Generate invoices with:
- Account and client selection
- Custom invoice number
- Multiple line items (services)
- Unit price, quantity, and discount per item
- Tax calculation
- Automatic total calculation

## Production Deployment

### Backend

1. Set `NODE_ENV=production`
2. Configure production database URL
3. Run `npm run build`
4. Start with `npm start`
5. Ensure PostgreSQL is accessible
6. Set up process manager (PM2, systemd, etc.)

### Frontend

1. Build: `npm run build`
2. Serve the `dist` folder with a static file server
3. Configure environment variables for API URL

## License

ISC

## Support

For issues and questions, please open an issue on the repository.
