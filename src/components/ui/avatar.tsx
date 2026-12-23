import { useState } from "react";

import { Image } from "expo-image";
import { Dog } from "lucide-react-native";
import { StyleSheet, View } from "react-native";

import { Palette, Radius } from "@/constants/theme";
import { isLoadableImageUrl } from "@/utils/stamp";

export function Avatar({ url, size }: { url: string | null; size: number }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      {isLoadableImageUrl(url) && failedUrl !== url ? (
        <Image
          source={{ uri: url }}
          style={styles.image}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={120}
          onError={() => setFailedUrl(url)}
        />
      ) : (
        <Dog size={size * 0.55} color={Palette.main[500]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.pill,
    backgroundColor: "rgba(255, 154, 134, 0.16)",
    overflow: "hidden",
  },
  image: {
    width: "100%",
    height: "100%",
  },
});
