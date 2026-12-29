/**
 * Start reading here. This file contains the plugin object, which puts all parts together.
 *
 * What happens when a number is called:
 *
 * 1. A client runs the command `queue:next`, for example the web UI, the CLI or a cron job.
 * 2. The command emits the event `queue:called` (queue.ts).
 * 3. The reducer of the slice `queue` adds the call to the state (queue.ts).
 * 4. The board and the banner are subscribed to the slice and update the display (board.ts, banner.ts).
 *
 * The parts only know the state, not each other. The command doesn't know that there is a banner.
 */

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

// Set in `onRegister` and used in `onStart`.
let settings: QueueSettings;

export const queuePlugin: Plugin<QueueConfig> = {
  name: 'queue',
  // These plugins start before this one, so `onStart` can provide a channel and a layer.
  dependencies: [
    'channels',
    'layers',
  ],
  configSchema,
  // Slices that are sent to the displays. The page of the banner reads them.
  // The board doesn't need them, because it gets its data from `env`.
  rendererSlices: [
    'queue',
    'desks',
  ],
  resources: [
    desksResource,
    // Makes the slice available as it is: `/api/v1/queue` and `catode queue`.
    {
      kind: 'singleton',
      name: 'queue',
      slice: 'queue',
      description: 'Numbers that were called, with the newest first',
    },
  ],
  httpRoutes: queueRoutes,
  tools: [queueNextTool],
  // Shown by `catode doctor`. The configuration schema checks each value, and this check compares the two.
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

  // Only register things here. The saved state isn't loaded yet, and other plugins may not be registered.
  onRegister(context) {
    // Serves the directory `page` under `/content/queue/`.
    context.content.mount((app) => serveDirectory(
      app,
      PAGE_DIR,
    ));
    settings = context.settings.register(settingsSchema);
    registerDesks(context);
    registerQueue(context);
    registerBanner(context);
  },

  // All plugins are registered and the saved state is loaded, so there is something to show.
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
