import { isPresent } from '@/lib/isPresent';

export const MVD_SCRIPT_SRC = 'https://mamaevireidev.com.br/conv.js';
export const MVD_CID_PARAM = 'mvd_cid';
export const MVD_CONVERSION_EVENT = 'cadastro';

// Read inside the function so Next inlines the literal reference in the browser and server bundles.
export function mvdKey(): string | null {
  const key = process.env.NEXT_PUBLIC_OLIMPO_CONVERSION_TOKEN;
  return isPresent(key) ? key : null;
}
