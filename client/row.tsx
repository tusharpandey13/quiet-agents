// One muted line per machine item; tap to read the whole text. Agent ids show as agent names.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useAgent, useAgents, useSettings, type PluginTimelineItemProps } from "@getpaseo/plugin/client";
import { quietSettings } from "../shared/settings";
import { splitIds, summary, type Row } from "../shared/quiet";

/** An agent id shown as the agent's current name; before the agent is known, a short form. */
function AgentName({ id }: { id: string }) {
  const title = useAgent(id, (a) => a.title);
  return <Text>{title || `agent ${id.slice(0, 8)}`}</Text>;
}

/** An 8-character id prefix (bus frames) shown as the name of the one agent whose id starts with it; unknown or ambiguous stays as written. */
function ShortAgentName({ prefix }: { prefix: string }) {
  const found = useAgents({ where: (a) => a.id.toLowerCase().startsWith(prefix.toLowerCase()) });
  const title = useAgent(found[0] ?? "", (a) => a.title);
  return <Text>{found.length === 1 && title ? title : prefix}</Text>;
}

/** Text with each agent id replaced by that agent's name. */
function Named({ text }: { text: string }) {
  return (
    <>
      {splitIds(text).map((part, n) => (typeof part === "string" ? part : part.short ? <ShortAgentName key={n} prefix={part.id} /> : <AgentName key={n} id={part.id} />))}
    </>
  );
}

export function QuietRow({ item, theme }: PluginTimelineItemProps<Row>) {
  const [open, setOpen] = useState(false);
  const settings = useSettings(quietSettings);
  const c = theme.colors;
  // Agent-only traffic draws nothing unless its class is switched on. Unread settings count as off.
  const cls = item.data.hide;
  const v = settings.status === "ready" ? settings.values : null;
  const shown = cls === undefined || (v !== null && (cls === "message" ? v.showAgentMessages : cls === "bus" ? v.showBus : cls === "reply" ? v.showReplies : cls === "notice" ? v.showNotices : v.showHeartbeats));
  if (!shown) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}>
      <View style={{ paddingVertical: 4, paddingHorizontal: 12, gap: 6 }}>
        <Text numberOfLines={open ? undefined : 1} style={{ color: c.foregroundMuted, fontSize: 13 }}>
          <Named text={summary(item.data)} />
        </Text>
        {open ? (
          <View style={{ padding: 10, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface1 }}>
            <Text selectable style={{ color: c.foreground, fontSize: 13 }}>
              <Named text={item.data.text} />
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
