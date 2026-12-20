import { useEffect, useState } from "react";
import { ScrollView, Text } from "react-native";
import { ChannelBadge } from "../components/ChannelBadge";
import { DrillForm } from "../components/DrillForm";
import type { UpdateInfo } from "../lib/channel";
import { logDrill, reportEvent } from "../lib/events";
import { config, getUpdateInfo } from "../lib/runtime";

// Seeded demo athlete (supabase/seed.sql)
const ATHLETE_ID = "11111111-1111-4111-8111-111111111111";

export default function Home() {
  const [info, setInfo] = useState<UpdateInfo>({ channel: config.channel, updateId: null, label: "checking…", source: "embedded" });
  const [drills, setDrills] = useState<string[]>([]);

  useEffect(() => {
    getUpdateInfo().then((i) => {
      setInfo(i);
      void reportEvent(ATHLETE_ID, i.channel, i.updateId, "app_open");
    });
  }, []);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text accessibilityRole="header" style={{ fontSize: 24, fontWeight: "700" }}>Training Log</Text>
      <ChannelBadge info={info} />
      <DrillForm
        onSubmit={(kind, reps) => {
          setDrills((d) => [`${kind} x ${reps}`, ...d]);
          void logDrill(ATHLETE_ID, kind, reps);
          void reportEvent(ATHLETE_ID, info.channel, info.updateId, "drill_logged");
        }}
      />
      {drills.map((d, i) => (
        <Text key={i} testID="drill-item">{d}</Text>
      ))}
    </ScrollView>
  );
}
