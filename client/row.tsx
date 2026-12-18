// One muted line per agent-to-agent message; tap to read the whole text.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useAgent, useSettings, type PluginTimelineItemProps } from "@getpaseo/plugin/client";
import { summary, type Row } from "../shared/quiet";
import { quietSettings } from "../shared/settings";

/** With "Quiet agent turns" on: the sender's name when the message carried only an id. Undefined keeps the stored sender. */
function useSenderName(r: Row): string | undefined {
  const settings = useSettings(quietSettings);
  const quiet = settings.status === "ready" && settings.values.quietTurns;
  const id = r.senderId ?? "";
  const live = useAgent(id, (a) => a.title);
  if (!quiet || !id || r.sender !== id) return undefined;
  return live || `agent ${id.slice(0, 8)}`;
}

export function QuietRow({ item, theme }: PluginTimelineItemProps<Row>) {
  const [open, setOpen] = useState(false);
  const name = useSenderName(item.data);
  const c = theme.colors;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}>
      <View style={{ paddingVertical: 4, paddingHorizontal: 12, gap: 6 }}>
        <Text numberOfLines={open ? undefined : 1} style={{ color: c.foregroundMuted, fontSize: 13 }}>
          {summary(item.data, name)}
        </Text>
        {open ? (
          <View style={{ padding: 10, borderRadius: 8, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface1 }}>
            <Text selectable style={{ color: c.foreground, fontSize: 13 }}>{item.data.text}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
