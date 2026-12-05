export function DemoBanner() {
  return (
    <div
      className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b bg-card px-4 py-2"
      data-testid="demo-banner"
    >
      <p className="text-sm font-semibold">Demo · 1 quarto contra a IA</p>
      <p className="text-sm text-muted-foreground">
        Nada é salvo. Ao recarregar a página, começa uma nova demo.
      </p>
    </div>
  );
}
