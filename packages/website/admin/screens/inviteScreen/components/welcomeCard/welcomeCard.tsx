import Link from 'next/link';

interface WelcomeCardProps {
  toSend: number;
  blocked: string | null;
  pending: boolean;
  onConfirm: () => void;
}

export function WelcomeCard({ toSend, blocked, pending, onConfirm }: WelcomeCardProps) {
  return (
    <aside
      aria-labelledby="envio"
      className="flex min-w-0 flex-[1_1_320px] flex-col gap-4 rounded-xl border border-admin-line bg-admin-surface p-5"
    >
      <h2 id="envio" className="font-display text-[22px] font-semibold uppercase tracking-wide">
        Email de boas-vindas
      </h2>
      <div className="flex flex-col gap-1.5 rounded-lg border border-admin-rule bg-admin-well p-3.5">
        <span className="text-xs uppercase tracking-wider text-admin-muted">Assunto</span>
        <span className="text-[15px] font-semibold">Seu acesso ao Redzone Boss está liberado</span>
        <span className="text-[13px] text-admin-muted">
          De no-reply@redzoneboss.com · botão para /play/signup
        </span>
      </div>
      <a
        href="/admin/invites/welcome-email"
        target="_blank"
        rel="noreferrer"
        className="text-sm text-site-amber hover:text-site-amber-light"
      >
        Ver o email
      </a>
      <p className="text-sm leading-relaxed text-admin-soft">
        {blocked ??
          (toSend === 0
            ? 'Cole ao menos um email novo para convidar.'
            : `Vai para ${toSend === 1 ? '1 pessoa' : `${toSend} pessoas`}, um email para cada. Quem já tem convite e os inválidos ficam de fora.`)}
      </p>
      <button
        type="button"
        onClick={onConfirm}
        disabled={toSend === 0 || blocked !== null || pending}
        className="min-h-12 rounded-lg border-b-[3px] border-site-amber bg-site-red px-5 text-sm font-bold uppercase tracking-widest text-white hover:bg-site-red-hover disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? 'Enviando…' : `Convidar ${toSend} e enviar`}
      </button>
      <Link
        href="/admin/invites"
        className="inline-flex min-h-11 items-center self-center text-sm text-admin-soft hover:text-white"
      >
        Cancelar
      </Link>
    </aside>
  );
}
