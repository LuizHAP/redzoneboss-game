import { z } from 'zod';

export const signupSchema = z.object({
  name: z
    .string()
    .min(2, 'O nome deve ter pelo menos 2 caracteres')
    .max(100, 'O nome deve ter menos de 100 caracteres')
    .regex(/^[a-zA-ZÀ-ÿ\s]+$/, 'O nome pode conter apenas letras e espaços'),
  email: z
    .string()
    .email('Digite um email válido.')
    .max(255, 'O email deve ter menos de 255 caracteres'),
  // Honey pot field - should be empty (bots will fill this)
  // We validate this on the server side, not in the schema
  website: z.string().optional(),
});

// Type for form data
export type SignupFormData = {
  name: string;
  email: string;
  website?: string | undefined;
};
