import { settingsRpc } from "@getpaseo/plugin";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { QuietRow } from "./client/row";
import { setQuiet, isQuiet } from "./client/quiet-setting";
import { QuietSettings } from "./client/settings-screen";
import { quietSettings } from "./shared/settings";
import { ROW_KIND, ROW_VERSION, rowSchema, transformAssistant, transformToolCall } from "./shared/quiet";

export default function contribute(client: PluginClientContext) {
  // Transformers are synchronous: read the setting into a variable now, and again each minute (other devices may change it).
  let stopped = false;
  const refresh = async () => {
    try {
      const r = await client.rpc(settingsRpc(quietSettings.id).read, {});
      if (!stopped && r.status === "ready") setQuiet((r.values as { quietTurns?: boolean }).quietTurns !== false);
    } catch { /* Keep the last value through a disconnect. */ }
  };
  void refresh();
  const timer = setInterval(() => void refresh(), 60_000);

  const offs = [
    client.addSettingsScreen({ id: "quiet-turns", title: "Quiet agents", icon: "BellOff", Component: QuietSettings }),
    client.addTimelineTransformer({ id: "quiet-agents-tool-call", query: { itemType: "tool_call" }, transform: ({ item }) => transformToolCall(item, isQuiet()) }),
    client.addTimelineTransformer({ id: "quiet-agents-ack", query: { itemType: "assistant_message" }, transform: ({ item }) => transformAssistant(item, isQuiet()) }),
    client.addTimelineRenderer({ kind: ROW_KIND, version: ROW_VERSION, schema: rowSchema, Component: QuietRow }),
  ];
  return () => {
    stopped = true;
    clearInterval(timer);
    for (const off of offs) void off();
  };
}
