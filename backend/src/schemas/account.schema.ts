import { z } from 'zod';

export const createAccountSchema = z.object({
  company_name: z.string().min(1, 'Company name is required'),
  owner_name: z.string().min(1, 'Owner name is required'),
  owner_email: z.string().email('Invalid email address'),
  country: z.string().optional().default(''),
  address: z.string().min(1, 'Address is required'),
  phone: z.string().min(1, 'Phone is required'),
  logoId: z.number().optional(),
});

export const updateAccountSchema = createAccountSchema.partial();

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
