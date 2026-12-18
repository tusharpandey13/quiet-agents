import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import { useSettings } from "@getpaseo/plugin/client";
import { SettingsCard, SettingsSection, SettingsSwitch } from "@getpaseo/plugin/client/ui";
import { useEffect } from "react";
import { ActivityIndicator, Text } from "react-native";
import { quietSettings } from "../shared/settings";
import { setQuiet } from "./quiet-setting";

export function QuietSettings({ theme }: PluginSurfaceProps) {
  const settings = useSettings(quietSettings);
  const value = settings.status === "ready" ? settings.values.quietTurns : undefined;
  useEffect(() => { if (value !== undefined) setQuiet(value); }, [value]);

  if (settings.status === "loading") return <ActivityIndicator accessibilityLabel="Loading settings" color={theme.colors.foregroundMuted} />;
  if (settings.status !== "ready") return <Text style={{ color: theme.colors.statusDanger }}>{settings.error}</Text>;
  return (
    <SettingsSection title="Agent chats">
      <SettingsCard>
        <SettingsSwitch
          label="Quiet agent turns"
          hint="Agent-to-agent traffic shows as one muted line per turn, or nothing. Messages for you show normally. Works with Settings > General > Chat display > Collapse turns. Reopen a chat after changing this."
          value={settings.values.quietTurns}
          disabled={settings.saving}
          onValueChange={(quietTurns: boolean) => void settings.save({ ...settings.values, quietTurns }, settings.revision)}
        />
      </SettingsCard>
      {settings.saveError ? <Text accessibilityRole="alert" style={{ color: theme.colors.statusDanger }}>{settings.saveError}</Text> : null}
    </SettingsSection>
  );
}
