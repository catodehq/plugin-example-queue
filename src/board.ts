/**
 * The channel `queue:board`, a page that fills an area of the display.
 *
 * Channels are content: users choose where they are displayed, and most of them are ordinary websites.
 * They can't read the state, so the page gets everything it shows from `variables`.
 *
 * If only the `variables` change, Catode doesn't reload the page but passes the new values to it, so the number can
 * change without flickering.
 */

import type { PluginContext } from '@catode/catode';
import { recentCalls } from './queue';
import type {
  DesksState,
  QueueConfig,
  QueueSettings,
  QueueState,
} from './types';

const PREVIOUS_CALLS = 5;

/** Provides the channel `queue:board`, and provides it again whenever something on it changes. */
export function startBoard(
  context: PluginContext<QueueConfig>,
  settings: QueueSettings,
): void {
  const queue = context.store.slice<QueueState>('queue');
  const desks = context.store.slice<DesksState>('desks');

  const provideBoard = (): void => {
    const {
      title,
      recentTitle,
    } = settings.get();
    const [
      current,
      ...previous
    ] = recentCalls(
      queue.get(),
      desks.get(),
      PREVIOUS_CALLS + 1,
    );
    context.methods.channels.provide(
      context,
      [
        {
          name: 'board',
          description: 'Current number and previous numbers',
          url: 'board.html',
          variables: {
            title,
            recentTitle,
            // `variables` are sent as JSON, which has no `undefined`.
            current: current ?? null,
            previous,
          },
        },
      ],
    );
  };

  // Provide the channel now, and again after every change.
  provideBoard();
  const unsubscribeQueue = queue.subscribe(
    (state) => state.calls,
    provideBoard,
  );
  const unsubscribeDesks = desks.subscribe(
    (state) => state,
    provideBoard,
  );
  const unsubscribeSettings = settings.subscribe(
    (values) => values,
    provideBoard,
  );

  // End the subscriptions when the plugin stops.
  context.onCleanup(unsubscribeQueue);
  context.onCleanup(unsubscribeDesks);
  context.onCleanup(unsubscribeSettings);
}
