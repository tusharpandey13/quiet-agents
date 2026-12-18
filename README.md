# quiet-agents

A Paseo plugin that cuts the noise of agents talking to each other. It changes only what appears on screen. Agents still receive every message.

## What it shows

- A message from another agent appears as one muted line, `⇄ <sender> · <first line>`. Tap it to read the whole text.
- "Agent finished" notices are hidden.
- A heartbeat (a scheduled prompt) appears as one muted line, `⏱ <schedule> · <prompt>`.
- "Errored", "needs permission" and "closed" notices appear as one muted line.
- A reply of just `·` is hidden.

## The marker rule

The plugin appends one rule to each system prompt: a message not meant for the person looking at the screen starts with `[agent]` (`[peer]` is also accepted). Such a message shows as one collapsed line, `↩ to agent · …`, and disappears when nothing follows the marker. Messages for the person carry no marker and show normally.

With the plugin on, the rule is added to every new session and goes to the AI provider as part of the system prompt.

## Install

```bash
paseo plugin add tusharpandey13/quiet-agents
```

Requires Paseo 0.20.1 or later. Until the registry listing is live, install straight from GitHub:

```bash
paseo plugin add git:tusharpandey13/quiet-agents
```

## Disable or remove

```bash
paseo plugin ls
paseo plugin remove quiet-agents
```

Sessions started with the plugin on keep the marker rule until you restart them.

## Development

```bash
npm install
npm run typecheck
```

## License

MIT
