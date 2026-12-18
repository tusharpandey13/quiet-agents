import type { PluginServerContext } from "@getpaseo/plugin/server";
import { PEER_RULE } from "./shared/quiet";
import { quietSettings } from "./shared/settings";

export default function contribute(server: PluginServerContext) {
  server.registerSettings(quietSettings);
  // Every agent learns the [peer] marker; the client entry collapses replies that carry it.
  server.addHook("agent.open.before", async ({ request }) => ({
    ...request,
    appendSystemPrompt: [...(request.appendSystemPrompt ?? []), PEER_RULE],
  }));
  return () => {};
}
