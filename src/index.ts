// The entry file of the package. Catode loads the export `plugin`.
// The types are for other plugins that use the state of this one.

export { queuePlugin as plugin } from './queuePlugin';
export type {
  Call,
  CallView,
  Desk,
  DesksState,
  QueueState,
} from './types';
