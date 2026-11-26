import { QueueCard } from './components/queueCard/queueCard';
import type { QueueScreenProps } from './types';

import { WEEKLY_QUEUE_SIZE } from '@admin/lib/prospects/weeklyQueue';

/** The week's prospects off X: read each one, approve, edit the message, and mark it sent by hand. */
export function QueueScreen({ rows, waiting }: QueueScreenProps) {
  return (
    <section aria-labelledby="fila" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="fila" className="font-display text-[22px] font-semibold uppercase tracking-wide">
          Fila da semana
        </h2>
        <p className="text-[13px] text-admin-muted">
          Até {WEEKLY_QUEUE_SIZE} prospectos fora do X. Nada é enviado daqui: copie a mensagem,
          mande você mesmo e marque como contatado.
          {waiting > 0 && ` Mais ${waiting} esperam a próxima semana.`}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-admin-line bg-admin-surface px-[22px] py-8 text-sm text-admin-muted">
          Ninguém na fila. Cole uma tabela ou CSV em “Colar rodada”, ou o Marketing manda pela rota.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {rows.map((row) => (
            <QueueCard key={row.id} row={row} />
          ))}
        </ul>
      )}
    </section>
  );
}
