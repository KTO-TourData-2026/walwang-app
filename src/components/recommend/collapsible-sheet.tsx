import { useState, type ReactNode } from "react";

import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { Palette, Radius, Spacing } from "@/constants/theme";

const MAX_HEIGHT_RATIO = 0.72;
const HANDLE_HEIGHT = 20;
const FOOTER_BORDER = 1;
const FOOTER_BUTTON_HEIGHT = 52;
const DURATION = 220;
/** 이 속도(px/s)보다 빠르게 밀면 이동 거리와 상관없이 그 방향으로 붙는다. */
const FLING_VELOCITY = 500;

/**
 * 코스 결과 시트(S-11). 손잡이나 헤더를 끌어내리면 목록만 접히고 헤더와 하단 버튼은 남는다.
 * 화면 전체에 깔린 지도 위에 겹쳐 놓아, 접으면 가려져 있던 지도 아래쪽이 드러난다.
 */
export function CollapsibleSheet({
  header,
  children,
  footer,
  onExpandedHeightChange,
  onCollapsedHeightChange,
}: {
  header: ReactNode;
  children: ReactNode;
  footer: ReactNode;
  /** 펼쳤을 때의 전체 높이. 지도가 시트에 가리지 않는 영역을 계산하는 데 쓴다. */
  onExpandedHeightChange: (height: number) => void;
  /** 접으면 남은 시트의 높이, 펼치면 null. */
  onCollapsedHeightChange: (height: number | null) => void;
}) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const [collapsed, setCollapsed] = useState(false);

  // 0 = 펼침, 1 = 접힘.
  const progress = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const contentHeight = useSharedValue(0);
  const headerHeight = useSharedValue(0);

  const footerBottom = insets.bottom + Spacing.two;
  const fixedHeight =
    HANDLE_HEIGHT +
    FOOTER_BORDER +
    Spacing.three +
    FOOTER_BUTTON_HEIGHT +
    footerBottom;
  const maxContentHeight = windowHeight * MAX_HEIGHT_RATIO - fixedHeight;

  const settle = (next: boolean) => {
    setCollapsed(next);
    onCollapsedHeightChange(next ? headerHeight.get() + fixedHeight : null);
    progress.set(withTiming(next ? 1 : 0, { duration: DURATION }));
  };

  // 제스처 하나를 두 영역에 같이 붙일 수 없어 영역마다 만든다.
  const createPan = () =>
    Gesture.Pan()
      .activeOffsetY([-8, 8])
      .onStart(() => {
        dragStart.set(progress.get());
      })
      .onUpdate((event) => {
        const distance = contentHeight.get() - headerHeight.get();
        if (distance <= 0) {
          return;
        }
        const next = dragStart.get() + event.translationY / distance;
        progress.set(Math.min(1, Math.max(0, next)));
      })
      .onEnd((event) => {
        const next =
          Math.abs(event.velocityY) > FLING_VELOCITY
            ? event.velocityY > 0
            : progress.get() > 0.5;
        scheduleOnRN(settle, next);
      });

  // 아래 여백을 음수로 줘 하단 버튼을 내용 위로 끌어올린다(내용은 버튼 뒤로 가려진다).
  const contentStyle = useAnimatedStyle(() => ({
    marginBottom:
      -progress.get() * Math.max(0, contentHeight.get() - headerHeight.get()),
  }));

  return (
    <View style={styles.sheet}>
      <GestureDetector gesture={createPan()}>
        <Pressable
          onPress={() => settle(!collapsed)}
          hitSlop={{ top: 8, bottom: 8 }}
          accessibilityRole="button"
          accessibilityLabel={collapsed ? "코스 정보 펼치기" : "코스 정보 접기"}
          accessibilityState={{ expanded: !collapsed }}
          style={styles.handle}
        >
          <View style={styles.grabber} />
        </Pressable>
      </GestureDetector>

      <Animated.View
        onLayout={(event) => {
          const { height } = event.nativeEvent.layout;
          contentHeight.set(height);
          onExpandedHeightChange(height + fixedHeight);
        }}
        style={[{ maxHeight: maxContentHeight }, contentStyle]}
      >
        <GestureDetector gesture={createPan()}>
          <View
            collapsable={false}
            onLayout={(event) =>
              headerHeight.set(event.nativeEvent.layout.height)
            }
          >
            {header}
          </View>
        </GestureDetector>
        <View
          importantForAccessibility={collapsed ? "no-hide-descendants" : "auto"}
          style={styles.body}
        >
          {children}
        </View>
      </Animated.View>

      <View style={[styles.footer, { paddingBottom: footerBottom }]}>
        {footer}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: Radius.large,
    borderTopRightRadius: Radius.large,
    backgroundColor: Palette.background.base,
    overflow: "hidden",
  },
  handle: {
    height: HANDLE_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  grabber: {
    width: 40,
    height: 4,
    borderRadius: Radius.pill,
    backgroundColor: Palette.border.default,
  },
  body: {
    flexShrink: 1,
  },
  footer: {
    flexDirection: "row",
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    borderTopWidth: FOOTER_BORDER,
    borderTopColor: Palette.border.disabled,
    backgroundColor: Palette.background.base,
  },
});
