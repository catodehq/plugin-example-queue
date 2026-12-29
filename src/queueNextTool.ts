import { gatewayClient } from '@catode/catode';
import type { Tool } from '@catode/catode';

/** `catode queue-next`. It runs in its own process and sends the command to the gateway. */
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
    const gateway = await gatewayClient(ctx.argv);
    const desk = argv['desk'];
    const response = await gateway.request(
      '/commands',
      {
        method: 'POST',
        body: { 'queue:next': { desk } },
      },
    );
    if (!response.ok) {
      process.stderr.write(`error: ${response.error}\n`);
      return 1;
    }
    const { result } = response.data as { result: { number: number } };
    process.stdout.write(`${String(result.number)}\n`);
    return 0;
  },
};
