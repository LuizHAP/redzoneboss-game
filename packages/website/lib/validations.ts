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

export const PARTNER_PLATFORMS = [
  'x',
  'instagram',
  'youtube',
  'tiktok',
  'twitch',
  'podcast',
  'outra',
] as const;
export const PARTNER_AUDIENCES = ['ate-1k', '1k-10k', '10k-50k', '50k-mais'] as const;

export const partnerApplicationSchema = z.object({
  name: signupSchema.shape.name,
  email: signupSchema.shape.email,
  profileUrl: z
    .string()
    .trim()
    .max(300, 'O link deve ter até 300 caracteres.')
    .regex(/^https?:\/\/\S+\.\S+$/i, 'Digite o link do seu perfil, começando com https://.'),
  platform: z.enum(PARTNER_PLATFORMS, { message: 'Escolha a plataforma.' }),
  audience: z.enum(PARTNER_AUDIENCES, { message: 'Escolha o tamanho da audiência.' }),
  message: z.string().trim().max(1000, 'A mensagem deve ter até 1000 caracteres.').optional(),
  consent: z.boolean().refine((value) => value, 'Marque a autorização para enviar.'),
  website: z.string().optional(),
});

export type PartnerApplicationFormData = z.infer<typeof partnerApplicationSchema>;
