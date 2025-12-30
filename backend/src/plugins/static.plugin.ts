import fastifyStatic from '@fastify/static';
import type { FastifyInstance } from 'fastify';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function staticPlugin(fastify: FastifyInstance) {
  await fastify.register(fastifyStatic, {
    root: path.join(__dirname, '../../uploads'),
    prefix: '/uploads/',
  });
}
