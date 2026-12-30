/**
 * The desks, a list of objects that users manage. `defineCollection` creates everything that such a list needs:
 *
 * - the slice `desks`, which is saved to disk
 * - the commands `desks:create`, `desks:update` and `desks:delete`
 * - the events `desks:created`, `desks:updated` and `desks:deleted`
 * - `/api/v1/desks` in the REST API, `catode desks`, and the page "Desks" in the web UI
 *
 * The plugin adds `desks.resource` to its `resources` and calls `desks.register` in `onRegister` (queuePlugin.ts).
 * The types of the commands and events are declared in types.ts.
 */

import { defineCollection } from '@catode/catode';
import { deskSchema } from './schemas';

export const desks = defineCollection({
  name: 'desks',
  noun: 'desk', // Used in messages, for example "Desk 'desk-1' not found".
  key: 'name',
  schema: deskSchema,
  description: 'Desks that numbers are called to',
  // The command of an action gets the name of the desk as its only argument. This one is in queue.ts.
  actions: { call: 'queue:call-desk' },
  page: {
    label: 'Desks',
    icon: 'desk',
    text: 'title',
    badges: ['open'],
  },
});
