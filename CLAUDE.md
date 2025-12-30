# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a full-stack invoicing application with a **monorepo structure** containing:
- **Frontend**: Refine + React + Ant Design + Vite
- **Backend**: Fastify + Prisma + PostgreSQL

The backend mimics a **Strapi v4 API** structure for compatibility with Refine's Strapi data provider, but it's built from scratch with Fastify.

## Repository Structure

```
/invoicer
├── backend/          # Fastify API server
│   ├── src/
│   │   ├── index.ts           # Server entry point
│   │   ├── plugins/           # Fastify plugins (CORS, JWT, multipart, static)
│   │   ├── routes/            # API routes (auth, account, client, invoice, upload)
│   │   ├── services/          # Business logic
│   │   ├── schemas/           # Zod validation schemas
│   │   └── utils/             # Utilities (logger, pagination, strapi-response)
│   ├── prisma/
│   │   ├── schema.prisma      # Database schema
│   │   └── seed.ts            # Database seeding
│   └── uploads/               # File upload storage
└── frontend/         # Refine React app
    └── src/
        ├── App.tsx            # Main app component with routing
        ├── components/        # Reusable UI components
        ├── pages/             # Page components (accounts, clients, invoices)
        ├── providers/         # Refine providers (auth, data, config)
        ├── types/             # TypeScript type definitions
        └── utils/             # Utility functions
```

## Development Commands

### Backend (from `/backend`)

```bash
# First-time setup (install deps, generate Prisma client, run migrations, seed DB)
npm run setup

# Development server (auto-reload with tsx watch)
npm run dev

# Database operations
npm run prisma:generate     # Generate Prisma client
npm run prisma:migrate      # Run migrations
npm run prisma:studio       # Open Prisma Studio GUI
npm run prisma:seed         # Seed database

# Production
npm run build              # Compile TypeScript
npm start                  # Run compiled JS
```

### Frontend (from `/frontend`)

```bash
# Development server (Vite + Refine CLI)
npm run dev

# Production
npm run build              # TypeScript compile + Refine build
npm start                  # Start production server
```

## Architecture Deep Dive

### Backend: Strapi-Compatible API Structure

**Why Strapi-compatible?** The frontend uses `@refinedev/strapi-v4` data provider, which expects responses in Strapi v4 format. The backend is NOT Strapi—it's a custom Fastify API that mimics Strapi's response structure.

#### Response Format Functions (`src/utils/strapi-response.ts`)

All routes return data wrapped in these formatters:

```typescript
// Single resource: { data: T, meta: {} }
formatStrapiResponse(data)

// List of resources: { data: T[], meta: { pagination: {...} } }
formatStrapiListResponse(data, paginationMeta)
```

**Critical**: When adding new routes, always wrap responses using these functions.

#### Authentication Flow

1. **Login**: `POST /api/auth/local` → returns `{ jwt, user }`
2. **JWT Storage**: Frontend stores JWT in localStorage
3. **Protected Routes**: All API routes (except auth) verify JWT via `request.jwtVerify()`
4. **JWT Secret**: Set in `.env` as `JWT_SECRET`

#### Database Models (Prisma)

Core entities with relationships:
- **User**: Authentication
- **Account**: Company/business (has logo, owns invoices & clients)
- **Client**: Customer (belongs to account, has invoices)
- **Invoice**: Invoice document (belongs to account & client, has services as JSON)
- **Media**: File uploads (used for account logos)

**Key Relationships**:
- Account → Logo (Media, optional)
- Account → Invoices (one-to-many)
- Account → Clients (one-to-many)
- Client → Invoices (one-to-many)
- Invoice → Services (stored as JSON, not relational)

### Frontend: Refine Framework Patterns

#### Refine Resource Configuration

Resources are defined in `App.tsx` and map to backend endpoints:

```typescript
resources={[
  { name: "accounts", list: "/accounts", create: "/accounts/new", edit: "/accounts/:id/edit" },
  { name: "clients", ... },
  { name: "invoices", ... }
]}
```

**Resource name** = API endpoint path (e.g., `accounts` → `/api/accounts`)

#### Custom Components Pattern

**Editable Form Items**: The app uses custom form components in `/components/form/`:
- `FormItemEditableText` - Inline editable text field
- `FormItemEditableInputText` - Inline editable input
- `FormItemEditableSelect` - Inline editable select dropdown

These components handle both display and edit modes, commonly used in edit pages.

#### useSelect Hook Configuration

**Important**: All `useSelect` hooks MUST include `onSearch` to prevent form warnings:

```typescript
const { selectProps } = useSelect({
  resource: "accounts",
  optionLabel: "company_name",
  optionValue: "id",
  onSearch: (value) => [
    {
      field: "company_name",
      operator: "contains",
      value,
    },
  ],
  pagination: { mode: "server" },
});
```

Without `onSearch`, Refine creates an internal form instance that triggers warnings.

### Logging System (Backend)

The backend uses **Pino** with colored output in development:

```typescript
import { logger, logObject, logError } from '@/utils/logger.js';

logger.info('Message');
logObject('Label', objectData, 'info');  // Pretty-prints with indentation
logError('Context', error);              // Logs with stack traces
```

- Development: Colored logs via `pino-pretty` with timestamps
- Production: JSON logs for structured logging

## Environment Configuration

### Backend `.env`

Required variables:
```bash
DATABASE_URL="postgresql://user:password@localhost:5432/invoicer?schema=public"
JWT_SECRET="your-secret-key"
PORT=3000
HOST=0.0.0.0
NODE_ENV=development
```

### Frontend `.env.development`

```bash
NODE_OPTIONS=--no-deprecation --no-warnings
```

This suppresses deprecation warnings from deep dependencies and EventEmitter warnings from DevtoolsProvider.

## Common Patterns & Conventions

### Adding a New Resource

1. **Backend**:
   - Create Prisma model in `schema.prisma`
   - Run `npm run prisma:migrate`
   - Create Zod schema in `src/schemas/`
   - Create service in `src/services/` with CRUD operations
   - Create route in `src/routes/` with JWT verification
   - Register route in `src/index.ts`
   - **Remember**: Wrap responses with `formatStrapiResponse()` or `formatStrapiListResponse()`

2. **Frontend**:
   - Add TypeScript type in `src/types/`
   - Add resource to `App.tsx` resources array
   - Create page components in `src/pages/[resource]/`
   - Create `list.tsx`, `create.tsx`, `edit.tsx`/`show.tsx` as needed

### File Upload Pattern

Backend stores files in `/uploads` directory. Upload flow:
1. Frontend: Use `FormItemUploadLogo` component
2. Backend: `POST /api/upload` → creates Media record + saves file
3. Frontend: Receives `{ id, url }` → stores Media ID in relation

### Pagination

Backend implements cursor-based pagination via `src/utils/pagination.ts`:
- Query params: `pagination[page]`, `pagination[pageSize]`
- Returns: `{ data: [], meta: { pagination: { page, pageSize, pageCount, total } } }`

## Known Issues & Workarounds

### DevtoolsProvider in Production

The `DevtoolsProvider` is conditionally rendered only in development mode to prevent WebSocket memory leaks in production.

### React 19 Compatibility

Using `@ant-design/v5-patch-for-react-19` for Ant Design v5 compatibility with React 19.

### TypeScript ES Modules

Both frontend and backend use `"type": "module"` in package.json. Import statements must include `.js` extension even for `.ts` files:

```typescript
import { formatStrapiResponse } from './strapi-response.js';  // ✅ Correct
import { formatStrapiResponse } from './strapi-response';     // ❌ Wrong
```

## Testing Credentials

Default seeded user (from `prisma/seed.ts`):
- Email: `demo@refine.dev`
- Password: `demodemo`
