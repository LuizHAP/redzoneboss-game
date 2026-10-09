import type { Language } from '@/lib/i18n';

export function SignupPitch({ lang }: { lang: Language }) {
  return (
    <div className="relative hidden md:block bg-gradient-to-br from-red-600/20 via-red-500/10 to-transparent">
      <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
      <div className="relative h-full flex items-center justify-center p-8">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-red-600/20 border-2 border-red-500/30 mb-4">
            <svg
              className="w-12 h-12 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-foreground">
            {lang === 'pt-BR' ? 'Fique por dentro!' : 'Stay Updated!'}
          </h3>
          <p className="text-muted-foreground">
            {lang === 'pt-BR'
              ? 'Receba as últimas novidades sobre o desenvolvimento do Redzone Boss'
              : 'Get the latest news about Redzone Boss development'}
          </p>
          <div className="flex items-center justify-center gap-2 mt-6 text-sm text-muted-foreground">
            <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" />
            </svg>
            <span>
              {lang === 'pt-BR'
                ? 'Sem spam, apenas conteúdo relevante'
                : 'No spam, just relevant content'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
