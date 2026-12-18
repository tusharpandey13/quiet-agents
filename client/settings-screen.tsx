import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import { useSettings } from "@getpaseo/plugin/client";
import { SettingsCard, SettingsSection, SettingsSwitch } from "@getpaseo/plugin/client/ui";
import { ActivityIndicator, Text } from "react-native";
import { quietSettings } from "../shared/settings";

export function QuietSettings({ theme }: PluginSurfaceProps) {
  const settings = useSettings(quietSettings);
  if (settings.status === "loading") return <ActivityIndicator accessibilityLabel="Loading settings" color={theme.colors.foregroundMuted} />;
  if (settings.status !== "ready") return <Text style={{ color: theme.colors.statusDanger }}>{settings.error}</Text>;
  return (
    <SettingsSection title="Agent chats">
      <SettingsCard>
        <SettingsSwitch
          label="Quiet agent turns"
          hint="For Chat display > Collapse turns. Agents write the message for you last in a turn, so the turn's fold keeps it outside at full size; their [agent] notes stay inside the fold. Peer lines show the sender's name. Applies to agents opened after the change."
          value={settings.values.quietTurns}
          disabled={settings.saving}
          onValueChange={(quietTurns: boolean) => void settings.save({ ...settings.values, quietTurns }, settings.revision)}
        />
      </SettingsCard>
      {settings.saveError ? <Text accessibilityRole="alert" style={{ color: theme.colors.statusDanger }}>{settings.saveError}</Text> : null}
    </SettingsSection>
  );
}
