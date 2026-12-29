/**
 * Most types come from the schemas, so there is only one definition of each object.
 *
 * The `declare module` blocks tell TypeScript which events, commands, queries and methods this plugin adds.
 * With them, a wrong name or argument in `bus.emit`, `cmd` or `context.methods` is a type error,
 * also in other plugins that use this one.
 */

import type {
  SettingsHandle,
  z,
} from '@catode/catode';
import type {
  callSchema,
  configSchema,
  deskPatchSchema,
  deskSchema,
  settingsSchema,
} from './schemas';

export type QueueConfig = z.infer<typeof configSchema>;

export type QueueSettings = SettingsHandle<z.infer<typeof settingsSchema>>;

/** A number that was called, and the name of the desk it was called to. */
export type Call = z.infer<typeof callSchema>;

/** The calls since the last reset. The newest one is first. */
export type QueueState = { calls: Call[] };

export type Desk = z.infer<typeof deskSchema>;

export type DesksState = Record<string, Desk>;

export type BannerState = { visible: boolean };

/** A call as it is shown to people: `desk` is the title of the desk. */
export type CallView = { number: number;
  desk?: string; };

// Used inside the gateway only.
declare module '@catode/catode' {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface EventMap {
    'queue:called': Call;
    'queue:cleared': Record<string, never>;
    'queue:banner-shown': Record<string, never>;
    'queue:banner-hidden': Record<string, never>;
    'queue:desk-saved': Desk;
    'queue:desk-deleted': { name: string };
  }

  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface MethodMap {
    queue: {
      /** The number that is served now, or `undefined` after a reset. */
      currentNumber: () => number | undefined;
    };
  }
}

// Used by the gateway, and also by clients and renderers.
declare module '@catode/catode/wire' {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface CommandMap {
    'queue:next': { args: { desk?: string | undefined };
      result: { number: number }; };
    'queue:set': { args: { number: number;
      desk?: string | undefined; }; };
    'queue:reset': { args: { duration?: string | undefined;
      until?: string | undefined; }; };
    'queue:hide-banner': { args: Record<string, never> };
    'queue:create-desk': { args: z.input<typeof deskSchema> };
    'queue:update-desk': { args: { name: string;
      patch: z.input<typeof deskPatchSchema>; }; };
    'queue:delete-desk': { args: { name: string } };
    'queue:call-desk': { args: { name: string };
      result: { number: number }; };
  }

  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface QueryMap {
    'queue:recent': { args: { count?: number | undefined };
      result: CallView[]; };
  }

  // Every slice in `rendererSlices` needs an entry here.
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions -- declaration merging requires interface
  interface RendererStateMap {
    queue: QueueState;
    desks: DesksState;
  }
}
