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
          label="Message for you comes last"
          hint="New agents write the message meant for you as the last message of a turn, so Chat display > Collapse turns keeps it outside the fold at full size. Turn off to stop adding that rule. Applies to agents opened after the change."
          value={settings.values.orderLast}
          disabled={settings.saving}
          onValueChange={(orderLast: boolean) => void settings.save({ ...settings.values, orderLast }, settings.revision)}
        />
        <SettingsSwitch
          label="Show agent-to-agent rows"
          hint="Off: messages agents send each other for the coordinator (bus deliveries and replies marked [agent]) are not drawn at all. On: they show as one line each, tap to read."
          value={settings.values.showAgentRows}
          disabled={settings.saving}
          onValueChange={(showAgentRows: boolean) => void settings.save({ ...settings.values, showAgentRows }, settings.revision)}
        />
      </SettingsCard>
      {settings.saveError ? <Text accessibilityRole="alert" style={{ color: theme.colors.statusDanger }}>{settings.saveError}</Text> : null}
    </SettingsSection>
  );
}
