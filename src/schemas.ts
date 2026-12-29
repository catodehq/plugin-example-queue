/**
 * All schemas of the plugin. Catode checks the input with them, and generates the forms in the web UI
 * from them. This is why the fields have a `title` and a `description`.
 *
 * Configuration or settings? The range of the numbers depends on the ticket dispenser and is set once by
 * the administrator, so it is in the configuration file. The texts and the banner are a matter of taste,
 * so they are settings, which can be changed in the web UI at any time.
 */

import {
  intervalSchema,
  nameSchema,
  patchSchema,
  z,
} from '@catode/catode';

/** Options in the section `queue` of the configuration file. They are read when the gateway starts. */
export const configSchema = z.object({
  first: z.number().int().positive().default(1).meta({
    title: 'First number',
    description: 'Number that the queue starts with',
  }),
  last: z.number().int().positive().default(999).meta({
    title: 'Last number',
    description: 'Number after which the queue starts again',
  }),
});

/** Options that can be changed while the gateway is running. */
export const settingsSchema = z.object({
  title: z.string().default('Now serving').meta({
    title: 'Title',
    description: 'Text above the current number',
  }),
  recentTitle: z.string().default('Previous numbers').meta({
    title: 'Title of the list',
    description: 'Text above the numbers that were called before',
  }),
  banner: z.boolean().default(true).meta({
    title: 'Show a banner',
    description: 'Show each new number on top of the current content of the display',
  }),
  bannerDuration: intervalSchema.default('10s').meta({
    title: 'Duration of the banner',
    description: 'For example `10s` or `1m`',
  }),
});

// The name identifies a desk in URLs and commands. `nameSchema` only allows characters that are safe there.
export const deskNameSchema = nameSchema('desk name');

export const deskSchema = z.object({
  name: deskNameSchema.meta({
    title: 'Name',
    examples: ['desk-1'],
  }),
  title: z.string().min(1).meta({
    title: 'Title',
    description: 'Text on the display',
    examples: ['Desk 1'],
  }),
  open: z.boolean().default(true).meta({
    title: 'Open',
    description: 'Whether numbers can be called to this desk',
  }),
});

// The fields of a desk that can be updated: all of them are optional, and the name is missing.
export const deskPatchSchema = patchSchema(
  deskSchema,
  'name',
);

// Checks the calls in the saved state when the gateway starts.
export const callSchema = z.object({
  number: z.number().int().positive(),
  desk: deskNameSchema.optional(),
  calledAt: z.number(),
});
