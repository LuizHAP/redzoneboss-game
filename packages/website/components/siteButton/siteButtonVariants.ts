import { cva } from 'class-variance-authority';

export const siteButtonVariants = cva(
  'inline-flex items-center justify-center rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-site-amber',
  {
    variants: {
      tone: {
        red: 'bg-site-red text-white hover:bg-site-red-hover hover:text-white',
        outline:
          'border border-site-outline text-site-text hover:border-site-amber hover:text-white',
      },
    },
  }
);
