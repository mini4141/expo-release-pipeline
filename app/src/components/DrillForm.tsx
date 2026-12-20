import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

export function DrillForm({ onSubmit }: { onSubmit: (kind: string, reps: number) => void }) {
  const [kind, setKind] = useState("");
  const [reps, setReps] = useState("");
  const valid = kind.trim().length > 0 && Number(reps) > 0;
  return (
    <View style={{ gap: 8 }}>
      <TextInput testID="drill-kind" placeholder="Drill (e.g. sprint)" value={kind} onChangeText={setKind} style={{ borderWidth: 1, padding: 8 }} />
      <TextInput testID="drill-reps" placeholder="Reps" keyboardType="numeric" value={reps} onChangeText={setReps} style={{ borderWidth: 1, padding: 8 }} />
      <Pressable
        testID="drill-quick-sprint"
        accessibilityRole="button"
        onPress={() => onSubmit("sprint", 5)}
        style={{ padding: 12, backgroundColor: "#2563eb", borderRadius: 8 }}
      >
        <Text style={{ color: "white", textAlign: "center" }}>Quick sprint (5 reps)</Text>
      </Pressable>
      <Pressable
        testID="drill-submit"
        accessibilityRole="button"
        disabled={!valid}
        onPress={() => {
          onSubmit(kind.trim(), Number(reps));
          setKind("");
          setReps("");
        }}
        style={{ padding: 12, backgroundColor: valid ? "#16a34a" : "#9ca3af", borderRadius: 8 }}
      >
        <Text style={{ color: "white", textAlign: "center" }}>Log drill</Text>
      </Pressable>
    </View>
  );
}
