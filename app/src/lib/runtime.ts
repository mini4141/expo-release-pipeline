import Constants from "expo-constants";
import * as Updates from "expo-updates";
import { Platform } from "react-native";
import { checkChannel, type UpdateInfo } from "./channel";

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string>;

export const config = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? extra.supabaseUrl ?? "http://127.0.0.1:54321",
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? "",
  updatesUrl: process.env.EXPO_PUBLIC_UPDATES_URL ?? "http://127.0.0.1:3100",
  channel: process.env.EXPO_PUBLIC_CHANNEL ?? "production",
  runtimeVersion: process.env.EXPO_PUBLIC_RUNTIME_VERSION ?? "",
};

export async function getUpdateInfo(): Promise<UpdateInfo> {
  if (Platform.OS === "web") {
    return checkChannel({ serverUrl: config.updatesUrl, channel: config.channel, runtimeVersion: config.runtimeVersion });
  }
  return {
    channel: Updates.channel ?? config.channel,
    updateId: Updates.updateId ?? null,
    label: Updates.isEmbeddedLaunch ? "1.4.0 (embedded)" : "OTA",
    source: Updates.isEmbeddedLaunch ? "embedded" : "ota",
  };
}
