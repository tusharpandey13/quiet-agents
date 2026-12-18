# quiet-agents

Display only; agents still receive every message.

- A message from another agent shows as one muted line, `⇄ <sender> · <first line>`. Tap it to read the whole text.
- "Agent finished" notices are hidden.
- A heartbeat shows as one muted line, `⏱ <schedule> · <prompt>`.
- "Errored", "needs permission" and "closed" notices show as one muted line.
- A reply of just `·` is hidden.
- Each system prompt gets one rule: a message not meant for the person looking at the screen starts with `[agent]` (`[peer]` also accepted). Such messages show as one collapsed line, `↩ to agent · …`, and vanish when nothing follows the marker. Messages for the person carry no marker.
