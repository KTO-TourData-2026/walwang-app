import { useCallback, useEffect, useRef, useState } from "react";

import { Image } from "expo-image";
import { Dog } from "lucide-react-native";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import Svg, {
  Defs,
  FeColorMatrix,
  Filter,
  G,
  Image as SvgImage,
} from "react-native-svg";

import { Palette } from "@/constants/theme";
import { hasCustomStamp } from "@/utils/stamp";
import {
  findSticker,
  removeSticker,
  saveSticker,
} from "@/utils/stamp-sticker-cache";

// 아래 값은 CANVAS 기준이고 화면에서는 도장 크기에 맞춰 함께 줄어든다.
const CANVAS = 480;
const OUTLINE = 20;
const SHADOW_SPREAD = 3;
const SHADOW_OFFSET_Y = 3;
// 강아지가 이미지 끝에 붙어 있어도 테두리와 그림자가 잘리지 않게 줄인다.
const INSET = OUTLINE + SHADOW_SPREAD + SHADOW_OFFSET_Y;
const IMAGE_SIZE = CANVAS - INSET * 2;

const CAPTURE_INTERVAL_MS = 300;
const MAX_CAPTURE_ATTEMPTS = 10;
// 빈 이미지는 1KB 안팎이라 그려지기 전 결과를 이 길이로 거른다.
const MIN_STICKER_LENGTH = 4000;

const DIRECTIONS = Array.from({ length: 12 }, (_, i) => {
  const radian = (i * 2 * Math.PI) / 12;
  return { x: Math.cos(radian), y: Math.sin(radian) };
});

// 이미지의 색을 버리고 투명도만 남겨 한 가지 색으로 칠한다.
const OUTLINE_MATRIX = "0 0 0 0 1  0 0 0 0 0.992  0 0 0 0 0.98  0 0 0 1 0";
const SHADOW_MATRIX =
  "0 0 0 0 0.133  0 0 0 0 0.133  0 0 0 0 0.133  0 0 0 0.16 0";

export function StampSticker({
  stampUrl,
  size,
  iconSize = size * 0.46,
  accessibilityLabel = "도장",
  fallbackStyle,
}: {
  /** 도장이 아직 준비되지 않았으면 null. */
  stampUrl: string | null;
  size: number;
  iconSize?: number;
  accessibilityLabel?: string;
  /** 강아지 아이콘을 보여줄 때만 적용한다. */
  fallbackStyle?: StyleProp<ViewStyle>;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!hasCustomStamp(stampUrl) || failedUrl === stampUrl) {
    return (
      <View
        style={[styles.fallback, { width: size, height: size }, fallbackStyle]}
      >
        <Dog size={iconSize} color={Palette.main[400]} strokeWidth={1.8} />
      </View>
    );
  }

  return (
    <StickerImage
      key={stampUrl}
      stampUrl={stampUrl}
      size={size}
      accessibilityLabel={accessibilityLabel}
      onError={() => setFailedUrl(stampUrl)}
    />
  );
}

/** 처음 한 번만 테두리를 합성해 파일로 저장하고, 다음부터는 저장한 이미지 한 장만 그린다. */
function StickerImage({
  stampUrl,
  size,
  accessibilityLabel,
  onError,
}: {
  stampUrl: string;
  size: number;
  accessibilityLabel: string;
  onError: () => void;
}) {
  const [stickerUri, setStickerUri] = useState(() => findSticker(stampUrl));
  const [sourceUri, setSourceUri] = useState<string | null>(null);
  const onComposed = useCallback(
    (base64: string) => setStickerUri(saveSticker(stampUrl, base64)),
    [stampUrl],
  );

  if (stickerUri) {
    return (
      <Image
        source={{ uri: stickerUri }}
        style={{ width: size, height: size }}
        contentFit="contain"
        accessibilityLabel={accessibilityLabel}
        onError={() => {
          removeSticker(stampUrl);
          setStickerUri(null);
        }}
      />
    );
  }

  // 이미 받은 파일을 넘겨 SVG가 같은 이미지를 다시 내려받지 않게 한다.
  const prepareSource = async () => {
    const path = await Image.getCachePathAsync(stampUrl).catch(() => null);
    if (!path) {
      setSourceUri(stampUrl);
      return;
    }
    setSourceUri(path.startsWith("file://") ? path : `file://${path}`);
  };

  const imageInset = (INSET / CANVAS) * size;

  return (
    <View style={{ width: size, height: size, padding: imageInset }}>
      <Image
        source={{ uri: stampUrl }}
        style={styles.original}
        contentFit="contain"
        cachePolicy="memory-disk"
        accessibilityLabel={accessibilityLabel}
        onLoad={() => void prepareSource()}
        onError={onError}
      />
      {sourceUri ? (
        <StickerComposer
          sourceUri={sourceUri}
          size={size}
          onComposed={onComposed}
        />
      ) : null}
    </View>
  );
}

function StickerComposer({
  sourceUri,
  size,
  onComposed,
}: {
  sourceUri: string;
  size: number;
  onComposed: (base64: string) => void;
}) {
  const svgRef = useRef<Svg>(null);

  // SVG 이미지는 다 그려진 시점을 알려주지 않아, 연속 두 번 같은 결과가 나오면 완성으로 본다.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let previous = "";
    let attempts = 0;

    const capture = () => {
      attempts += 1;
      svgRef.current?.toDataURL(
        (base64) => {
          if (base64 === previous && base64.length >= MIN_STICKER_LENGTH) {
            onComposed(base64);
            return;
          }
          previous = base64;
          if (attempts < MAX_CAPTURE_ATTEMPTS) {
            timer = setTimeout(capture, CAPTURE_INTERVAL_MS);
          }
        },
        { width: CANVAS, height: CANVAS },
      );
    };
    timer = setTimeout(capture, CAPTURE_INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [onComposed]);

  const renderImages = (radius: number, offsetY: number) =>
    DIRECTIONS.map((direction, index) => (
      <SvgImage
        key={index}
        href={{ uri: sourceUri }}
        x={INSET + direction.x * radius}
        y={INSET + direction.y * radius + offsetY}
        width={IMAGE_SIZE}
        height={IMAGE_SIZE}
      />
    ));

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Svg
        ref={svgRef}
        width={size}
        height={size}
        viewBox={`0 0 ${CANVAS} ${CANVAS}`}
      >
        <Defs>
          <TintFilter id="shadow" values={SHADOW_MATRIX} />
          <TintFilter id="outline" values={OUTLINE_MATRIX} />
        </Defs>
        <G filter="url(#shadow)">
          {renderImages(OUTLINE + SHADOW_SPREAD, SHADOW_OFFSET_Y)}
        </G>
        <G filter="url(#outline)">{renderImages(OUTLINE, 0)}</G>
        <SvgImage
          href={{ uri: sourceUri }}
          x={INSET}
          y={INSET}
          width={IMAGE_SIZE}
          height={IMAGE_SIZE}
        />
      </Svg>
    </View>
  );
}

function TintFilter({ id, values }: { id: string; values: string }) {
  return (
    <Filter
      id={id}
      filterUnits="userSpaceOnUse"
      x={0}
      y={0}
      width={CANVAS}
      height={CANVAS}
    >
      <FeColorMatrix type="matrix" values={values} />
    </Filter>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: "center",
    justifyContent: "center",
  },
  original: {
    flex: 1,
  },
});
