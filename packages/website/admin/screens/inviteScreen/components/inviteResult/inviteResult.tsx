import type { InviteOutcome } from '@admin/server/actions/types';

function emailsLine(label: string, emails: string[]): string | null {
  return emails.length === 0 ? null : `${label}: ${emails.join(', ')}`;
}

export function InviteResult({ outcome }: { outcome: InviteOutcome }) {
  const sent = outcome.invited.length + outcome.restored.length - outcome.failed.length;
  const lines = [
    emailsLine('Email não saiu, use Reenviar na lista', outcome.failed),
    emailsLine('Já tinham convite', outcome.alreadyInvited),
    emailsLine('Inválidos, não gravados', outcome.invalid),
  ].filter((line) => line !== null);

  return (
    <div
      role="status"
      className="flex flex-col gap-1.5 rounded-xl border border-admin-line bg-admin-surface p-4 text-sm"
    >
      <span className="font-semibold">
        {sent === 1 ? '1 convite enviado.' : `${sent} convites enviados.`}
      </span>
      {lines.map((line) => (
        <span key={line} className="break-words text-admin-soft">
          {line}
        </span>
      ))}
    </div>
  );
}
