import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { cmd } from '@catode/catode';
import { startGateway } from './startGateway';
import type { TestGateway } from './startGateway';

let gateway: TestGateway;

beforeEach(async () => {
  // The banner disappears after 10 seconds. With fake timers, the tests don't have to wait.
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'Date',
    ],
  });
  gateway = await startGateway();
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
        expect(gateway.channel('queue:board')).toMatchObject({
          url: 'content/queue/board.html',
          env: {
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
        expect(gateway.channel('queue:board')?.env).toMatchObject({
          current: { number: 2 },
          previous: [{ number: 1 }],
        });
      },
    );

    it(
      'shows changes of a desk and of the settings',
      async () => {
        await gateway.commands.execute(cmd(
          'queue:create-desk',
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
          'queue:update-desk',
          {
            name: 'desk-1',
            patch: { title: 'Room 3' },
          },
        ));
        await changeSettings({ title: 'Your turn' });
        expect(gateway.channel('queue:board')?.env).toMatchObject({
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
        expect(gateway.layer('queue:banner')).toBeUndefined();
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        expect(gateway.layer('queue:banner')).toMatchObject({ page: 'content/queue/banner.html' });
        await vi.advanceTimersByTimeAsync(9_000);
        expect(gateway.layer('queue:banner')).toBeDefined();
        await vi.advanceTimersByTimeAsync(1_000);
        expect(gateway.layer('queue:banner')).toBeUndefined();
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
        expect(gateway.layer('queue:banner')).toBeDefined();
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
        expect(gateway.layer('queue:banner')).toBeUndefined();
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
        expect(gateway.layer('queue:banner')).toBeUndefined();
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
        expect(gateway.layer('queue:banner')).toBeUndefined();
      },
    );
  },
);
