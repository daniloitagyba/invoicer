import type { FastifyInstance } from 'fastify';
import { createInvoiceSchema, updateInvoiceSchema } from '../schemas/invoice.schema.js';
import {
  getInvoices,
  getInvoiceById,
  createInvoice,
  updateInvoice,
  deleteInvoice,
} from '../services/invoice.service.js';
import { formatStrapiListResponse, formatStrapiResponse } from '../utils/strapi-response.js';
import { logObject, logError } from '../utils/logger.js';

export async function invoiceRoutes(fastify: FastifyInstance) {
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

  fastify.get('/api/invoices', async (request, reply) => {
    try {
      const query = request.query as any;
      const page = parseInt(query['pagination[page]']) || 1;
      const pageSize = parseInt(query['pagination[pageSize]']) || 10;

      const { data, meta } = await getInvoices({ page, pageSize });

      return reply.send(formatStrapiListResponse(data, meta));
    } catch (error) {
      return reply.status(500).send({
        error: {
          status: 500,
          name: 'InternalServerError',
          message: error instanceof Error ? error.message : 'Failed to fetch invoices',
          details: {},
        },
      });
    }
  });

  fastify.get('/api/invoices/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const invoice = await getInvoiceById(parseInt(id));

      return reply.send(formatStrapiResponse(invoice));
    } catch (error) {
      return reply.status(404).send({
        error: {
          status: 404,
          name: 'NotFoundError',
          message: error instanceof Error ? error.message : 'Invoice not found',
          details: {},
        },
      });
    }
  });

  fastify.post('/api/invoices', async (request, reply) => {
    try {
      const requestBody = request.body as any;
      logObject('📨 Received invoice request body', requestBody, 'debug');
      const bodyData = requestBody.data || requestBody;
      logObject('📦 Extracted invoice body data', bodyData, 'debug');
      const body = createInvoiceSchema.parse(bodyData);
      const invoice = await createInvoice(body);

      return reply.status(201).send(formatStrapiResponse(invoice));
    } catch (error) {
      logError('Invoice creation', error);
      return reply.status(400).send({
        error: {
          status: 400,
          name: 'ValidationError',
          message: error instanceof Error ? error.message : 'Failed to create invoice',
          details: {},
        },
      });
    }
  });

  fastify.put('/api/invoices/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const requestBody = request.body as any;
      const bodyData = requestBody.data || requestBody;
      const body = updateInvoiceSchema.parse(bodyData);
      const invoice = await updateInvoice(parseInt(id), body);

      return reply.send(formatStrapiResponse(invoice));
    } catch (error) {
      return reply.status(400).send({
        error: {
          status: 400,
          name: 'ValidationError',
          message: error instanceof Error ? error.message : 'Failed to update invoice',
          details: {},
        },
      });
    }
  });

  fastify.delete('/api/invoices/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      await deleteInvoice(parseInt(id));

      return reply.status(204).send();
    } catch (error) {
      return reply.status(404).send({
        error: {
          status: 404,
          name: 'NotFoundError',
          message: error instanceof Error ? error.message : 'Invoice not found',
          details: {},
        },
      });
    }
  });
}
