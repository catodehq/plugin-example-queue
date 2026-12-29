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
          env: {
            title,
            recentTitle,
            current: current ?? null,
            previous,
          },
        },
      ],
    );
  };

  provideBoard();
  context.onCleanup(queue.subscribe(
    (state) => state.calls,
    provideBoard,
  ));
  context.onCleanup(desks.subscribe(
    (state) => state,
    provideBoard,
  ));
  context.onCleanup(settings.subscribe(
    (values) => values,
    provideBoard,
  ));
}
