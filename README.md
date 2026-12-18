# quiet-agents

A Paseo plugin that cuts the noise of agents talking to each other. It changes only what appears on screen. Agents still receive every message.

## What it shows

The person's own messages and the agent's replies to the person always show in full. Everything else that is not for the person is out of the way: one muted line per item, or inside Paseo's turn fold. Tap a line to read its full text. Nothing is deleted.

- A message from another agent: `⇄ <sender> · <first line>`.
- A machine notice in a user turn (starts with `[agent]`, `[sentinel]`, or Paseo's agent-message wrapper): `⇄ notice · <first line>`.
- A reply that starts with `[agent]`: `↩ to agent · <first line>`.
- A heartbeat (a scheduled prompt): `⏱ <schedule> · <prompt>`.
- "Errored", "needs permission" and "closed" notices: one muted line.
- Agents show by name, never by id: an agent id anywhere in these lines, in the collapsed line or the expanded text, is replaced by that agent's current name (`agent` plus the first eight characters while the app has not loaded it).
- Hidden outright: "agent finished" notices, a reply of just `·`, and an `[agent]` reply with nothing after the marker.

## The marker rule

The plugin appends one rule to each system prompt: a message not meant for the person looking at the screen starts with `[agent]` (`[peer]` is also accepted). Messages for the person carry no marker and show normally. Only the start of a message counts, so `[agent]` in the middle of a message, or after a leading space, does not collapse it. A message *you* type that starts with `[agent]` or `[sentinel]` would show as a line too, since the app gives the plugin no sender for user messages.

With the plugin on, the rule is added to every new session and goes to the AI provider as part of the system prompt.

## The ordering rule (setting)

Settings > Plugins > Quiet agents > "Message for you comes last", stored per host, on by default. It is meant for Paseo's Chat display "Collapse turns", which folds each turn up to its last message. With it on, each new agent also gets a rule: in a turn with a message for the person, that message comes last and any `[agent]` notes come before it. A trailing `[agent]` note would otherwise be the turn's last message, and the fold would swallow the message for the person. Now the fold holds the tool calls, reasoning, messages to other agents and `[agent]` notes (tap it to see them), and the message for the person shows below it at full size.

Turn it off to stop adding the rule. Agents opened before a change keep the rules they started with until they restart.

## Limits, from Paseo 0.20.1

- Your own message is never inside a turn's fold: Paseo keeps the message that starts a turn outside it, and keeps any user message inside a turn visible even when the fold is closed.
- A reply to you can still land inside a fold: when it is not the last message of its turn (an agent wrote something after it), or when the agent started before the ordering rule was added. A turn still running is never folded.
- A turn started by another agent's message is not folded. Paseo folds a turn only when it starts with a native message or tool call, and a `⇄` line is a plugin row. Such a turn shows as the `⇄` line, Paseo's tool-group line(s) and `↩` lines, each one line tall.
- Inside an expanded fold, Paseo lists tool calls one by one; a plugin cannot group them into sub-folds.
- Plugin rows made from a reply still count as the turn's last message, so the plugin cannot keep a trailing `[agent]` note inside the fold by itself. It relies on the ordering rule.
- An id that appears only as a short form (for example four hex digits) is not resolved; full agent ids are.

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
