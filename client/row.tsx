// One muted line per agent-to-agent message; tap to read the whole text.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { PluginTimelineItemProps } from "@getpaseo/plugin/client";
import { summary, type Row } from "../shared/quiet";

export function QuietRow({ item, theme }: PluginTimelineItemProps<Row>) {
  const [open, setOpen] = useState(false);
  const c = theme.colors;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}>
      <View style={{ paddingVertical: 4, paddingHorizontal: 12, gap: 6 }}>
        <Text numberOfLines={open ? undefined : 1} style={{ color: c.foregroundMuted, fontSize: 13 }}>
          {summary(item.data)}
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
