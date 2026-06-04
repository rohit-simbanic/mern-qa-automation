import net from 'net';
import { execSync } from 'child_process';

export function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer()
      .once('error', (err) => {
        resolve(err.code !== 'EADDRINUSE');
      })
      .once('listening', () => {
        server.once('close', () => resolve(true)).close();
      })
      .listen(port);
  });
}

export function killProcessOnPort(port) {
  return new Promise((resolve) => {
    try {
      if (process.platform === 'win32') {
        const stdout = execSync(`netstat -ano | findstr :${port}`, { stdio: ['pipe', 'pipe', 'ignore'] }).toString();
        const lines = stdout.split('\r\n').filter(line => line.trim().length > 0);
        let killedAny = false;

        for (const line of lines) {
          const parts = line.trim().split(/\s+/);
          if (parts.length >= 5) {
            const pid = parts[parts.length - 1];
            if (parseInt(pid, 10) > 0) {
              execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
              killedAny = true;
            }
          }
        }
        resolve(killedAny);
      } else {
        execSync(`lsof -t -i :${port} | xargs kill -9`, { stdio: 'ignore' });
        resolve(true);
      }
    } catch (e) {
      resolve(false);
    }
  });
}

export function checkMongoDBConnection(port = 27017) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    const timer = setTimeout(() => {
      socket.destroy();
      resolve(false);
    }, 2000);

    socket.once('connect', () => {
      clearTimeout(timer);
      socket.end();
      resolve(true);
    });

    socket.once('error', () => {
      clearTimeout(timer);
      resolve(false);
    });

    socket.connect(port, '127.0.0.1');
  });
}
