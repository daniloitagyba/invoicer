import fastifyJwt from '@fastify/jwt';
import fastifyPlugin from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';

async function jwtPluginFn(fastify: FastifyInstance) {
  await fastify.register(fastifyJwt, {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-this-in-production',
  });
}

export const jwtPlugin = fastifyPlugin(jwtPluginFn);
