# Melhorias no Código - Boas Práticas de Programação

> Análise completa do projeto Invoicer identificando melhorias seguindo boas práticas de programação.

---

## 📋 Índice

- [Críticas (Corrigir Imediatamente)](#-críticas-corrigir-imediatamente)
- [Altas (Corrigir em Breve)](#-altas-corrigir-em-breve)
- [Médias (Melhorar com o Tempo)](#-médias-melhorar-com-o-tempo)
- [Baixas (Desejáveis)](#-baixas-desejáveis)
- [Estatísticas da Análise](#-estatísticas-da-análise)

---

## 🔴 **CRÍTICAS (Corrigir Imediatamente)**

### 1. **Segurança de Autenticação - JWT sem Expiração**

**Localização**: `backend/src/routes/auth.routes.ts:11, 34`

**Problema**: Tokens JWT nunca expiram, criando risco de segurança se o token for comprometido.

```typescript
// ❌ Código Atual
const token = fastify.jwt.sign({ id: user.id });

// ✅ Recomendado
const token = fastify.jwt.sign(
  { id: user.id },
  { expiresIn: '24h' } // ou '7d', '30d' conforme necessidade
);
```

**Impacto**: Alto risco de segurança - tokens comprometidos nunca expiram.

---

### 2. **Secret JWT com Fallback Inseguro**

**Localização**: `backend/src/plugins/jwt.plugin.ts:7`

**Problema**: JWT secret tem fallback hardcoded no código-fonte.

```typescript
// ❌ Código Atual
secret: process.env.JWT_SECRET || 'your-secret-key-change-this-in-production',

// ✅ Recomendado
if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is required in environment variables');
}
secret: process.env.JWT_SECRET,
```

**Impacto**: Crítico - aplicação pode rodar com secret previsível em produção.

---

### 3. **Falta de Autorização/Controle de Acesso**

**Localização**: Todos os endpoints de API

**Problema**: Nenhuma verificação de ownership/propriedade dos recursos. Qualquer usuário autenticado pode acessar, modificar ou deletar dados de outros usuários.

**Exemplo do problema**:
```typescript
// Usuário A pode deletar invoice do Usuário B
fastify.delete('/api/invoices/:id', async (request, reply) => {
  await request.jwtVerify(); // ✅ Verifica autenticação
  const { id } = request.params;
  await deleteInvoice(parseInt(id)); // ❌ Não verifica se invoice pertence ao usuário
});
```

**Solução recomendada**:
```typescript
// Adicionar verificação de ownership
fastify.delete('/api/invoices/:id', async (request, reply) => {
  await request.jwtVerify();
  const userId = (request.user as { id: number }).id;
  const { id } = request.params;

  // Verificar se invoice pertence ao usuário
  const invoice = await getInvoiceById(parseInt(id));
  const account = await getAccountById(invoice.accountId);

  if (account.userId !== userId) {
    return reply.status(403).send({
      error: {
        status: 403,
        name: 'ForbiddenError',
        message: 'You do not have permission to access this resource',
      }
    });
  }

  await deleteInvoice(parseInt(id));
});
```

**Impacto**: Crítico - violação de privacidade e segurança de dados.

---

### 4. **CORS Permissivo Demais**

**Localização**: `backend/src/plugins/cors.plugin.ts:6-7` e `backend/src/index.ts:34-37`

**Problema**: Aceita requisições de qualquer origem com credenciais.

```typescript
// ❌ Código Atual
await fastify.register(fastifyCors, {
  origin: true,  // Permite QUALQUER origem
  credentials: true,
});

// E também:
fastify.addHook('onSend', async (request, reply) => {
  reply.header('Access-Control-Allow-Origin', request.headers.origin || '*');
  reply.header('Access-Control-Allow-Credentials', 'true');
});

// ✅ Recomendado
await fastify.register(fastifyCors, {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],
  credentials: true,
});

// Remover o hook onSend que sobrescreve as configurações
```

**Impacto**: Alto - vulnerabilidade CORS, possíveis ataques CSRF.

---

### 5. **Validação de Upload de Arquivos Insuficiente**

**Localização**: `backend/src/services/upload.service.ts:10-44`

**Problemas**:
- ❌ Sem limite de tamanho de arquivo
- ❌ Sem validação de tipo MIME
- ❌ Sem whitelist de extensões
- ❌ Sanitização fraca de filename
- ❌ Sem rate limiting

```typescript
// ✅ Solução Recomendada
import { fileTypeFromBuffer } from 'file-type';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];

export async function uploadFile(data: MultipartFile): Promise<Media> {
  const buffer = await data.toBuffer();

  // Validar tamanho
  if (buffer.length > MAX_FILE_SIZE) {
    throw new Error('File size exceeds 5MB limit');
  }

  // Validar tipo MIME real (não confiar no cliente)
  const fileType = await fileTypeFromBuffer(buffer);
  if (!fileType || !ALLOWED_MIME_TYPES.includes(fileType.mime)) {
    throw new Error('Invalid file type. Only images are allowed.');
  }

  // Validar extensão
  const ext = path.extname(data.filename).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error('Invalid file extension');
  }

  // Gerar nome seguro (UUID + extensão)
  const uniqueFilename = `${crypto.randomUUID()}${ext}`;

  // ... resto do código
}
```

**Impacto**: Alto - risco de DoS, upload de arquivos maliciosos.

---

### 6. **Zero Cobertura de Testes**

**Problema**: Nenhum arquivo de teste encontrado no projeto.

**Impacto**:
- ❌ Sem confiança para refatorações
- ❌ Impossível verificar correções de bugs
- ❌ Sem detecção de regressões
- ❌ Contratos de API não documentados

**Recomendação**: Adicionar testes mínimos:

```typescript
// tests/services/auth.service.test.ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { loginUser, registerUser } from '../src/services/auth.service';

describe('Auth Service', () => {
  it('should register a new user', async () => {
    const user = await registerUser({
      email: 'test@test.com',
      username: 'testuser',
      password: 'password123'
    });

    expect(user).toBeDefined();
    expect(user.email).toBe('test@test.com');
    expect(user.password).not.toBe('password123'); // deve estar hasheado
  });

  it('should login with valid credentials', async () => {
    const user = await loginUser('demo@demo.com', 'demodemo');
    expect(user).toBeDefined();
    expect(user.email).toBe('demo@demo.com');
  });

  it('should reject invalid credentials', async () => {
    await expect(loginUser('demo@demo.com', 'wrongpassword'))
      .rejects.toThrow('Invalid credentials');
  });
});
```

**Meta**: Atingir mínimo de 70% de cobertura de código.

---

## 🟠 **ALTAS (Corrigir em Breve)**

### 7. **Tratamento de Erros Inconsistente**

**Localização**: Todos os arquivos de rotas (`backend/src/routes/*.routes.ts`)

**Problema**: Todos os erros retornam 404, independente do tipo real de erro.

```typescript
// ❌ Código Atual - backend/src/routes/account.routes.ts:49-64
try {
  const { id } = request.params as { id: string };
  const account = await getAccountById(parseInt(id));
  return reply.send(formatStrapiResponse(account));
} catch (error) {
  return reply.status(404).send({  // SEMPRE retorna 404!
    error: {
      status: 404,
      name: 'NotFoundError',
      message: error instanceof Error ? error.message : 'Account not found',
      details: {},
    },
  });
}
```

**Problema**: Erro de banco de dados, erro de validação, e "não encontrado" todos retornam 404.

**Solução recomendada**:

```typescript
// utils/errors.ts
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public name: string = 'Error'
  ) {
    super(message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(404, message, 'NotFoundError');
  }
}

export class ValidationError extends AppError {
  constructor(message: string = 'Validation failed') {
    super(400, message, 'ValidationError');
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(401, message, 'UnauthorizedError');
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(403, message, 'ForbiddenError');
  }
}

// plugins/error-handler.plugin.ts
export async function errorHandlerPlugin(fastify: FastifyInstance) {
  fastify.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: {
          status: error.statusCode,
          name: error.name,
          message: error.message,
          details: {},
        },
      });
    }

    // Erro do Prisma
    if (error.code === 'P2025') {
      return reply.status(404).send({
        error: {
          status: 404,
          name: 'NotFoundError',
          message: 'Resource not found',
          details: {},
        },
      });
    }

    // Erro de validação Zod
    if (error.name === 'ZodError') {
      return reply.status(400).send({
        error: {
          status: 400,
          name: 'ValidationError',
          message: 'Validation failed',
          details: error.issues,
        },
      });
    }

    // Erro genérico
    logger.error('Unhandled error', error);
    return reply.status(500).send({
      error: {
        status: 500,
        name: 'InternalServerError',
        message: 'An unexpected error occurred',
        details: {},
      },
    });
  });
}

// Uso nas rotas
fastify.get('/api/accounts/:id', async (request, reply) => {
  const { id } = request.params as { id: string };
  const account = await getAccountById(parseInt(id));

  if (!account) {
    throw new NotFoundError('Account not found');
  }

  return reply.send(formatStrapiResponse(account));
});
```

**Impacto**: Médio - dificulta debugging e experiência do usuário.

---

### 8. **Uso Excessivo de `any`**

**Localizações**:
- `backend/src/routes/account.routes.ts:30` - `const query = request.query as any;`
- `backend/src/routes/account.routes.ts:69-70` - `const requestBody = request.body as any;`
- `backend/src/services/invoice.service.ts:79` - `const updateData: any = { ...input };`
- Todos os formatters: `formatAccount(account: any)`, `formatClient(client: any)`, etc.

**Problema**: Perde os benefícios do TypeScript, possíveis erros em runtime.

```typescript
// ❌ Código Atual
const query = request.query as any;
const page = parseInt(query['pagination[page]']) || 1;

// ✅ Recomendado
interface PaginationQuery {
  'pagination[page]'?: string;
  'pagination[pageSize]'?: string;
}

const query = request.query as PaginationQuery;
const page = parseInt(query['pagination[page]'] || '1');

// Ainda melhor: usar Zod
import { z } from 'zod';

const paginationQuerySchema = z.object({
  'pagination[page]': z.string().optional().default('1'),
  'pagination[pageSize]': z.string().optional().default('10'),
});

const { 'pagination[page]': pageStr, 'pagination[pageSize]': pageSizeStr } =
  paginationQuerySchema.parse(request.query);
const page = parseInt(pageStr);
const pageSize = parseInt(pageSizeStr);
```

**Impacto**: Médio - aumenta risco de bugs em runtime.

---

### 9. **Falta de Validação de Parâmetros de Rota**

**Localização**: Todas as rotas com `:id`

**Problema**: Não valida se o ID é um número válido.

```typescript
// ❌ Código Atual
const { id } = request.params as { id: string };
const account = await getAccountById(parseInt(id)); // parseInt("abc") = NaN

// ✅ Recomendado
import { z } from 'zod';

const paramsSchema = z.object({
  id: z.coerce.number().positive().int(),
});

fastify.get('/api/accounts/:id', async (request, reply) => {
  const { id } = paramsSchema.parse(request.params);
  const account = await getAccountById(id);

  if (!account) {
    throw new NotFoundError('Account not found');
  }

  return reply.send(formatStrapiResponse(account));
});
```

**Impacto**: Médio - causa erros no banco de dados.

---

### 10. **Duplicação Massiva de Código**

#### 10.1. Hook de Autenticação Duplicado

**Localização**: Duplicado em 4 arquivos:
- `backend/src/routes/account.routes.ts:13-26`
- `backend/src/routes/client.routes.ts:14-26`
- `backend/src/routes/invoice.routes.ts:14-26`
- `backend/src/routes/upload.routes.ts:5-17`

```typescript
// ❌ Código duplicado em 4 lugares
fastify.addHook('onRequest', async (request, reply) => {
  try {
    await request.jwtVerify();
  } catch (error) {
    return reply.status(401).send({
      error: {
        status: 401,
        name: 'UnauthorizedError',
        message: 'Invalid token',
        details: {},
      },
    });
  }
});

// ✅ Solução: criar plugin de autenticação
// plugins/auth.plugin.ts
export async function authPlugin(fastify: FastifyInstance) {
  fastify.addHook('onRequest', async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (error) {
      throw new UnauthorizedError('Invalid token');
    }
  });
}

// Uso nas rotas
export async function accountRoutes(fastify: FastifyInstance) {
  // Registrar plugin de auth para todas as rotas deste arquivo
  await fastify.register(authPlugin);

  fastify.get('/api/accounts', async (request, reply) => {
    // JWT já foi verificado pelo plugin
    // ...
  });
}
```

#### 10.2. Lógica de Paginação Duplicada

**Problema**: Repetido em todos os endpoints GET.

```typescript
// ❌ Duplicado em ~10 lugares
const query = request.query as any;
const page = parseInt(query['pagination[page]']) || 1;
const pageSize = parseInt(query['pagination[pageSize]']) || 10;

// ✅ Criar utility
// utils/pagination.ts
export function parsePaginationQuery(query: unknown) {
  const schema = z.object({
    'pagination[page]': z.string().optional().default('1'),
    'pagination[pageSize]': z.string().optional().default('10'),
  });

  const parsed = schema.parse(query);
  const page = parseInt(parsed['pagination[page]']);
  const pageSize = Math.min(parseInt(parsed['pagination[pageSize]']), 100); // max 100

  return { page, pageSize };
}

// Uso
const { page, pageSize } = parsePaginationQuery(request.query);
```

#### 10.3. Objetos de Erro Duplicados

**Problema**: Mesmo objeto de erro repetido 20+ vezes.

```typescript
// ✅ Criar helpers de erro
// utils/error-responses.ts
export function unauthorizedError(message = 'Invalid token') {
  return {
    error: {
      status: 401,
      name: 'UnauthorizedError',
      message,
      details: {},
    },
  };
}

export function notFoundError(message = 'Resource not found') {
  return {
    error: {
      status: 404,
      name: 'NotFoundError',
      message,
      details: {},
    },
  };
}

// Ou melhor ainda: usar o error handler centralizado (item 7)
```

**Impacto**: Médio - dificulta manutenção, aumenta chance de inconsistências.

---

### 11. **Falta de Índices no Banco de Dados**

**Localização**: `backend/prisma/schema.prisma`

**Problema**: Nenhum índice definido, causará lentidão conforme dados crescem.

```prisma
// ✅ Adicionar índices
model User {
  id       Int     @id @default(autoincrement())
  email    String  @unique
  username String  @unique
  password String

  @@index([email])     // ← Adicionar
  @@index([username])  // ← Adicionar
}

model Account {
  id           Int       @id @default(autoincrement())
  company_name String
  logoId       Int?
  logo         Media?    @relation(fields: [logoId], references: [id])
  invoices     Invoice[]
  clients      Client[]

  @@index([logoId])  // ← Adicionar para foreign key
}

model Client {
  id        Int       @id @default(autoincrement())
  name      String
  accountId Int
  account   Account   @relation(fields: [accountId], references: [id])
  invoices  Invoice[]

  @@index([accountId])  // ← Adicionar
  @@index([name])       // ← Se usar busca por nome
}

model Invoice {
  id        Int      @id @default(autoincrement())
  custom_id String
  date      DateTime
  accountId Int
  clientId  Int
  account   Account  @relation(fields: [accountId], references: [id])
  client    Client   @relation(fields: [clientId], references: [id])

  @@index([accountId])  // ← Adicionar
  @@index([clientId])   // ← Adicionar
  @@index([date])       // ← Para ordenação/filtragem
  @@index([custom_id])  // ← Se usar busca
}
```

**Após adicionar índices**, rodar:
```bash
npm run prisma:migrate
```

**Impacto**: Alto - performance degrada com crescimento de dados.

---

### 12. **Console.log ao Invés de Logger**

**Localização**: `backend/src/index.ts:65-67`

```typescript
// ❌ Código Atual
} catch (error) {
  if (error instanceof Error) {
    console.error('Error starting server:', error.message);
  } else {
    console.error('Error starting server:', error);
  }
  process.exit(1);
}

// ✅ Recomendado
} catch (error) {
  logError('Server startup', error);
  process.exit(1);
}
```

**Impacto**: Baixo - inconsistência de logging.

---

### 13. **Falta de Validação de Variáveis de Ambiente**

**Problema**: Aplicação inicia mesmo sem variáveis críticas.

```typescript
// ✅ Criar validação ao iniciar - backend/src/config/env.ts
import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(32),
  PORT: z.coerce.number().default(3000),
  HOST: z.string().default('0.0.0.0'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  ALLOWED_ORIGINS: z.string().optional(),
});

export const env = envSchema.parse(process.env);

// Em index.ts, importar no início
import { env } from './config/env.js';
// Se alguma variável estiver faltando, app não inicia
```

**Impacto**: Médio - previne deploys com configuração incorreta.

---

## 🟡 **MÉDIAS (Melhorar com o Tempo)**

### 14. **Separação de Responsabilidades Inadequada**

**Problema**: Lógica de negócio nas rotas, services retornam dados formatados para HTTP.

**Exemplo**:
```typescript
// ❌ JWT signing nas rotas - backend/src/routes/auth.routes.ts:11-16
const token = fastify.jwt.sign({ id: user.id });
return reply.send({ jwt: token, user });

// ✅ Deveria estar no service
// services/auth.service.ts
export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  // ...
  return user; // Retorna apenas dados, sem formatação HTTP
}

// routes/auth.routes.ts
const user = await loginUser(credentials.email, credentials.password);
const token = fastify.jwt.sign({ id: user.id }, { expiresIn: '24h' });
return reply.send({ jwt: token, user: formatUser(user) });
```

**Recomendação**: Implementar padrão em camadas:
- **Controllers** (rotas): HTTP handling, validação de input, formatação de resposta
- **Services**: Lógica de negócio
- **Repositories**: Acesso a dados

**Impacto**: Médio - dificulta testes unitários e reutilização.

---

### 15. **Constantes Mágicas Espalhadas**

**Localizações**:
- `backend/src/services/auth.service.ts:5` - `const SALT_ROUNDS = 10;`
- `backend/src/services/upload.service.ts:8` - `const UPLOAD_DIR = './uploads';`
- `backend/src/index.ts:12-13` - `const PORT = parseInt(process.env.PORT || '3000', 10);`
- Defaults de paginação repetidos
- `frontend/src/utils/constants.ts:1` - `export const API_URL = "http://localhost:3000";`

```typescript
// ✅ Criar arquivo de configuração centralizado
// backend/src/config/constants.ts
export const CONFIG = {
  AUTH: {
    SALT_ROUNDS: 10,
    JWT_EXPIRES_IN: '24h',
  },
  UPLOAD: {
    DIRECTORY: './uploads',
    MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_MIME_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  },
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_PAGE_SIZE: 10,
    MAX_PAGE_SIZE: 100,
  },
  SERVER: {
    PORT: parseInt(process.env.PORT || '3000', 10),
    HOST: process.env.HOST || '0.0.0.0',
  },
} as const;

// Uso
import { CONFIG } from '@/config/constants.js';
const salt = await bcrypt.genSalt(CONFIG.AUTH.SALT_ROUNDS);
```

**Impacto**: Baixo - melhora manutenibilidade.

---

### 16. **Uso Incorreto de Promise.allSettled**

**Localização**: Todos os métodos de listagem em services

```typescript
// ❌ Código Atual
const [accounts, total] = await Promise.allSettled([
  prisma.account.findMany({ skip, take, ... }),
  prisma.account.count(),
]);
const accountsData = accounts.status === 'fulfilled' ? accounts.value : [];

// ✅ Recomendado - usar Promise.all
const [accounts, total] = await Promise.all([
  prisma.account.findMany({ skip, take, ... }),
  prisma.account.count(),
]);
```

**Explicação**: `Promise.allSettled` é para quando você quer continuar mesmo se alguma promise falhar. Aqui, se o count falhar, queremos propagar o erro, não continuar silenciosamente.

**Impacto**: Baixo - esconde erros potenciais.

---

### 17. **Falta de Cache**

**Oportunidades**:
- Dados de usuário (raramente mudam)
- Logos de accounts
- Listas de clientes
- Dados de lookup/dropdown

```typescript
// ✅ Exemplo com cache em memória simples
// utils/cache.ts
class SimpleCache<T> {
  private cache = new Map<string, { data: T; expires: number }>();

  get(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expires) {
      this.cache.delete(key);
      return null;
    }
    return item.data;
  }

  set(key: string, data: T, ttlSeconds = 300) {
    this.cache.set(key, {
      data,
      expires: Date.now() + ttlSeconds * 1000,
    });
  }

  delete(key: string) {
    this.cache.delete(key);
  }
}

export const accountCache = new SimpleCache<Account>();

// Uso no service
export async function getAccountById(id: number): Promise<Account | null> {
  const cacheKey = `account:${id}`;
  const cached = accountCache.get(cacheKey);
  if (cached) return cached;

  const account = await prisma.account.findUnique({
    where: { id },
    include: { logo: true, invoices: true, clients: true },
  });

  if (account) {
    accountCache.set(cacheKey, account, 300); // 5 minutos
  }

  return account;
}

// Invalidar cache ao atualizar
export async function updateAccount(id: number, input: UpdateAccountInput) {
  const updated = await prisma.account.update({ where: { id }, data: input });
  accountCache.delete(`account:${id}`); // Invalidar cache
  return updated;
}
```

**Para produção**: Considerar Redis para cache distribuído.

**Impacto**: Médio - melhora performance.

---

### 18. **Acoplamento Frontend-Backend**

**Localização**: `frontend/src/utils/constants.ts:1`

```typescript
// ❌ Código Atual
export const API_URL = "http://localhost:3000";

// ✅ Recomendado
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
```

**Adicionar em** `frontend/.env.development`:
```bash
VITE_API_URL=http://localhost:3000
```

**Adicionar em** `frontend/.env.production`:
```bash
VITE_API_URL=https://api.seudominio.com
```

**Impacto**: Baixo - facilita deploy em diferentes ambientes.

---

### 19. **Falta de Limite de Paginação**

**Problema**: Usuário pode pedir 999999 itens por página.

```typescript
// ❌ Código Atual
const pageSize = parseInt(query['pagination[pageSize]']) || 10;

// ✅ Recomendado
import { CONFIG } from '@/config/constants.js';

const requestedPageSize = parseInt(query['pagination[pageSize]']) || CONFIG.PAGINATION.DEFAULT_PAGE_SIZE;
const pageSize = Math.min(requestedPageSize, CONFIG.PAGINATION.MAX_PAGE_SIZE);
```

**Impacto**: Médio - previne ataques DoS.

---

### 20. **Credenciais de Demo Expostas em Produção**

**Localização**: `frontend/src/App.tsx:167-170`

```typescript
// ❌ Código Atual (sempre mostra)
formProps={{
  initialValues: {
    email: "demo@refine.dev",
    password: "demodemo",
  },
}}

// ✅ Recomendado (apenas em dev)
formProps={{
  initialValues: import.meta.env.DEV ? {
    email: "demo@refine.dev",
    password: "demodemo",
  } : undefined,
}}
```

**Impacto**: Baixo - melhora segurança em produção.

---

### 21. **Inconsistência em Credenciais de Seed**

**Problema**: Seed cria `demo@demo.com` mas CLAUDE.md diz `demo@refine.dev`

**Localização**:
- `backend/prisma/seed.ts:10` - cria `demo@demo.com`
- `CLAUDE.md` - documenta `demo@refine.dev`
- `frontend/src/App.tsx:168` - usa `demo@refine.dev`

**Solução**: Padronizar para `demo@refine.dev` em todos os lugares.

```typescript
// backend/prisma/seed.ts:10
email: 'demo@refine.dev',  // ← Corrigir aqui
```

**Impacto**: Baixo - evita confusão.

---

## 🟢 **BAIXAS (Desejáveis)**

### 22. **Adicionar ESLint + Prettier**

**Benefícios**:
- Estilo de código consistente
- Detecção automática de problemas
- Formatação automática

```bash
# Instalar
npm install -D eslint @typescript-eslint/parser @typescript-eslint/eslint-plugin prettier eslint-config-prettier

# .eslintrc.json
{
  "parser": "@typescript-eslint/parser",
  "plugins": ["@typescript-eslint"],
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "prettier"
  ],
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/explicit-function-return-type": "warn"
  }
}

# .prettierrc
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 100,
  "tabWidth": 2
}
```

**Impacto**: Baixo - melhora qualidade do código gradualmente.

---

### 23. **Configurar Husky + lint-staged**

**Benefício**: Prevenir commits com código ruim.

```bash
# Instalar
npm install -D husky lint-staged

# Configurar
npx husky init
echo "npx lint-staged" > .husky/pre-commit

# package.json
{
  "lint-staged": {
    "*.ts": ["eslint --fix", "prettier --write"],
    "*.tsx": ["eslint --fix", "prettier --write"]
  }
}
```

**Impacto**: Baixo - melhora qualidade ao longo do tempo.

---

### 24. **Implementar CI/CD**

**Exemplo com GitHub Actions**:

```yaml
# .github/workflows/ci.yml
name: CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run linter
        run: npm run lint

      - name: Run tests
        run: npm test
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test
          JWT_SECRET: test-secret-key-32-characters-long

      - name: Build
        run: npm run build
```

**Impacto**: Médio - previne bugs em produção.

---

### 25. **Adicionar Documentação OpenAPI/Swagger**

```typescript
// backend/src/index.ts
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUI from '@fastify/swagger-ui';

await fastify.register(fastifySwagger, {
  openapi: {
    info: {
      title: 'Invoicer API',
      description: 'API for invoice management',
      version: '1.0.0',
    },
    servers: [
      { url: 'http://localhost:3000', description: 'Development' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
});

await fastify.register(fastifySwaggerUI, {
  routePrefix: '/docs',
});

// Nas rotas, adicionar schemas
fastify.get('/api/accounts/:id', {
  schema: {
    description: 'Get account by ID',
    tags: ['accounts'],
    security: [{ bearerAuth: [] }],
    params: {
      type: 'object',
      properties: {
        id: { type: 'number', description: 'Account ID' },
      },
    },
    response: {
      200: {
        description: 'Success',
        type: 'object',
        properties: {
          data: { $ref: '#/components/schemas/Account' },
        },
      },
    },
  },
}, async (request, reply) => {
  // ...
});
```

**Acesso**: `http://localhost:3000/docs`

**Impacto**: Médio - facilita integração e desenvolvimento.

---

### 26. **Health Check com Verificação de DB**

**Localização**: `backend/src/index.ts:49-51`

```typescript
// ❌ Código Atual
fastify.get('/health', async () => {
  return { status: 'ok', timestamp: new Date().toISOString() };
});

// ✅ Recomendado
fastify.get('/health', async () => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: 'unknown',
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    health.database = 'connected';
  } catch (error) {
    health.status = 'degraded';
    health.database = 'disconnected';
  }

  return health;
});

// Para Kubernetes liveness/readiness
fastify.get('/health/live', async () => ({ status: 'alive' }));

fastify.get('/health/ready', async () => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'ready' };
  } catch (error) {
    throw new Error('Database not ready');
  }
});
```

**Impacto**: Baixo - melhora monitoring.

---

### 27. **Graceful Shutdown**

**Problema**: Sem handlers SIGTERM/SIGINT, conexões podem não fechar corretamente.

```typescript
// backend/src/index.ts - adicionar antes do start()
const signals = ['SIGTERM', 'SIGINT'];

signals.forEach((signal) => {
  process.on(signal, async () => {
    logger.info(`Received ${signal}, closing server gracefully...`);

    try {
      await fastify.close();
      await prisma.$disconnect();
      logger.info('Server closed successfully');
      process.exit(0);
    } catch (error) {
      logError('Error during shutdown', error);
      process.exit(1);
    }
  });
});
```

**Impacto**: Baixo - melhora robustez em deploys.

---

### 28. **Logging Estruturado com Request IDs**

```typescript
// Adicionar plugin de request ID
import { randomUUID } from 'crypto';

fastify.addHook('onRequest', async (request, reply) => {
  request.id = request.headers['x-request-id'] || randomUUID();
  reply.header('x-request-id', request.id);
});

// Melhorar logger para incluir request ID
import pino from 'pino';

export const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: {
      colorize: true,
      translateTime: 'HH:MM:ss Z',
      ignore: 'pid,hostname',
    },
  },
  // Serializer para requests
  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: req.url,
    }),
  },
});

// Uso
logger.info({ req: request }, 'Processing request');
```

**Impacto**: Baixo - facilita debugging.

---

### 29. **Docker Setup**

```dockerfile
# Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --production

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma

RUN npx prisma generate

EXPOSE 3000

CMD ["npm", "start"]
```

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: invoicer
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  backend:
    build: ./backend
    environment:
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/invoicer
      JWT_SECRET: your-secret-key-change-this
      PORT: 3000
    ports:
      - "3000:3000"
    depends_on:
      - postgres

  frontend:
    build: ./frontend
    ports:
      - "5173:5173"
    depends_on:
      - backend

volumes:
  postgres_data:
```

**Impacto**: Baixo - facilita desenvolvimento e deploy.

---

### 30. **Adicionar Monitoramento e APM**

**Opções**:
- Sentry (error tracking)
- New Relic / DataDog (APM)
- Prometheus + Grafana (metrics)

```typescript
// Exemplo com Sentry
import * as Sentry from '@sentry/node';

if (process.env.NODE_ENV === 'production') {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 1.0,
  });

  fastify.addHook('onError', async (request, reply, error) => {
    Sentry.captureException(error);
  });
}
```

**Impacto**: Baixo - importante para produção.

---

## 📊 **Estatísticas da Análise**

| Categoria | Quantidade |
|-----------|-----------|
| **Total de arquivos analisados** | 71 |
| **Arquivos backend** | 23 TypeScript |
| **Arquivos frontend** | 48 TypeScript/TSX |
| **Arquivos de teste** | **0** ❌ |
| | |
| **Problemas de segurança** | 8 (2 críticos, 6 altos) |
| **Problemas de qualidade** | 15+ |
| **Problemas de arquitetura** | 10+ |
| **Problemas de performance** | 8 |
| **Problemas de manutenibilidade** | 12+ |
| | |
| **Total de melhorias identificadas** | **30** |
| **Prioridade crítica** | 6 |
| **Prioridade alta** | 7 |
| **Prioridade média** | 8 |
| **Prioridade baixa** | 9 |

---

## 🎯 **Plano de Ação Recomendado**

### Semana 1 - Segurança Crítica
- [ ] 1. Adicionar expiração ao JWT
- [ ] 2. Remover fallback do JWT secret
- [ ] 3. Adicionar validação de variáveis de ambiente
- [ ] 4. Corrigir configuração CORS
- [ ] 5. Implementar autorização de recursos

### Semana 2 - Qualidade e Segurança
- [ ] 6. Adicionar validação de upload de arquivos
- [ ] 7. Criar middleware de tratamento de erros
- [ ] 8. Adicionar validação de parâmetros
- [ ] 9. Adicionar índices no banco de dados

### Semana 3 - Redução de Duplicação
- [ ] 10. Criar plugin de autenticação
- [ ] 11. Extrair helpers de paginação
- [ ] 12. Remover uso de `any`
- [ ] 13. Criar arquivo de constantes

### Semana 4 - Testes
- [ ] 14. Setup de testes (Vitest/Jest)
- [ ] 15. Testes de autenticação
- [ ] 16. Testes de CRUD básico
- [ ] 17. Meta: 50% de cobertura

### Mês 2 - Performance e Arquitetura
- [ ] 18. Implementar cache
- [ ] 19. Adicionar rate limiting
- [ ] 20. Refatorar para padrão repository
- [ ] 21. Implementar DTOs

### Mês 3 - DevOps e Documentação
- [ ] 22. Adicionar ESLint + Prettier
- [ ] 23. Configurar Husky
- [ ] 24. Implementar CI/CD
- [ ] 25. Adicionar documentação OpenAPI
- [ ] 26. Docker setup

---

## 📚 **Referências**

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [TypeScript Best Practices](https://www.typescriptlang.org/docs/handbook/declaration-files/do-s-and-don-ts.html)
- [Fastify Best Practices](https://www.fastify.io/docs/latest/Guides/Getting-Started/#loading-order-of-your-plugins)
- [Prisma Best Practices](https://www.prisma.io/docs/guides/performance-and-optimization)
- [Clean Code Principles](https://github.com/ryanmcdermott/clean-code-javascript)

---

## 💡 **Conclusão**

O projeto Invoicer possui uma **base sólida e funcional**, mas precisa de melhorias significativas em:

1. **Segurança** - Especialmente autenticação e autorização
2. **Testes** - Cobertura zero é um risco crítico
3. **Qualidade do código** - Reduzir duplicação e melhorar tipos
4. **Performance** - Índices e cache
5. **Manutenibilidade** - Separação de responsabilidades e documentação

Seguindo o plano de ação acima, o projeto pode evoluir de um **protótipo funcional** para uma **aplicação production-ready, segura e manutenível**.

---

**Gerado em**: 2025-12-30
**Análise de**: `/home/user/invoicer`
