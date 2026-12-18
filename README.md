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

## Quiet agent turns (setting)

Settings > Plugins > Quiet agents > "Quiet agent turns", stored per host, off by default. It is meant for Paseo's Chat display "Collapse turns", which folds each turn up to its last message. With it on:

- Each new agent also gets an ordering rule: in a turn with a message for the person, that message comes last and any `[agent]` notes come before it. A trailing `[agent]` note would otherwise be the turn's last message, and the fold would swallow the message for the person. Now the fold holds the tool calls, reasoning, messages to other agents and `[agent]` notes (tap it to see them), and the message for the person shows below it at full size.
- A `⇄` line whose message carried only the sender's id shows the sender's current name.

Agents opened before the change keep their old rules until they restart. With the setting off, the plugin behaves as described above.

Limits, from Paseo 0.20.1:

- A turn started by another agent's message is not folded. Paseo folds a turn only when it starts with a native message or tool call, and a `⇄` line is a plugin row. Such a turn shows as the `⇄` line, Paseo's tool-group line(s) and `↩` lines, each one line tall.
- Inside an expanded fold, Paseo lists tool calls one by one; a plugin cannot group them into sub-folds.
- Plugin rows made from a reply still count as the turn's last message, so the plugin cannot keep a trailing `[agent]` note inside the fold by itself. It relies on the ordering rule.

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
npm test
```

## License

MIT
