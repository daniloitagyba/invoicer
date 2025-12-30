import type { FastifyInstance } from 'fastify';
import { loginSchema, registerSchema } from '../schemas/auth.schema.js';
import { login, register, getUserById } from '../services/auth.service.js';

export async function authRoutes(fastify: FastifyInstance) {
  fastify.post('/api/auth/local', async (request, reply) => {
    try {
      const body = loginSchema.parse(request.body);
      const user = await login(body);

      const token = fastify.jwt.sign({ id: user.id });

      return reply.send({
        jwt: token,
        user,
      });
    } catch (error) {
      return reply.status(400).send({
        error: {
          status: 400,
          name: 'ValidationError',
          message: error instanceof Error ? error.message : 'Login failed',
          details: {},
        },
      });
    }
  });

  fastify.post('/api/auth/local/register', async (request, reply) => {
    try {
      const body = registerSchema.parse(request.body);
      const user = await register(body);

      const token = fastify.jwt.sign({ id: user.id });

      return reply.send({
        jwt: token,
        user,
      });
    } catch (error) {
      return reply.status(400).send({
        error: {
          status: 400,
          name: 'ValidationError',
          message: error instanceof Error ? error.message : 'Registration failed',
          details: {},
        },
      });
    }
  });

  fastify.get('/api/users/me', async (request, reply) => {
    try {
      await request.jwtVerify();
      const userId = (request.user as { id: number }).id;

      const user = await getUserById(userId);

      if (!user) {
        return reply.status(401).send({
          error: {
            status: 401,
            name: 'UnauthorizedError',
            message: 'Invalid token',
            details: {},
          },
        });
      }

      return reply.send(user);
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
}
