import { Text, View } from "react-native";
import type { UpdateInfo } from "../lib/channel";

export function ChannelBadge({ info }: { info: UpdateInfo }) {
  return (
    <View testID="channel-badge" style={{ padding: 12, borderRadius: 8, backgroundColor: info.channel === "experiment" ? "#fde68a" : "#bfdbfe" }}>
      <Text testID="badge-channel" style={{ fontWeight: "700" }}>Channel: {info.channel}</Text>
      <Text testID="badge-label">Release: {info.label}</Text>
      <Text testID="badge-update">Update: {info.updateId ? info.updateId.slice(0, 8) : "embedded"}</Text>
    </View>
  );
}
