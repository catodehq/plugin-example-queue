/**
 * A collection of objects that users can manage. The pattern is always the same: a slice with the objects,
 * commands to create, update and delete them, and a resource that makes both available to clients.
 */

import {
  applyPatch,
  cmd,
  createReducer,
  z,
} from '@catode/catode';
import type {
  DeepReadonly,
  PluginContext,
  ResourceDescriptor,
} from '@catode/catode';
import {
  deskNameSchema,
  deskPatchSchema,
  deskSchema,
} from './schemas';
import type {
  Desk,
  DesksState,
} from './types';

/** Adds `/api/v1/desks`, `catode desks` and the page "Desks" in the web UI. */
export const desksResource: ResourceDescriptor = {
  name: 'desks',
  slice: 'desks',
  key: 'name',
  description: 'Desks that numbers are called to',
  keySchema: deskNameSchema,
  commands: {
    create: 'queue:create-desk',
    update: 'queue:update-desk',
    delete: 'queue:delete-desk',
  },
  actions: { call: 'queue:call-desk' },
  page: {
    label: 'Desks',
    noun: 'desk',
    icon: 'desk',
    text: 'title',
    badges: ['open'],
  },
};

// The end of the error name sets the status of the REST API: `NotFound` is 404, `Forbidden` is 403
// and `AlreadyExists` is 409.
function requireDesk(
  context: PluginContext,
  name: string,
): DeepReadonly<Desk> {
  const desk = context.store.slice<DesksState>('desks').get()[name];
  if (desk === undefined) {
    throw context.createError({
      name: 'DeskNotFoundError',
      message: `Desk '${name}' not found`,
      metadata: { name },
    });
  }
  return desk;
}

export function requireOpenDesk(
  context: PluginContext,
  name: string,
): void {
  if (!requireDesk(
    context,
    name,
  ).open) {
    throw context.createError({
      name: 'DeskForbiddenError',
      message: `Desk '${name}' is closed`,
      metadata: { name },
    });
  }
}

export function registerDesks(context: PluginContext): void {
  const desks = context.store.register<DesksState>({
    name: 'desks',
    initialState: {},
    persistent: true,
    stateSchema: z.record(
      z.string(),
      deskSchema,
    ),
    reducer: createReducer<DesksState>({
      // One event for new and changed desks, because the result is the same: the desk is stored.
      'queue:desk-saved': (
        state,
        desk,
      ) => {
        state[desk.name] = desk;
      },
      'queue:desk-deleted': (
        state,
        { name },
      ) => {
        delete state[name];
      },
    }),
  });

  context.commands.register({
    name: 'queue:create-desk',
    description: 'Create a desk',
    schema: deskSchema,
    handler: (desk) => {
      if (desks.get()[desk.name] !== undefined) {
        throw context.createError({
          name: 'DeskAlreadyExistsError',
          message: `Desk '${desk.name}' already exists`,
          metadata: { name: desk.name },
        });
      }
      context.bus.emit(
        'queue:desk-saved',
        desk,
      );
    },
  });

  context.commands.register({
    name: 'queue:update-desk',
    description: 'Update a desk. Only the specified fields change. The name can\'t be changed.',
    schema: z.object({
      name: deskNameSchema,
      patch: deskPatchSchema,
    }),
    handler: ({
      name,
      patch,
    }) => {
      // `applyPatch` removes fields that are set to `null`. Parsing the result adds the default values again.
      const desk = deskSchema.parse(applyPatch(
        requireDesk(
          context,
          name,
        ),
        patch,
      ));
      context.bus.emit(
        'queue:desk-saved',
        desk,
      );
    },
  });

  context.commands.register({
    name: 'queue:delete-desk',
    description: 'Delete a desk',
    schema: z.object({ name: deskNameSchema }),
    handler: ({ name }) => {
      requireDesk(
        context,
        name,
      );
      context.bus.emit(
        'queue:desk-deleted',
        { name },
      );
    },
  });

  context.commands.register({
    // An action of the resource gets the name of the desk as `name`, but `queue:next` expects it as `desk`.
    // This command translates between the two.
    name: 'queue:call-desk',
    description: 'Call the next number to this desk',
    schema: z.object({ name: deskNameSchema }),
    handler: ({ name }) => context.commands.execute(cmd(
      'queue:next',
      { desk: name },
    )),
  });
}
