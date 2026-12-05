export function PauseFooter({ isAwaitingDecision }: { isAwaitingDecision: boolean }) {
  return (
    <footer className="flex justify-center border-t border-broadcast-line bg-broadcast-page px-4 py-3 text-[13px] text-broadcast-muted">
      {isAwaitingDecision ? (
        <span>Decida para continuar</span>
      ) : (
        <span>
          <kbd className="rounded border border-broadcast-line bg-broadcast-raised px-1.5 py-px font-mono text-broadcast-ink">
            ESC
          </kbd>{' '}
          para voltar ao jogo
        </span>
      )}
    </footer>
  );
}
