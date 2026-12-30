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
import { queuePlugin } from './queuePlugin';
import type { DesksState } from './types';

describe(
  'desks',
  () => {
    let gateway: TestGateway;

    const desks = () => gateway.store.slice<DesksState>('desks').get();

    beforeEach(async () => {
      gateway = await startTestGateway({ plugins: [queuePlugin] });
      await gateway.commands.execute(cmd(
        'desks:create',
        {
          name: 'desk-1',
          title: 'Desk 1',
        },
      ));
    });

    afterEach(() => gateway.stop());

    it(
      'creates an open desk by default',
      () => {
        expect(desks()).toEqual({
          'desk-1': {
            name: 'desk-1',
            title: 'Desk 1',
            open: true,
          },
        });
      },
    );

    it(
      'rejects a second desk with the same name',
      async () => {
        await expect(gateway.commands.execute(cmd(
          'desks:create',
          {
            name: 'desk-1',
            title: 'Other',
          },
        )))
          .rejects.toMatchObject({ name: 'DeskAlreadyExistsError' });
      },
    );

    it(
      'updates only the specified fields',
      async () => {
        await gateway.commands.execute(cmd(
          'desks:update',
          {
            name: 'desk-1',
            patch: { open: false },
          },
        ));
        expect(desks()['desk-1']).toEqual({
          name: 'desk-1',
          title: 'Desk 1',
          open: false,
        });
      },
    );

    it(
      'deletes a desk',
      async () => {
        await gateway.commands.execute(cmd(
          'desks:delete',
          { name: 'desk-1' },
        ));
        expect(desks()).toEqual({});
      },
    );

    it(
      'calls the next number to a desk',
      async () => {
        expect(await gateway.commands.execute(cmd(
          'queue:call-desk',
          { name: 'desk-1' },
        ))).toEqual({ number: 1 });
        expect(gateway.queries.read(
          'queue:recent',
          {},
        )).toEqual([
          {
            number: 1,
            desk: 'Desk 1',
          },
        ]);
      },
    );

    it(
      'does not call numbers to a desk that is closed or does not exist',
      async () => {
        await gateway.commands.execute(cmd(
          'desks:update',
          {
            name: 'desk-1',
            patch: { open: false },
          },
        ));
        await expect(gateway.commands.execute(cmd(
          'queue:call-desk',
          { name: 'desk-1' },
        )))
          .rejects.toMatchObject({ name: 'DeskClosedError' });
        await expect(gateway.commands.execute(cmd(
          'queue:call-desk',
          { name: 'desk-2' },
        )))
          .rejects.toMatchObject({ name: 'DeskNotFoundError' });
        expect(gateway.methods.queue.currentNumber()).toBeUndefined();
      },
    );
  },
);
