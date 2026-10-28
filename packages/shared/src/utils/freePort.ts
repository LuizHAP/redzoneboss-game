import net from 'node:net';

const MAX_ATTEMPTS = 100;

function canListen(port: number, host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', (error: NodeJS.ErrnoException) => resolve(error.code !== 'EADDRINUSE'));
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen(port, host);
  });
}

// On macOS a server on every IPv6 address (Next's default) does not stop a listen on 127.0.0.1,
// so a port is free only when both listens work.
export async function isPortInUse(port: number): Promise<boolean> {
  return !(await canListen(port, '::')) || !(await canListen(port, '127.0.0.1'));
}

export async function findFreePort(start: number, skip: number[] = []): Promise<number> {
  for (let port = start; port < start + MAX_ATTEMPTS; port++) {
    if (!skip.includes(port) && !(await isPortInUse(port))) return port;
  }
  throw new Error(`No free port between ${start} and ${start + MAX_ATTEMPTS - 1}`);
}
