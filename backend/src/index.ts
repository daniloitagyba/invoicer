import Fastify from 'fastify';
import { corsPlugin } from './plugins/cors.plugin.js';
import { jwtPlugin } from './plugins/jwt.plugin.js';
import { multipartPlugin } from './plugins/multipart.plugin.js';
import { staticPlugin } from './plugins/static.plugin.js';
import { authRoutes } from './routes/auth.routes.js';
import { accountRoutes } from './routes/account.routes.js';
import { clientRoutes } from './routes/client.routes.js';
import { invoiceRoutes } from './routes/invoice.routes.js';
import { uploadRoutes } from './routes/upload.routes.js';

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';

async function buildServer() {
  const fastify = Fastify({
    logger: process.env.NODE_ENV === 'development' ? {
      transport: {
        target: 'pino-pretty',
        options: {
          translateTime: 'HH:MM:ss',
          ignore: 'pid,hostname',
          colorize: true,
          singleLine: false,
          messageFormat: '{levelLabel} - {msg}',
          errorLikeObjectKeys: ['err', 'error'],
        },
      },
    } : true,
  });

  await fastify.register(corsPlugin);

  fastify.addHook('onSend', async (request, reply) => {
    reply.header('Access-Control-Allow-Origin', request.headers.origin || '*');
    reply.header('Access-Control-Allow-Credentials', 'true');
  });

  await fastify.register(jwtPlugin);
  await fastify.register(multipartPlugin);
  await fastify.register(staticPlugin);

  await fastify.register(authRoutes);
  await fastify.register(accountRoutes);
  await fastify.register(clientRoutes);
  await fastify.register(invoiceRoutes);
  await fastify.register(uploadRoutes);

  fastify.get('/health', async () => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  return fastify;
}

async function start() {
  try {
    const fastify = await buildServer();

    await fastify.listen({ port: PORT, host: HOST });

    fastify.log.info(`Server listening on http://${HOST}:${PORT}`);
  } catch (error) {
    if (error instanceof Error) {
      console.error('Error starting server:', error.message);
    } else {
      console.error('Error starting server:', error);
    }
    process.exit(1);
  }
}

start();
