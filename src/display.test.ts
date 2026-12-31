import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { cmd } from '@catode/catode';
import { startTestGateway } from '@catode/catode/testing';
import type { TestGateway } from '@catode/catode/testing';
import type {
  ChannelsState,
  LayersState,
} from '@catode/catode/wire';
import { queuePlugin } from './queuePlugin';

let gateway: TestGateway;

const channel = (name: string) => gateway.store.slice<ChannelsState>('channels').get()[name];

const layer = (name: string) => gateway.store.slice<LayersState>('layers').get()[name];

beforeEach(async () => {
  // The banner disappears after 10 seconds. With fake timers, the tests don't have to wait.
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'Date',
    ],
  });
  gateway = await startTestGateway({ plugins: [queuePlugin] });
});

afterEach(async () => {
  vi.useRealTimers();
  await gateway.stop();
});

const changeSettings = (patch: Record<string, unknown>): Promise<unknown> => gateway.settings.update(
  'queue',
  patch,
);

describe(
  'board',
  () => {
    it(
      'is a channel, also before the first number is called',
      () => {
        expect(channel('queue:board')).toMatchObject({
          url: 'content/queue/board.html',
          variables: {
            title: 'Now serving',
            current: null,
            previous: [],
          },
        });
      },
    );

    it(
      'shows the current number and the previous numbers',
      async () => {
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        expect(channel('queue:board')?.variables).toMatchObject({
          current: { number: 2 },
          previous: [{ number: 1 }],
        });
      },
    );

    it(
      'shows changes of a desk and of the settings',
      async () => {
        await gateway.commands.execute(cmd(
          'desks:create',
          {
            name: 'desk-1',
            title: 'Desk 1',
          },
        ));
        await gateway.commands.execute(cmd(
          'queue:call-desk',
          { name: 'desk-1' },
        ));
        await gateway.commands.execute(cmd(
          'desks:update',
          {
            name: 'desk-1',
            patch: { title: 'Room 3' },
          },
        ));
        await changeSettings({ title: 'Your turn' });
        expect(channel('queue:board')?.variables).toMatchObject({
          title: 'Your turn',
          current: {
            number: 1,
            desk: 'Room 3',
          },
        });
      },
    );
  },
);

describe(
  'banner',
  () => {
    it(
      'is shown when a number is called, and hidden after a while',
      async () => {
        expect(layer('queue:banner')).toBeUndefined();
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        expect(layer('queue:banner')).toMatchObject({ page: 'content/queue/banner.html' });
        await vi.advanceTimersByTimeAsync(9_000);
        expect(layer('queue:banner')).toBeDefined();
        await vi.advanceTimersByTimeAsync(1_000);
        expect(layer('queue:banner')).toBeUndefined();
      },
    );

    it(
      'stays for the full duration after the newest number',
      async () => {
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        await vi.advanceTimersByTimeAsync(9_000);
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        await vi.advanceTimersByTimeAsync(9_000);
        expect(layer('queue:banner')).toBeDefined();
      },
    );

    it(
      'can be hidden with a command',
      async () => {
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        await gateway.commands.execute(cmd(
          'queue:hide-banner',
          {},
        ));
        expect(layer('queue:banner')).toBeUndefined();
      },
    );

    it(
      'is hidden when the queue is reset',
      async () => {
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        await gateway.commands.execute(cmd(
          'queue:reset',
          {},
        ));
        expect(layer('queue:banner')).toBeUndefined();
      },
    );

    it(
      'is not shown when it is turned off in the settings',
      async () => {
        await changeSettings({ banner: false });
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        expect(layer('queue:banner')).toBeUndefined();
      },
    );
  },
);
