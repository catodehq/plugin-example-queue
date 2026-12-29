import { fileURLToPath } from 'node:url';
import { serveDirectory } from '@catode/catode';
import type { Plugin } from '@catode/catode';
import {
  registerBanner,
  startBanner,
} from './banner';
import { startBoard } from './board';
import {
  desksResource,
  registerDesks,
} from './desks';
import { registerQueue } from './queue';
import { queueNextTool } from './queueNextTool';
import { queueRoutes } from './routes';
import {
  configSchema,
  settingsSchema,
} from './schemas';
import type {
  QueueConfig,
  QueueSettings,
} from './types';

// Relative to this file and to dist/index.js, which are both one level below the package.
const PAGE_DIR = fileURLToPath(new URL(
  '../page/',
  import.meta.url,
));

let settings: QueueSettings;

export const queuePlugin: Plugin<QueueConfig> = {
  name: 'queue',
  dependencies: [
    'channels',
    'layers',
  ],
  configSchema,
  rendererSlices: [
    'queue',
    'desks',
  ],
  resources: [
    desksResource,
    {
      kind: 'singleton',
      name: 'queue',
      slice: 'queue',
      description: 'Numbers that were called, with the newest first',
    },
  ],
  httpRoutes: queueRoutes,
  tools: [queueNextTool],
  checks: [
    {
      name: 'numbers',
      run: ({
        config: {
          first,
          last,
        },
      }) => (first < last
        ? {
            status: 'pass',
            message: `${String(first)} to ${String(last)}`,
          }
        : {
            status: 'fail',
            message: '`queue.first` must be lower than `queue.last`',
          }),
    },
  ],

  onRegister(context) {
    context.content.mount((app) => serveDirectory(
      app,
      PAGE_DIR,
    ));
    settings = context.settings.register(settingsSchema);
    registerDesks(context);
    registerQueue(context);
    registerBanner(context);
  },

  onStart(context) {
    startBoard(
      context,
      settings,
    );
    startBanner(
      context,
      settings,
    );
  },
};
