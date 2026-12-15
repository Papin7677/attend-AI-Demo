import { Tabs } from "expo-router/js-tabs";
import { Text, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { usePalette } from "@/theme";

import { Icon, type IconName, Mark } from "./icons";

/** The role's navigation, drawn on the aubergine board: a sidebar on a laptop, a bottom bar on a phone. */
export function RoleTabs({
  tabs,
}: {
  tabs: { name: string; title: string; icon: IconName; badge?: number }[];
}) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const side = width >= 1024;
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarPosition: side ? "left" : "bottom",
          tabBarActiveTintColor: p.gilt,
          tabBarInactiveTintColor: p.shellMuted,
          tabBarActiveBackgroundColor: side ? p.shellRaised : "transparent",
          tabBarBadgeStyle: {
            backgroundColor: p.gilt,
            color: p.giltInk,
            fontWeight: "700",
          },
          tabBarStyle: side
            ? {
                backgroundColor: p.shell,
                borderRightWidth: 0,
                width: 232,
                minWidth: 232,
                paddingTop: 96,
                paddingHorizontal: 12,
              }
            : // The library's 49 pt bar is too short for a 24 pt icon plus a label, so flexbox squeezed the label and clipped it.
              {
                backgroundColor: p.shell,
                borderTopWidth: 0,
                height: 58 + insets.bottom,
              },
          tabBarItemStyle: side
            ? { borderRadius: 8, marginBottom: 4 }
            : undefined,
          tabBarLabelStyle: side
            ? { fontSize: 15, fontWeight: "600" }
            : {
                fontSize: 11,
                lineHeight: 14,
                fontWeight: "500",
                flexShrink: 0,
              },
        }}
      >
        {tabs.map((t) => (
          <Tabs.Screen
            key={t.name}
            name={t.name}
            options={{
              title: t.title,
              tabBarBadge: t.badge || undefined,
              tabBarIcon: ({ color }) => <Icon name={t.icon} color={color} />,
            }}
          />
        ))}
      </Tabs>
      {side ? (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: 28,
            left: 24,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Mark size={34} bg={p.gilt} fg={p.giltInk} />
          <Text
            style={{
              color: p.shellInk,
              fontSize: 20,
              fontWeight: "800",
              letterSpacing: -0.3,
            }}
          >
            AttendAI
          </Text>
        </View>
      ) : null}
    </View>
  );
}
