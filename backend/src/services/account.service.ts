import { prisma } from '../utils/db.js';
import { getPaginationParams, createPaginationMeta } from '../utils/pagination.js';
import type { CreateAccountInput, UpdateAccountInput } from '../schemas/account.schema.js';
import type { PaginationParams } from '../utils/pagination.js';

export async function getAccounts(paginationParams: PaginationParams) {
  const { skip, take, page, pageSize } = getPaginationParams(paginationParams);

  const [accounts, total] = await Promise.allSettled([
    prisma.account.findMany({
      skip,
      take,
      include: {
        logo: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    }),
    prisma.account.count(),
  ]);

  const accountsData = accounts.status === 'fulfilled' ? accounts.value : [];
  const totalCount = total.status === 'fulfilled' ? total.value : 0;

  const formattedAccounts = accountsData.map(formatAccount);
  const meta = createPaginationMeta(totalCount, page, pageSize);

  return { data: formattedAccounts, meta };
}

export async function getAccountById(id: number) {
  const account = await prisma.account.findUnique({
    where: { id },
    include: {
      logo: true,
      invoices: true,
      clients: true,
    },
  });

  if (!account) {
    throw new Error('Account not found');
  }

  return formatAccount(account);
}

export async function createAccount(input: CreateAccountInput) {
  const account = await prisma.account.create({
    data: input,
    include: {
      logo: true,
    },
  });

  return formatAccount(account);
}

export async function updateAccount(id: number, input: UpdateAccountInput) {
  const account = await prisma.account.update({
    where: { id },
    data: input,
    include: {
      logo: true,
    },
  });

  return formatAccount(account);
}

export async function deleteAccount(id: number) {
  await prisma.account.delete({
    where: { id },
  });

  return { id };
}

function formatAccount(account: any) {
  return {
    id: account.id,
    company_name: account.company_name,
    owner_name: account.owner_name,
    owner_email: account.owner_email,
    country: account.country,
    address: account.address,
    phone: account.phone,
    logo: account.logo || undefined,
    invoices: account.invoices || undefined,
    clients: account.clients || undefined,
    createdAt: account.createdAt.toISOString(),
    updatedAt: account.updatedAt.toISOString(),
  };
}
