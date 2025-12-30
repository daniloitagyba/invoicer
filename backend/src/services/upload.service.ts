import { prisma } from '../utils/db.js';
import fs from 'fs/promises';
import path from 'path';
import { pipeline } from 'stream/promises';
import type { MultipartFile } from '@fastify/multipart';
import { logError } from '../utils/logger.js';

const UPLOAD_DIR = './uploads';

export async function uploadFile(file: MultipartFile) {
  const timestamp = Date.now();
  const sanitizedFilename = file.filename.replace(/[^a-zA-Z0-9.-]/g, '_');
  const hash = `${timestamp}_${sanitizedFilename}`;
  const ext = path.extname(file.filename);
  const filename = `${timestamp}_${sanitizedFilename}`;
  const filepath = path.join(UPLOAD_DIR, filename);

  await fs.mkdir(UPLOAD_DIR, { recursive: true });

  await pipeline(file.file, fs.createWriteStream(filepath));

  const stats = await fs.stat(filepath);

  const media = await prisma.media.create({
    data: {
      name: file.filename,
      alternativeText: null,
      caption: null,
      width: null,
      height: null,
      formats: null,
      hash,
      ext,
      mime: file.mimetype,
      size: stats.size / 1024,
      url: `/uploads/${filename}`,
      previewUrl: null,
      provider: 'local',
      provider_metadata: null,
    },
  });

  return formatMedia(media);
}

export async function getMediaById(id: number) {
  const media = await prisma.media.findUnique({
    where: { id },
  });

  if (!media) {
    throw new Error('Media not found');
  }

  return formatMedia(media);
}

export async function deleteMedia(id: number) {
  const media = await prisma.media.findUnique({
    where: { id },
  });

  if (!media) {
    throw new Error('Media not found');
  }

  const filepath = path.join(UPLOAD_DIR, path.basename(media.url));

  try {
    await fs.unlink(filepath);
  } catch (error) {
    logError('File deletion', error);
  }

  await prisma.media.delete({
    where: { id },
  });

  return { id };
}

function formatMedia(media: any) {
  return {
    id: media.id,
    name: media.name,
    alternativeText: media.alternativeText,
    caption: media.caption,
    width: media.width,
    height: media.height,
    formats: media.formats,
    hash: media.hash,
    ext: media.ext,
    mime: media.mime,
    size: media.size,
    url: media.url,
    previewUrl: media.previewUrl,
    provider: media.provider,
    provider_metadata: media.provider_metadata,
    createdAt: media.createdAt.toISOString(),
    updatedAt: media.updatedAt.toISOString(),
  };
}
