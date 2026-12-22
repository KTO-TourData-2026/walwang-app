import type { ReactNode } from "react";

import { Stack } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ReviewHeaderTitle } from "@/components/review/review-header-title";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Palette, Spacing } from "@/constants/theme";

export function ReceiptStepLayout({
  placeName,
  backLabel,
  onBack,
  actionLabel,
  onAction,
  hint,
  children,
}: {
  placeName: string;
  backLabel: string;
  onBack: () => void;
  actionLabel: string;
  onAction: () => void;
  hint: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerBackVisible: false,
          headerTitle: () => <ReviewHeaderTitle placeName={placeName} />,
          headerLeft: () => (
            <Pressable
              onPress={onBack}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={backLabel}
            >
              <ArrowLeft size={22} color={Palette.gray[700]} />
            </Pressable>
          ),
        }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>

      <View
        style={[styles.footer, { paddingBottom: insets.bottom + Spacing.two }]}
      >
        <Button label={actionLabel} variant="primary" onPress={onAction} />
        <ThemedText
          type="label05"
          color={Palette.gray[400]}
          style={styles.footerHint}
        >
          {hint}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
  content: {
    flexGrow: 1,
    padding: Spacing.four,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    backgroundColor: Palette.background.base,
  },
  footerHint: {
    marginTop: Spacing.two,
    textAlign: "center",
  },
});
