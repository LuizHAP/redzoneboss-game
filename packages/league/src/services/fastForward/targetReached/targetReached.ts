import type { CareerPosition, FastForwardTarget } from '../types';

const STAGE_ORDER: Record<CareerPosition['stage'], number> = {
  upcoming: 0,
  preseason: 0,
  regular: 1,
  playoffs: 2,
  completed: 3,
};

function stageAtLeast(position: CareerPosition, stage: CareerPosition['stage']): boolean {
  return STAGE_ORDER[position.stage] >= STAGE_ORDER[stage];
}

export function targetReached(
  target: FastForwardTarget,
  position: CareerPosition,
  fromYear: number
): boolean {
  if (target.kind === 'scenario') return false;
  if (position.year > fromYear) return true;
  switch (target.kind) {
    case 'week':
      return stageAtLeast(position, 'playoffs') || position.week > target.week;
    case 'regularSeasonEnd':
      return stageAtLeast(position, 'playoffs');
    case 'superBowl':
      return position.stage === 'completed';
    case 'nextSeason':
      return false;
  }
}

function whereItIs(position: CareerPosition): string {
  const stage =
    position.stage === 'playoffs'
      ? ', nos playoffs'
      : position.stage === 'completed'
        ? ', temporada encerrada'
        : '';
  return `A carreira já está na semana ${position.week} de ${position.year}${stage}.`;
}

export function targetRefusal(target: FastForwardTarget, position: CareerPosition): string | null {
  const lastPick = position.totalWeeks - 1;
  if (target.kind === 'week' && (target.week < 1 || target.week > lastPick)) {
    return `Escolha uma semana de 1 a ${lastPick}.`;
  }
  return targetReached(target, position, position.year) ? whereItIs(position) : null;
}
