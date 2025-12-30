import type { FastifyInstance } from 'fastify';
import { createAccountSchema, updateAccountSchema } from '../schemas/account.schema.js';
import {
  getAccounts,
  getAccountById,
  createAccount,
  updateAccount,
  deleteAccount,
} from '../services/account.service.js';
import { formatStrapiListResponse, formatStrapiResponse } from '../utils/strapi-response.js';

export async function accountRoutes(fastify: FastifyInstance) {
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

  fastify.get('/api/accounts', async (request, reply) => {
    try {
      const query = request.query as any;
      const page = parseInt(query['pagination[page]']) || 1;
      const pageSize = parseInt(query['pagination[pageSize]']) || 10;

      const { data, meta } = await getAccounts({ page, pageSize });

      return reply.send(formatStrapiListResponse(data, meta));
    } catch (error) {
      return reply.status(500).send({
        error: {
          status: 500,
          name: 'InternalServerError',
          message: error instanceof Error ? error.message : 'Failed to fetch accounts',
          details: {},
        },
      });
    }
  });

  fastify.get('/api/accounts/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const account = await getAccountById(parseInt(id));

      return reply.send(formatStrapiResponse(account));
    } catch (error) {
      return reply.status(404).send({
        error: {
          status: 404,
          name: 'NotFoundError',
          message: error instanceof Error ? error.message : 'Account not found',
          details: {},
        },
      });
    }
  });

  fastify.post('/api/accounts', async (request, reply) => {
    try {
      const requestBody = request.body as any;
      const bodyData = requestBody.data || requestBody;
      const body = createAccountSchema.parse(bodyData);
      const account = await createAccount(body);

      return reply.status(201).send(formatStrapiResponse(account));
    } catch (error) {
      return reply.status(400).send({
        error: {
          status: 400,
          name: 'ValidationError',
          message: error instanceof Error ? error.message : 'Failed to create account',
          details: {},
        },
      });
    }
  });

  fastify.put('/api/accounts/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const requestBody = request.body as any;
      const bodyData = requestBody.data || requestBody;
      const body = updateAccountSchema.parse(bodyData);
      const account = await updateAccount(parseInt(id), body);

      return reply.send(formatStrapiResponse(account));
    } catch (error) {
      return reply.status(400).send({
        error: {
          status: 400,
          name: 'ValidationError',
          message: error instanceof Error ? error.message : 'Failed to update account',
          details: {},
        },
      });
    }
  });

  fastify.delete('/api/accounts/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      await deleteAccount(parseInt(id));

      return reply.status(204).send();
    } catch (error) {
      return reply.status(404).send({
        error: {
          status: 404,
          name: 'NotFoundError',
          message: error instanceof Error ? error.message : 'Account not found',
          details: {},
        },
      });
    }
  });
}
