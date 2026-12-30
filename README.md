# Example plugin: queue

An example plugin for [catode](https://github.com/catodehq/catode). It turns a display into a number display for a waiting room, and uses most parts of the plugin API.

![The board with the current number, its desk and the previous numbers](docs/board.png)

When a number is called, a banner appears for a few seconds on top of whatever the display shows:

![A welcome page with the banner of a new number at the bottom](docs/banner.png)

The documentation explains how to [create a plugin](https://catode.cloudflare3438.workers.dev/plugin-development/create-a-plugin/) step by step, with a smaller version of this plugin.

## Try it

The plugin uses new parts of the plugin API. It needs the next release of catode and doesn't work with 0.6.1.

You need Node.js 22 or later. If a catode gateway is already running on this computer, stop it with `catode gateway stop`, because both use the same ports.

```sh
git clone https://github.com/catodehq/plugin-example-queue.git
cd plugin-example-queue
npm install
npm run build
npx catode plugins install --link .
npx catode gateway
```

In a second terminal, create a desk, show the board and call a number. To see it on a display, start a [renderer](https://catode.cloudflare3438.workers.dev/getting-started/installation/#install-the-renderer).

```sh
npx catode desks create '{"name":"desk-1","title":"Desk 1"}'
npx catode command outputs:display '{"output":"main","channel":"queue:board"}'
npx catode desks call desk-1
```

To use the plugin in an existing installation, run `catode plugins install .` in this directory after `npm install`, and restart the gateway. This also builds the plugin.

## Usage

| Task | Command |
|---|---|
| Call the next number | `catode queue-next` |
| Call the next number to a desk | `catode desks call desk-1` |
| Call a specific number | `catode command queue:set '{"number":42}'` |
| Reset the queue at a specific time | `catode command queue:reset '{"until":"18:00"}'` |
| Manage desks | `catode desks`, or the page **Desks** in the web UI |
| Change the texts and the banner | **Settings** in the web UI |

The range of the numbers is in the [configuration file](https://catode.cloudflare3438.workers.dev/administration/configuration/):

```json
{
  "queue": { "first": 100, "last": 199 }
}
```

## Where to find what

The comments in the code explain how the parts work together and why they are written this way. Start with `src/queuePlugin.ts`.

| File | Content | Documentation |
|---|---|---|
| [`src/queuePlugin.ts`](src/queuePlugin.ts) | The plugin object, which puts the parts together | [Plugin structure](https://catode.cloudflare3438.workers.dev/plugin-development/plugin-structure/) |
| [`src/queue.ts`](src/queue.ts) | State, commands, a timer, a query and a method | [State and commands](https://catode.cloudflare3438.workers.dev/plugin-development/state-and-commands/) |
| [`src/types.ts`](src/types.ts) | Types of the commands, events and slices | [Type declarations](https://catode.cloudflare3438.workers.dev/plugin-development/state-and-commands/#type-declarations) |
| [`src/schemas.ts`](src/schemas.ts) | Configuration, settings and desks | [Configuration and settings](https://catode.cloudflare3438.workers.dev/plugin-development/configuration-and-settings/) |
| [`src/board.ts`](src/board.ts), [`page/board.js`](page/board.js) | A channel, which is updated without reloading the page | [Provide channels](https://catode.cloudflare3438.workers.dev/plugin-development/provide-channels/) |
| [`src/banner.ts`](src/banner.ts), [`page/banner.js`](page/banner.js) | A layer, which extends the renderer with an announcement | [Extend the renderer](https://catode.cloudflare3438.workers.dev/plugin-development/extend-the-renderer/) |
| [`src/desks.ts`](src/desks.ts) | A collection of objects with commands, REST endpoints, a CLI command and a page in the web UI | [Collections](https://catode.cloudflare3438.workers.dev/plugin-development/collections/) |
| [`src/routes.ts`](src/routes.ts) | Additional routes of the REST API | [Routes](https://catode.cloudflare3438.workers.dev/plugin-development/api-cli-and-web-ui/#routes) |
| [`src/queueNextTool.ts`](src/queueNextTool.ts) | The command `catode queue-next` | [CLI commands](https://catode.cloudflare3438.workers.dev/plugin-development/api-cli-and-web-ui/#cli-commands) |
| `src/*.test.ts` | Tests that run the plugin in a gateway | [Testing](https://catode.cloudflare3438.workers.dev/plugin-development/testing/) |

## Development

| Command | Purpose |
|---|---|
| `npm run dev` | Build the plugin after every change. Restart the gateway to load it. |
| `npm run lint` | Check the code style, which is the same as in catode |
| `npm run format` | Fix the code style |
| `npm run typecheck` | Check the types |
| `npm test` | Run the tests |

## License

MIT
