import type { PluginServerContext } from "@getpaseo/plugin/server";
import { ORDER_RULE, PEER_RULE } from "./shared/quiet";
import { quietSettings } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(quietSettings);
  // Every agent learns the [agent] marker; the client entry collapses replies that carry it.
  // Unless turned off, agents also put the message for the person last, so the turn fold keeps it outside.
  server.addHook("agent.open.before", async ({ request }) => {
    let orderLast = true;
    try {
      const s = await settings.read();
      if (s.status === "ready") orderLast = s.values.orderLast;
    } catch { /* Unreadable settings: keep the default (on). */ }
    return {
      ...request,
      appendSystemPrompt: [...(request.appendSystemPrompt ?? []), PEER_RULE, ...(orderLast ? [ORDER_RULE] : [])],
    };
  });
  return () => {};
}
