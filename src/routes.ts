import { cmd } from '@catode/catode';
import type {
  HttpServer,
  PluginContext,
} from '@catode/catode';
import type { QueueState } from './types';

/**
 * Routes under `/api/v1/queue` for devices that cannot send or read JSON.
 *
 * Most plugins don't need routes: every command and every resource is already available in the REST API.
 */
export function queueRoutes(
  app: HttpServer,
  context: PluginContext,
): void {
  // The current number as plain text, for example for a small LED display.
  app.get(
    '/number.txt',
    async (
      _request,
      reply,
    ) => {
      const { calls } = context.store.slice<QueueState>('queue').get();
      reply.type('text/plain');
      return String(calls[0]?.number ?? '');
    },
  );

  // A POST request without a body, for example from a button at the counter.
  app.post(
    '/next',
    // The request needs the role that this command requires. Without this, `operator` is enough for every POST request.
    { config: { command: 'queue:next' } },
    async () => context.commands.execute(cmd(
      'queue:next',
      {},
    )),
  );
}
