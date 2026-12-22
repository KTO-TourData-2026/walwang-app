import type { ReactNode } from "react";

import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Palette, Spacing } from "@/constants/theme";

export type FormFieldProps = {
  title: string;
  required?: boolean;
  caption?: string;
  trailing?: ReactNode;
  trailingAlign?: "start" | "end";
  children: ReactNode;
};

export function FormField({
  title,
  required,
  caption,
  trailing,
  trailingAlign = "start",
  children,
}: FormFieldProps) {
  return (
    <View style={styles.field}>
      <View style={styles.header}>
        <ThemedText type="subtitle03" color={Palette.gray[700]}>
          {title}
          {required ? (
            <ThemedText type="subtitle03" color={Palette.main[500]}>
              {" *"}
            </ThemedText>
          ) : null}
        </ThemedText>
        {caption ? (
          <ThemedText type="label05" color={Palette.gray[400]}>
            {caption}
          </ThemedText>
        ) : null}
        {trailingAlign === "end" ? <View style={styles.spacer} /> : null}
        {trailing}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.three,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
  },
  spacer: {
    flex: 1,
  },
});
