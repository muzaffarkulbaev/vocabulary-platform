import 'dotenv/config';
import { createKernel } from './app.js';

const kernel = createKernel();
let shutdownStarted = false;

async function shutdown(signal) {
  if (shutdownStarted) {
    return;
  }

  shutdownStarted = true;

  try {
    await kernel.stop();
    process.exitCode = 0;
  } catch (error) {
    console.error(`Ошибка при остановке приложения после сигнала ${signal}`, error);
    process.exitCode = 1;
  }
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));

try {
  await kernel.start();
} catch (error) {
  console.error('Приложение не запущено', error);
  process.exitCode = 1;
}
