/**
 * The layer `queue:banner`, which announces each new number for a few seconds.
 *
 * Layers extend the renderer itself, like the lock screen and the notifications of catode. The banner is a layer
 * and not a channel, because it must appear on every display, regardless of the content that users have chosen.
 *
 * A layer is visible as long as the plugin provides it. Whether that is the case is stored in a slice of its
 * own. This way, every reason to show or hide the banner is an event, and a single function updates the layer.
 *
 * As a part of the renderer, the page of a layer can read the state. It gets the slices `queue` and `desks`.
 */

import {
  cmd,
  createReducer,
  durationMs,
  z,
} from '@catode/catode';
import type { PluginContext } from '@catode/catode';
import type {
  BannerState,
  QueueConfig,
  QueueSettings,
  QueueState,
} from './types';

const HIDE_TIMER = 'queue:hide-banner';

export function registerBanner(context: PluginContext<QueueConfig>): void {
  const banner = context.store.register<BannerState>({
    name: 'queue-banner',
    initialState: { visible: false },
    persistent: false, // A banner from before a restart is out of date.
    reducer: createReducer<BannerState>({
      'queue:banner-shown': (state) => {
        state.visible = true;
      },
      'queue:banner-hidden': (state) => {
        state.visible = false;
      },
      'queue:cleared': (state) => {
        state.visible = false;
      },
    }),
  });

  context.commands.register({
    name: 'queue:hide-banner',
    description: 'Hide the banner before its time is over',
    schema: z.object({}),
    handler: () => {
      context.scheduler.cancel(HIDE_TIMER);
      if (banner.get().visible) {
        context.bus.emit(
          'queue:banner-hidden',
          {},
        );
      }
    },
  });
}

/** Shows a layer on every display when a number is called, and removes it after `bannerDuration`. */
export function startBanner(
  context: PluginContext<QueueConfig>,
  settings: QueueSettings,
): void {
  const queue = context.store.slice<QueueState>('queue');
  const banner = context.store.slice<BannerState>('queue-banner');

  const provideBanner = (): void => {
    context.methods.layers.provide(
      context,
      banner.get().visible
        ? [
            {
              name: 'banner',
              page: 'banner.html',
              // In percent of the display. The banner covers the bottom of it.
              y: 78,
              height: 22,
              env: { title: settings.get().title },
              slices: [
                'queue',
                'desks',
              ],
            },
          ]
        : [],
    );
  };

  const announce = (): void => {
    const {
      banner: enabled,
      bannerDuration,
    } = settings.get();
    if (!enabled) {
      return;
    }
    context.bus.emit(
      'queue:banner-shown',
      {},
    );
    // If the next number is called while the banner is visible, this restarts the timer.
    // The timer isn't saved, because the banner isn't either.
    context.scheduler.scheduleOnce({
      id: HIDE_TIMER,
      delayMs: durationMs(bannerDuration) ?? 0,
      command: cmd(
        'queue:hide-banner',
        {},
      ),
    });
  };

  // Subscribe to the state instead of the event `queue:called`: event handlers run before the state is updated.
  const unsubscribeBanner = banner.subscribe(
    (state) => state.visible,
    provideBanner,
  );
  const unsubscribeQueue = queue.subscribe(
    // Every call is a new object, so this also runs if the same number is called twice.
    (state) => state.calls[0],
    // There is no call after a reset.
    (call) => {
      if (call !== undefined) {
        announce();
      }
    },
  );

  // End the subscriptions when the plugin stops.
  context.onCleanup(unsubscribeBanner);
  context.onCleanup(unsubscribeQueue);
}
