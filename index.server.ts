import type { PluginServerContext } from "@getpaseo/plugin/server";
import { ORDER_RULE, PEER_RULE } from "./shared/quiet";
import { quietSettings } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(quietSettings);
  // Every agent learns the [agent] marker; the client entry collapses replies that carry it.
  // With "Quiet agent turns" on, agents also put the message for the person last, so the turn fold keeps it outside.
  server.addHook("agent.open.before", async ({ request }) => {
    let quiet = false;
    try {
      const s = await settings.read();
      quiet = s.status === "ready" && s.values.quietTurns;
    } catch { /* Unreadable settings: behave as off. */ }
    return {
      ...request,
      appendSystemPrompt: [...(request.appendSystemPrompt ?? []), PEER_RULE, ...(quiet ? [ORDER_RULE] : [])],
    };
  });
  return () => {};
}
