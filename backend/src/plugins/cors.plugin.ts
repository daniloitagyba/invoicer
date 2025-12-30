import fastifyCors from '@fastify/cors';
import fastifyPlugin from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';

async function corsPluginFn(fastify: FastifyInstance) {
  await fastify.register(fastifyCors, {
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Range', 'X-Content-Range'],
  });
}

export const corsPlugin = fastifyPlugin(corsPluginFn);
