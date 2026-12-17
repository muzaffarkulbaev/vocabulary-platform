export class Plugin {
  constructor(manifest) {
    this.manifest = manifest;
  }

  async register(_context) {}

  async boot(_context) {}

  async start(_context) {}

  async stop(_context) {}
}
