import { prisma } from '../utils/db.js';
import { getPaginationParams, createPaginationMeta } from '../utils/pagination.js';
import type { CreateClientInput, UpdateClientInput } from '../schemas/client.schema.js';
import type { PaginationParams } from '../utils/pagination.js';

export async function getClients(paginationParams: PaginationParams) {
  const { skip, take, page, pageSize } = getPaginationParams(paginationParams);

  const [clients, total] = await Promise.allSettled([
    prisma.client.findMany({
      skip,
      take,
      include: {
        account: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    }),
    prisma.client.count(),
  ]);

  const clientsData = clients.status === 'fulfilled' ? clients.value : [];
  const totalCount = total.status === 'fulfilled' ? total.value : 0;

  const formattedClients = clientsData.map(formatClient);
  const meta = createPaginationMeta(totalCount, page, pageSize);

  return { data: formattedClients, meta };
}

export async function getClientById(id: number) {
  const client = await prisma.client.findUnique({
    where: { id },
    include: {
      account: true,
      invoices: true,
    },
  });

  if (!client) {
    throw new Error('Client not found');
  }

  return formatClient(client);
}

export async function createClient(input: CreateClientInput) {
  const client = await prisma.client.create({
    data: input,
    include: {
      account: true,
    },
  });

  return formatClient(client);
}

export async function updateClient(id: number, input: UpdateClientInput) {
  const client = await prisma.client.update({
    where: { id },
    data: input,
    include: {
      account: true,
    },
  });

  return formatClient(client);
}

export async function deleteClient(id: number) {
  await prisma.client.delete({
    where: { id },
  });

  return { id };
}

function formatClient(client: any) {
  return {
    id: client.id,
    name: client.name,
    owner_name: client.owner_name,
    owner_email: client.owner_email,
    country: client.country,
    address: client.address,
    phone: client.phone,
    account: client.account || undefined,
    invoices: client.invoices || undefined,
    createdAt: client.createdAt.toISOString(),
    updatedAt: client.updatedAt.toISOString(),
    publishedAt: client.publishedAt.toISOString(),
  };
}
