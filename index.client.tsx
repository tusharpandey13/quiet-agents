import type { PluginClientContext } from "@getpaseo/plugin/client";
import { QuietRow } from "./client/row";
import { QuietSettings } from "./client/settings-screen";
import { ROW_KIND, ROW_VERSION, rowSchema, transformAssistant, transformToolCall, transformUser } from "./shared/quiet";

export default function contribute(client: PluginClientContext) {
  const offs = [
    client.addSettingsScreen({ id: "quiet-turns", title: "Quiet agents", icon: "BellOff", Component: QuietSettings }),
    client.addTimelineTransformer({ id: "quiet-agents-tool-call", query: { itemType: "tool_call" }, transform: ({ item }) => transformToolCall(item) }),
    client.addTimelineTransformer({ id: "quiet-agents-ack", query: { itemType: "assistant_message" }, transform: ({ item }) => transformAssistant(item) }),
    client.addTimelineTransformer({ id: "quiet-agents-notice", query: { itemType: "user_message" }, transform: ({ item }) => transformUser(item) }),
    client.addTimelineRenderer({ kind: ROW_KIND, version: ROW_VERSION, schema: rowSchema, Component: QuietRow }),
  ];
  return () => {
    for (const off of offs) void off();
  };
}
