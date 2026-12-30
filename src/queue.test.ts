import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import { cmd } from '@catode/catode';
import { startTestGateway } from '@catode/catode/testing';
import type { TestGateway } from '@catode/catode/testing';
import { nextNumber } from './queue';
import { queuePlugin } from './queuePlugin';

describe(
  'nextNumber',
  () => {
    const range = {
      first: 100,
      last: 199,
    };

    it(
      'starts with the first number',
      () => {
        expect(nextNumber(
          undefined,
          range,
        )).toBe(100);
      },
    );

    it(
      'counts up',
      () => {
        expect(nextNumber(
          100,
          range,
        )).toBe(101);
      },
    );

    it(
      'starts again after the last number',
      () => {
        expect(nextNumber(
          199,
          range,
        )).toBe(100);
      },
    );

    it(
      'starts again when the current number is outside of the range',
      () => {
        expect(nextNumber(
          7,
          range,
        )).toBe(100);
        expect(nextNumber(
          500,
          range,
        )).toBe(100);
      },
    );
  },
);

describe(
  'queue commands',
  () => {
    let gateway: TestGateway;

    beforeEach(async () => {
      // Starts the plugin and the built-in plugins that it depends on. Nothing of Catode is mocked.
      gateway = await startTestGateway({
        plugins: [queuePlugin],
        config: {
          queue: {
            first: 100,
            last: 199,
          },
        },
      });
    });

    afterEach(() => gateway.stop());

    it(
      'calls the next number',
      async () => {
        expect(await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ))).toEqual({ number: 100 });
        expect(await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ))).toEqual({ number: 101 });
        expect(gateway.methods.queue.currentNumber()).toBe(101);
      },
    );

    it(
      'continues from a number that was set',
      async () => {
        await gateway.commands.execute(cmd(
          'queue:set',
          { number: 150 },
        ));
        expect(await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ))).toEqual({ number: 151 });
      },
    );

    it(
      'starts again after a reset',
      async () => {
        await gateway.commands.execute(cmd(
          'queue:set',
          { number: 150 },
        ));
        await gateway.commands.execute(cmd(
          'queue:reset',
          {},
        ));
        expect(gateway.methods.queue.currentNumber()).toBeUndefined();
        expect(await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ))).toEqual({ number: 100 });
      },
    );

    it(
      'schedules a reset instead of running it when a time is set',
      async () => {
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        await gateway.commands.execute(cmd(
          'queue:reset',
          { duration: '1h' },
        ));
        expect(gateway.scheduler.has('queue:reset')).toBe(true);
        expect(gateway.methods.queue.currentNumber()).toBe(100);
      },
    );

    it(
      'lists the recent calls with the title of the desk',
      async () => {
        await gateway.commands.execute(cmd(
          'desks:create',
          {
            name: 'desk-1',
            title: 'Desk 1',
          },
        ));
        await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
        await gateway.commands.execute(cmd(
          'queue:call-desk',
          { name: 'desk-1' },
        ));
        expect(gateway.queries.read(
          'queue:recent',
          {},
        )).toEqual([
          {
            number: 101,
            desk: 'Desk 1',
          },
          { number: 100 },
        ]);
        expect(gateway.queries.read(
          'queue:recent',
          { count: 1 },
        )).toHaveLength(1);
      },
    );
  },
);
