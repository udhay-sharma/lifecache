import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PaperProvider } from "react-native-paper";

import { SessionProvider } from "@/reconstruction/session";
import { colors, paperTheme } from "@/theme";

export default function RootLayout() {
  return (
    <PaperProvider theme={paperTheme}>
      <SessionProvider>
        <StatusBar style={paperTheme.dark ? "light" : "dark"} />
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen
            name="new-reconstruction"
            options={{ title: "New reconstruction" }}
          />
          <Stack.Screen name="timeline" options={{ title: "Timeline" }} />
          <Stack.Screen
            name="item-details"
            options={{
              title: "Item details",
              presentation: "formSheet",
              sheetAllowedDetents: [0.5, 1],
            }}
          />
        </Stack>
      </SessionProvider>
    </PaperProvider>
  );
}
