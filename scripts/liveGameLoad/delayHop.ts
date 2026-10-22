import net from 'node:net';

export interface DelayHop {
  url: string;
  close: () => void;
}

// Holds every packet `delay` ms each way between the clients and the pooler, as the network between
// the functions and the database does. Without noDelay, Nagle's algorithm adds stalls of its own.
export async function startDelayHop(
  poolerPort: number,
  listenPort: number,
  delay: number
): Promise<DelayHop> {
  const sockets = new Set<net.Socket>();
  const server = net.createServer((client) => {
    const upstream = net.connect(poolerPort, '127.0.0.1');
    for (const socket of [client, upstream]) {
      socket.setNoDelay(true);
      sockets.add(socket);
    }
    const hold = (from: net.Socket, to: net.Socket) =>
      from.on('data', (chunk) => {
        if (delay === 0) to.write(chunk);
        else setTimeout(() => to.write(chunk), delay);
      });
    hold(client, upstream);
    hold(upstream, client);
    const close = () => {
      for (const socket of [client, upstream]) {
        socket.destroy();
        sockets.delete(socket);
      }
    };
    for (const socket of [client, upstream]) {
      socket.on('error', close);
      socket.on('close', close);
    }
  });
  await new Promise<void>((resolve) => server.listen(listenPort, '127.0.0.1', resolve));
  return {
    url: `postgresql://postgres.pooler-dev:postgres@127.0.0.1:${listenPort}/postgres`,
    close: () => {
      sockets.forEach((socket) => socket.destroy());
      server.close();
    },
  };
}
