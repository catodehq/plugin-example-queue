import {
  cmd,
  gatewayClient,
} from '@catode/catode';
import type { Tool } from '@catode/catode';

/**
 * `catode queue-next`, a shorter form of `catode command queue:next`. With `--desk`, it runs `queue:call-desk`.
 *
 * It runs in its own process, not in the gateway. It has no access to the state and uses the REST API instead.
 */
export const queueNextTool: Tool = {
  name: 'queue-next',
  description: 'Call the next number. Requires a running gateway.',
  builder: (yargs) => yargs.option(
    'desk',
    {
      type: 'string',
      describe: 'Name of the desk',
    },
  ),
  async run(
    argv,
    ctx,
  ) {
    // Takes the address from the configuration, and the token from the environment variable `CATODE_TOKEN`.
    const gateway = await gatewayClient(ctx.argv);
    const desk = argv['desk'];
    const response = typeof desk === 'string'
      ? await gateway.commands.execute(cmd(
          'queue:call-desk',
          { name: desk },
        ))
      : await gateway.commands.execute(cmd(
          'queue:next',
          {},
        ));
    if (!response.ok) {
      process.stderr.write(`error: ${response.error}\n`);
      return 1;
    }
    // Only the number, so that scripts can use the output. The return value is the exit code.
    process.stdout.write(`${String(response.data.number)}\n`);
    return 0;
  },
};
