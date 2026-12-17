import { After, Before, setWorldConstructor } from '@cucumber/cucumber';
import { createKernel } from '../../src/app.js';

class MicrokernelWorld {
  constructor() {
    this.kernel = null;
    this.baseUrl = null;
    this.response = null;
    this.body = null;
  }
}

setWorldConstructor(MicrokernelWorld);

Before(async function () {
  this.kernel = createKernel({
    http: { host: '127.0.0.1', port: 0 },
    logging: { level: 'silent' },
  });
  const address = await this.kernel.start();
  this.baseUrl = address.url;
});

After(async function () {
  await this.kernel?.stop();
});
