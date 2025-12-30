import { z } from 'zod';

const serviceSchema = z.object({
  title: z.string().min(1, 'Service title is required'),
  unitPrice: z.number().min(0, 'Unit price must be positive'),
  quantity: z.number().min(1, 'Quantity must be at least 1'),
  discount: z.number().min(0).max(100, 'Discount must be between 0 and 100'),
  totalPrice: z.number(),
});

export const createInvoiceSchema = z.object({
  name: z.string().min(1, 'Invoice name is required'),
  date: z.string().datetime().or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  discount: z.number().min(0).max(100).default(0),
  tax: z.number().min(0).max(100).default(0),
  custom_id: z.string().optional(),
  services: z.array(serviceSchema).min(1, 'At least one service is required'),
  subTotal: z.number().min(0),
  total: z.number().min(0),
  accountId: z.number(),
  clientId: z.number(),
});

export const updateInvoiceSchema = createInvoiceSchema.partial();

export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type UpdateInvoiceInput = z.infer<typeof updateInvoiceSchema>;
export type ServiceInput = z.infer<typeof serviceSchema>;
