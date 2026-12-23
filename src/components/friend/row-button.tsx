import { StyleSheet } from "react-native";

import { Button, type ButtonProps } from "@/components/ui/button";
import { Spacing } from "@/constants/theme";

export function RowButton(props: Omit<ButtonProps, "size" | "style">) {
  return (
    <Button
      {...props}
      size="small"
      shrinkLabel={false}
      hitSlop={{ top: 8, bottom: 8 }}
      style={styles.button}
    />
  );
}

const styles = StyleSheet.create({
  button: {
    minWidth: 60,
    minHeight: 32,
    paddingVertical: Spacing.one,
    paddingHorizontal: 12,
  },
});
