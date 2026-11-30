import type { GroupBoardNoteProps } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
const EVERYONE = 'Todos os membros aparecem, com 0 ponto quando ainda não jogaram.';

function daysLeft(resetsAt: string, now: Date): number {
  return Math.max(1, Math.ceil((new Date(resetsAt).getTime() - now.getTime()) / DAY_MS));
}

export function GroupBoardNote({ board, now }: GroupBoardNoteProps) {
  if (board.kind === 'season') {
    return (
      <p className="text-[13px] text-muted-foreground">
        Melhor temporada de cada membro. {EVERYONE}
      </p>
    );
  }
  if (board.kind === 'career') {
    return (
      <p className="text-[13px] text-muted-foreground">
        Todos os jogos de cada membro, em todas as temporadas. {EVERYONE}
      </p>
    );
  }
  const days = board.resetsAt === null ? null : daysLeft(board.resetsAt, now);
  return (
    <p className="text-[13px] text-muted-foreground">
      Pontos desta semana, de segunda 00:00 UTC até agora. {EVERYONE}
      {days !== null && ` Recomeça em ${days} ${days === 1 ? 'dia' : 'dias'}.`}
    </p>
  );
}
