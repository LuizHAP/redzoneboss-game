import type { GuidedGameStep } from '@game/lib/guidedGame/types';

export interface GuidedRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface CardPlacementInput {
  target: GuidedRect | null;
  card: { height: number };
  viewport: { width: number; height: number };
}

export interface CardPlacement {
  top: number;
  left: number;
  width: number;
  arrowLeft: number | null;
  side: 'below' | 'above' | 'centre';
}

export interface GuidedGameOverlayProps {
  step: GuidedGameStep;
  stepNumber: number;
  stepsTotal: number;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

export interface GuidedGameCardProps extends GuidedGameOverlayProps {
  placement: CardPlacement;
  cardRef: React.RefObject<HTMLDivElement | null>;
}
