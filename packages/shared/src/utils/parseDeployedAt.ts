const DEPLOYED = /^- Deployed: (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)\s*$/;

export function parseDeployedAt(body: string): string | undefined {
  const lines = body.split(/\r?\n/);
  const start = lines.findIndex((line) => line.trim() === '## Deploy');
  if (start === -1) return undefined;
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) return undefined;
    const deployed = DEPLOYED.exec(line)?.[1];
    if (deployed !== undefined) return Number.isNaN(Date.parse(deployed)) ? undefined : deployed;
  }
  return undefined;
}
