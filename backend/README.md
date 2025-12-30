# Invoicer Backend

Backend API for the Invoicer application built with Node.js, TypeScript, Fastify, Prisma, and PostgreSQL.

## Technologies

- **Node.js 22 LTS** - Runtime environment
- **TypeScript** - Type-safe JavaScript
- **Fastify** - Fast and low overhead web framework
- **Prisma** - Next-generation ORM
- **PostgreSQL** - Relational database
- **Zod** - Schema validation
- **JWT** - Authentication

## Features

- User authentication with JWT
- CRUD operations for accounts, clients, and invoices
- File upload support for account logos
- Strapi v4-compatible API structure
- Full TypeScript support with ES Modules

## Prerequisites

- Node.js 22 or higher
- PostgreSQL database
- npm or yarn

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

3. Update the `.env` file with your database credentials and JWT secret.

4. Generate Prisma client:

```bash
npm run prisma:generate
```

5. Run database migrations:

```bash
npm run prisma:migrate
```

6. Seed the database with a default user:

```bash
npx tsx prisma/seed.ts
```

This will create a user with:
- Email: `demo@demo.com`
- Password: `password123`

## Development

Run the development server:

```bash
npm run dev
```

The API will be available at `http://localhost:3000`.

## Production

Build the project:

```bash
npm run build
```

Start the production server:

```bash
npm start
```

## API Endpoints

### Authentication

- `POST /api/auth/local` - Login
- `POST /api/auth/local/register` - Register
- `GET /api/users/me` - Get current user

### Accounts

- `GET /api/accounts` - List accounts
- `GET /api/accounts/:id` - Get account by ID
- `POST /api/accounts` - Create account
- `PUT /api/accounts/:id` - Update account
- `DELETE /api/accounts/:id` - Delete account

### Clients

- `GET /api/clients` - List clients
- `GET /api/clients/:id` - Get client by ID
- `POST /api/clients` - Create client
- `PUT /api/clients/:id` - Update client
- `DELETE /api/clients/:id` - Delete client

### Invoices

- `GET /api/invoices` - List invoices
- `GET /api/invoices/:id` - Get invoice by ID
- `POST /api/invoices` - Create invoice
- `PUT /api/invoices/:id` - Update invoice
- `DELETE /api/invoices/:id` - Delete invoice

### Upload

- `POST /api/upload` - Upload file
- `DELETE /api/upload/files/:id` - Delete file

### Health Check

- `GET /health` - Health check endpoint

## Database Management

Open Prisma Studio to manage your database:

```bash
npm run prisma:studio
```

## Project Structure

```
backend/
├── prisma/
│   ├── schema.prisma       # Database schema
│   └── seed.ts            # Database seed script
├── src/
│   ├── plugins/           # Fastify plugins
│   ├── routes/            # API routes
│   ├── schemas/           # Zod validation schemas
│   ├── services/          # Business logic
│   ├── utils/             # Utility functions
│   └── index.ts           # Application entry point
├── uploads/               # Uploaded files
├── .env                   # Environment variables
├── .env.example          # Environment variables template
├── package.json          # Dependencies and scripts
└── tsconfig.json         # TypeScript configuration
```

## Environment Variables

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT signing
- `PORT` - Server port (default: 3000)
- `HOST` - Server host (default: 0.0.0.0)
- `NODE_ENV` - Environment (development/production)
