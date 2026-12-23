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
          label="Show agent prompts"
          hint="Off: prompts that one agent sends another directly (the ⇄ lines) are not drawn at all (the receiving agent still gets the full text). On: one line each, tap to read."
          value={settings.values.showAgentMessages}
          disabled={settings.saving}
          onValueChange={(showAgentMessages: boolean) => void settings.save({ ...settings.values, showAgentMessages }, settings.revision)}
        />
        <SettingsSwitch
          label="Show bus deliveries"
          hint="Off: messages that agents send each other through the bus are not drawn at all (the receiving agent still gets the full text). On: one line each, tap to read."
          value={settings.values.showBus}
          disabled={settings.saving}
          onValueChange={(showBus: boolean) => void settings.save({ ...settings.values, showBus }, settings.revision)}
        />
        <SettingsSwitch
          label="Show replies to agents"
          hint="Off: replies an agent marks [agent] are not drawn. On: one line each."
          value={settings.values.showReplies}
          disabled={settings.saving}
          onValueChange={(showReplies: boolean) => void settings.save({ ...settings.values, showReplies }, settings.revision)}
        />
        <SettingsSwitch
          label="Show agent notices"
          hint="Off: machine notices ([agent], [sentinel], alarm and wake tags, agent message wrappers) are not drawn. On: one line each."
          value={settings.values.showNotices}
          disabled={settings.saving}
          onValueChange={(showNotices: boolean) => void settings.save({ ...settings.values, showNotices }, settings.revision)}
        />
        <SettingsSwitch
          label="Show heartbeats"
          hint="Off: scheduled heartbeat wakes are not drawn. On: one line each."
          value={settings.values.showHeartbeats}
          disabled={settings.saving}
          onValueChange={(showHeartbeats: boolean) => void settings.save({ ...settings.values, showHeartbeats }, settings.revision)}
        />
      </SettingsCard>
      {settings.saveError ? <Text accessibilityRole="alert" style={{ color: theme.colors.statusDanger }}>{settings.saveError}</Text> : null}
    </SettingsSection>
  );
}
