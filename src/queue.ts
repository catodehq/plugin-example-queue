/** The core of the plugin: the state of the queue, and the commands that change it. */

import {
  cmd,
  createReducer,
  resolveDelayMs,
  withOptionalDelay,
  z,
} from '@catode/catode';
import type {
  DeepReadonly,
  PluginContext,
  RegisteredCollection,
} from '@catode/catode';
import {
  callSchema,
  deskNameSchema,
} from './schemas';
import type {
  CallView,
  Desk,
  DesksState,
  QueueConfig,
  QueueState,
} from './types';

// The state is saved to disk and sent to the displays, so it must not grow forever.
const MAX_CALLS = 20;

// Timers are identified by this name. Scheduling a timer again replaces the previous one.
// Other plugins can use the same name, because the timers of each plugin are separate.
const RESET_TIMER = 'reset';

/** The newest calls, with the title of each desk instead of its name. */
export function recentCalls(
  queue: DeepReadonly<QueueState>,
  desks: DeepReadonly<DesksState>,
  count: number,
): CallView[] {
  return queue.calls.slice(
    0,
    count,
  ).map(({
    number,
    desk,
  }) => ({
    number,
    ...(desk !== undefined && { desk: desks[desk]?.title ?? desk }),
  }));
}

/** The number after `current`. After the last number, the queue starts again with the first one. */
export function nextNumber(
  current: number | undefined,
  {
    first,
    last,
  }: QueueConfig,
): number {
  return current === undefined || current < first || current >= last ? first : current + 1;
}

export function registerQueue(
  context: PluginContext<QueueConfig>,
  desks: RegisteredCollection<Desk>,
): void {
  const queue = context.store.register<QueueState>({
    name: 'queue',
    initialState: { calls: [] },
    persistent: true,
    stateSchema: z.object({ calls: z.array(callSchema) }),
    // The state is only changed here, in response to events. Reducers can change `state` directly,
    // because `createReducer` turns the changes into a new object.
    reducer: createReducer<QueueState>({
      'queue:called': (
        state,
        call,
      ) => {
        state.calls.unshift(call);
        state.calls.splice(MAX_CALLS);
      },
      'queue:cleared': (state) => {
        state.calls = [];
      },
    }),
  });

  const currentNumber = (): number | undefined => queue.get().calls[0]?.number;

  // Commands check the input and emit an event that says what has happened. They don't change the state.
  // The state is already updated when `emit` returns.
  const call = (
    number: number,
    desk: string | undefined,
  ): void => {
    // `require` returns the desk, or throws a `DeskNotFoundError`.
    if (desk !== undefined && !desks.require(desk).open) {
      // `kind` sets the status of the REST API, here 409.
      throw context.createError({
        kind: 'conflict',
        name: 'DeskClosedError',
        message: `Desk '${desk}' is closed`,
        metadata: { name: desk },
      });
    }
    context.bus.emit(
      'queue:called',
      {
        number,
        desk,
        calledAt: Date.now(),
      },
    );
  };

  const callNext = (desk: string | undefined): { number: number } => {
    const number = nextNumber(
      currentNumber(),
      context.config,
    );
    call(
      number,
      desk,
    );
    return { number };
  };

  context.commands.register({
    name: 'queue:next',
    description: 'Call the next number. Returns `{ number }`.',
    schema: z.object({}),
    handler: () => callNext(undefined),
  });

  // The action `call` of the desks (desks.ts).
  context.commands.register({
    name: 'queue:call-desk',
    description: 'Call the next number to this desk. Returns `{ number }`.',
    schema: z.object({ name: deskNameSchema }),
    handler: ({ name }) => callNext(name),
  });

  context.commands.register({
    name: 'queue:set',
    description: 'Call a specific number. The queue continues from there.',
    schema: z.object({
      number: z.number().int().positive(),
      desk: deskNameSchema.optional(),
    }),
    handler: ({
      number,
      desk,
    }) => call(
      number,
      desk,
    ),
  });

  context.commands.register({
    name: 'queue:reset',
    description: 'Reset the queue. Set a `duration` (for example `2h`) or a time in `until` (for example `18:00`) to reset it later.',
    // All other commands use the default, `operator`.
    requiredRole: 'admin',
    // Adds the arguments `duration` and `until`.
    schema: withOptionalDelay({}),
    handler: ({
      duration,
      until,
    }) => {
      if (duration === undefined && until === undefined) {
        context.scheduler.cancel(RESET_TIMER);
        context.bus.emit(
          'queue:cleared',
          {},
        );
        return;
      }
      // The timer runs this command again, without a delay. Timers run commands instead of functions,
      // because a command can be saved and still be run after a restart.
      context.scheduler.scheduleOnce({
        id: RESET_TIMER,
        delayMs: resolveDelayMs({
          duration,
          until,
        }),
        command: cmd(
          'queue:reset',
          {},
        ),
        persistence: 'catchup', // A gateway that was off at closing time resets the queue when it starts.
      });
    },
  });

  // A query combines slices into something that is easier to use, here calls with the titles of the desks.
  // Clients that only need the numbers can read the slice itself.
  context.queries.register({
    name: 'queue:recent',
    description: 'The numbers that were called last, with the newest first',
    slices: [
      'queue',
      'desks',
    ],
    schema: z.object({ count: z.number().int().min(1).max(MAX_CALLS).default(5) }),
    select: (
      {
        queue,
        desks,
      }: { queue: QueueState;
        desks: DesksState; },
      { count },
    ) => recentCalls(
      queue,
      desks,
      count,
    ),
  });

  // For other plugins: `context.methods.queue.currentNumber()`. This plugin doesn't use it itself.
  context.provideMethods({ currentNumber });
}
