import type { Language } from '@/lib/i18n';

export function SignupSuccess({ lang }: { lang: Language }) {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="p-8 rounded-xl border-2 border-green-500/50 bg-green-50 dark:bg-green-900/20 shadow-lg">
        <p className="text-green-700 dark:text-green-300 font-medium text-center text-lg">
          {lang === 'pt-BR'
            ? '✅ Cadastro realizado com sucesso! Em breve você receberá atualizações.'
            : '✅ Successfully signed up! You will receive updates soon.'}
        </p>
      </div>
    </div>
  );
}
