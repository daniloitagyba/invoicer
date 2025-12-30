import type { FastifyInstance } from 'fastify';
import { createClientSchema, updateClientSchema } from '../schemas/client.schema.js';
import {
  getClients,
  getClientById,
  createClient,
  updateClient,
  deleteClient,
} from '../services/client.service.js';
import { formatStrapiListResponse, formatStrapiResponse } from '../utils/strapi-response.js';
import { logObject, logError } from '../utils/logger.js';

export async function clientRoutes(fastify: FastifyInstance) {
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

  fastify.get('/api/clients', async (request, reply) => {
    try {
      const query = request.query as any;
      const page = parseInt(query['pagination[page]']) || 1;
      const pageSize = parseInt(query['pagination[pageSize]']) || 10;

      const { data, meta } = await getClients({ page, pageSize });

      return reply.send(formatStrapiListResponse(data, meta));
    } catch (error) {
      return reply.status(500).send({
        error: {
          status: 500,
          name: 'InternalServerError',
          message: error instanceof Error ? error.message : 'Failed to fetch clients',
          details: {},
        },
      });
    }
  });

  fastify.get('/api/clients/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const client = await getClientById(parseInt(id));

      return reply.send(formatStrapiResponse(client));
    } catch (error) {
      return reply.status(404).send({
        error: {
          status: 404,
          name: 'NotFoundError',
          message: error instanceof Error ? error.message : 'Client not found',
          details: {},
        },
      });
    }
  });

  fastify.post('/api/clients', async (request, reply) => {
    try {
      const requestBody = request.body as any;
      logObject('📨 Received client request body', requestBody, 'debug');
      const bodyData = requestBody.data || requestBody;
      logObject('📦 Extracted client body data', bodyData, 'debug');
      const body = createClientSchema.parse(bodyData);
      const client = await createClient(body);

      return reply.status(201).send(formatStrapiResponse(client));
    } catch (error) {
      logError('Client creation', error);
      return reply.status(400).send({
        error: {
          status: 400,
          name: 'ValidationError',
          message: error instanceof Error ? error.message : 'Failed to create client',
          details: {},
        },
      });
    }
  });

  fastify.put('/api/clients/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const requestBody = request.body as any;
      const bodyData = requestBody.data || requestBody;
      const body = updateClientSchema.parse(bodyData);
      const client = await updateClient(parseInt(id), body);

      return reply.send(formatStrapiResponse(client));
    } catch (error) {
      return reply.status(400).send({
        error: {
          status: 400,
          name: 'ValidationError',
          message: error instanceof Error ? error.message : 'Failed to update client',
          details: {},
        },
      });
    }
  });

  fastify.delete('/api/clients/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      await deleteClient(parseInt(id));

      return reply.status(204).send();
    } catch (error) {
      return reply.status(404).send({
        error: {
          status: 404,
          name: 'NotFoundError',
          message: error instanceof Error ? error.message : 'Client not found',
          details: {},
        },
      });
    }
  });
}
