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
    context.scheduler.scheduleOnce({
      id: HIDE_TIMER,
      delayMs: durationMs(bannerDuration) ?? 0,
      command: cmd(
        'queue:hide-banner',
        {},
      ),
    });
  };

  context.onCleanup(banner.subscribe(
    (state) => state.visible,
    provideBanner,
  ));
  context.onCleanup(queue.subscribe(
    (state) => state.calls[0],
    (call) => {
      if (call !== undefined) {
        announce();
      }
    },
  ));
}
