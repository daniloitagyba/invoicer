import type { FastifyInstance } from 'fastify';
import { uploadFile, deleteMedia } from '../services/upload.service.js';

export async function uploadRoutes(fastify: FastifyInstance) {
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

  fastify.post('/api/upload', async (request, reply) => {
    try {
      const data = await request.file();

      if (!data) {
        return reply.status(400).send({
          error: {
            status: 400,
            name: 'ValidationError',
            message: 'No file uploaded',
            details: {},
          },
        });
      }

      const media = await uploadFile(data);

      return reply.send([media]);
    } catch (error) {
      return reply.status(500).send({
        error: {
          status: 500,
          name: 'InternalServerError',
          message: error instanceof Error ? error.message : 'Failed to upload file',
          details: {},
        },
      });
    }
  });

  fastify.delete('/api/upload/files/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      await deleteMedia(parseInt(id));

      return reply.status(204).send();
    } catch (error) {
      return reply.status(404).send({
        error: {
          status: 404,
          name: 'NotFoundError',
          message: error instanceof Error ? error.message : 'Media not found',
          details: {},
        },
      });
    }
  });
}
