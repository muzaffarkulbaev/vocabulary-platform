import { Plugin } from '../../core/Plugin.js';
import { CORE_TOKENS } from '../../core/tokens.js';
import { createHealthRouter, createSystemRouter } from './interfaces/http/systemRouter.js';

export default class SystemPlugin extends Plugin {
  async boot({ container, mountRouter }) {
    const runtime = container.resolve(CORE_TOKENS.runtime);
    mountRouter('/health', createHealthRouter({ runtime }));
    mountRouter('/system', createSystemRouter({ runtime }));
  }
}
