import {
  defaultPlugins,
  PluginManager,
} from '@catode/catode';
import type {
  ChannelDefinition,
  DeepReadonly,
  LayerDefinition,
} from '@catode/catode';
import { createTestHarness } from '@catode/catode/testing';
import type { TestHarness } from '@catode/catode/testing';
import { queuePlugin } from './queuePlugin';

export type TestGateway = TestHarness & {
  channel: (name: string) => DeepReadonly<ChannelDefinition> | undefined;
  layer: (name: string) => DeepReadonly<LayerDefinition> | undefined;
  stop: () => Promise<void>;
};

/**
 * For tests: starts the queue plugin and the plugins it depends on, without servers.
 *
 * The tests run real commands and check the resulting state. No part of catode is mocked.
 */
export async function startGateway(config: Record<string, unknown> = {}): Promise<TestGateway> {
  const plugins = [
    ...defaultPlugins.filter(({ name }) => queuePlugin.dependencies?.includes(name)),
    queuePlugin,
  ];
  const harness = await createTestHarness({
    plugins,
    configRaw: { queue: config },
  });
  // The harness contains the store, the bus and so on. The manager runs `onRegister` and `onStart` of the plugins.
  const manager = new PluginManager(harness.managerContext);
  for (const plugin of plugins) {
    manager.register(plugin);
  }
  await manager.setupAll();
  await manager.startAll();
  return {
    ...harness,
    channel: (name) => harness.store.slice<Record<string, ChannelDefinition>>('channels').get()[name],
    layer: (name) => harness.store.slice<Record<string, LayerDefinition>>('layers').get()[name],
    stop: async () => {
      await manager.stopAll();
      await harness.cleanup();
    },
  };
}
