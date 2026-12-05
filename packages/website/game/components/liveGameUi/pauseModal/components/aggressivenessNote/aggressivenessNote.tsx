export function AggressivenessNote({ startsNextPlay }: { startsNextPlay: boolean }) {
  if (!startsNextPlay) return null;
  return (
    <p data-testid="aggressiveness-note" className="text-xs text-broadcast-muted">
      Vale a partir da próxima jogada
    </p>
  );
}
