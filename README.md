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

Settings > Plugins > Quiet agents > "Quiet agent turns", on by default, stored per host. Display only. With it on:

- A reply that starts with `[agent]` is hidden entirely, so the message written for the person is the turn's last message and Paseo's "Collapse turns" (Settings > General > Chat display) keeps it outside the fold at full size.
- Tool calls that message another agent or schedule a wake-up (`send_agent_prompt`, `message_agent`, `wake_at`, `SendMessage`) are hidden, unless the call failed.
- Messages from other agents and heartbeats are left to Paseo, which shows them as a message that starts a turn and folds the rest of the turn into one summary line. A plugin row cannot start a turn, so the muted `⇄` and `⏱` rows are used only when the setting is off.
- Errors, "needs permission" and "closed" notices stay visible.

Limits: the fold itself is Paseo's, so it needs Chat display set to "Collapse turns". A turn made only of `[agent]` replies has no message left to anchor the fold, so Paseo shows its usual per-run tool groups there. Paseo does not pass rows added by other plugins to transformers, so they cannot be hidden. Reopen a chat after changing the setting. With the setting off, the plugin behaves as described above.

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
