import { uuidv7 } from 'uuidv7';
import { prisma } from '../utils/db.js';
import { getPaginationParams, createPaginationMeta } from '../utils/pagination.js';
import type { CreateInvoiceInput, UpdateInvoiceInput } from '../schemas/invoice.schema.js';
import type { PaginationParams } from '../utils/pagination.js';

export async function getInvoices(paginationParams: PaginationParams) {
  const { skip, take, page, pageSize } = getPaginationParams(paginationParams);

  const [invoices, total] = await Promise.allSettled([
    prisma.invoice.findMany({
      skip,
      take,
      include: {
        account: {
          include: {
            logo: true,
          },
        },
        client: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    }),
    prisma.invoice.count(),
  ]);

  const invoicesData = invoices.status === 'fulfilled' ? invoices.value : [];
  const totalCount = total.status === 'fulfilled' ? total.value : 0;

  const formattedInvoices = invoicesData.map(formatInvoice);
  const meta = createPaginationMeta(totalCount, page, pageSize);

  return { data: formattedInvoices, meta };
}

export async function getInvoiceById(id: number) {
  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      account: {
        include: {
          logo: true,
        },
      },
      client: true,
    },
  });

  if (!invoice) {
    throw new Error('Invoice not found');
  }

  return formatInvoice(invoice);
}

export async function createInvoice(input: CreateInvoiceInput) {
  const invoice = await prisma.invoice.create({
    data: {
      ...input,
      custom_id: input.custom_id || uuidv7(),
      date: new Date(input.date),
    },
    include: {
      account: {
        include: {
          logo: true,
        },
      },
      client: true,
    },
  });

  return formatInvoice(invoice);
}

export async function updateInvoice(id: number, input: UpdateInvoiceInput) {
  const updateData: any = { ...input };
  if (input.date) {
    updateData.date = new Date(input.date);
  }

  const invoice = await prisma.invoice.update({
    where: { id },
    data: updateData,
    include: {
      account: {
        include: {
          logo: true,
        },
      },
      client: true,
    },
  });

  return formatInvoice(invoice);
}

export async function deleteInvoice(id: number) {
  await prisma.invoice.delete({
    where: { id },
  });

  return { id };
}

function formatInvoice(invoice: any) {
  return {
    id: invoice.id,
    name: invoice.name,
    date: invoice.date.toISOString(),
    discount: invoice.discount,
    tax: invoice.tax,
    custom_id: invoice.custom_id,
    services: invoice.services,
    subTotal: invoice.subTotal,
    total: invoice.total,
    account: invoice.account,
    client: invoice.client,
    createdAt: invoice.createdAt.toISOString(),
    updatedAt: invoice.updatedAt.toISOString(),
    publishedAt: invoice.publishedAt.toISOString(),
  };
}
