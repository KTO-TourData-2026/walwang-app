import { useMemo, useState } from "react";

import { useLocalSearchParams, useRouter } from "expo-router";
import { Check, Footprints, Pencil } from "lucide-react-native";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  ToastAndroid,
  View,
} from "react-native";

import { CollapsibleSheet } from "@/components/recommend/collapsible-sheet";
import CourseMap from "@/components/recommend/course-map";
import { CourseSavedModal } from "@/components/recommend/course-saved-modal";
import { NearbyPlaceCard } from "@/components/recommend/nearby-place-card";
import { WaypointListItem } from "@/components/recommend/waypoint-list-item";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { LoadingView } from "@/components/ui/loading-view";
import { DURATION_LABEL, PURPOSE_LABEL } from "@/constants/course";
import { SIZE_LABEL } from "@/constants/status";
import { Palette, Radius, Spacing } from "@/constants/theme";
import { useComposeCourseMutation } from "@/hooks/course/use-compose-course-mutation";
import { useCourseDetailQuery } from "@/hooks/course/use-course-detail-query";
import { useRecommendCourseQuery } from "@/hooks/course/use-recommend-course-query";
import { useSaveCourseMutation } from "@/hooks/course/use-save-course-mutation";
import { useSavedCoursesQuery } from "@/hooks/course/use-saved-courses-query";
import {
  STARTING_POINT_ID,
  type Course,
  type CourseDuration,
  type CoursePurpose,
  type CourseRecommendRequest,
  type NearbyPlace,
} from "@/types/course";
import type { SizeKey } from "@/types/place";
import { formatDistance, formatWalkTime } from "@/utils/format";

/** 서버(`POST /courses/compose`)가 받는 최소 가게 수. 출발 가게도 포함해 센다. */
const MIN_STORES = 2;

export default function RecommendResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    size?: string;
    purposes?: string;
    duration?: string;
    tags?: string;
    startLat?: string;
    startLng?: string;
    startLabel?: string;
    startStoreId?: string;
    /** 저장 코스(S-15)에서 열 때 id 재사용 — 재계산 없이 같은 코스를 재조회한다. */
    courseId?: string;
  }>();

  const [saved, setSaved] = useState(false);
  const [savedModalOpen, setSavedModalOpen] = useState(false);

  const [composedCourse, setComposedCourse] = useState<Course | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removedIds, setRemovedIds] = useState<string[]>([]);

  const [sheetHeight, setSheetHeight] = useState(0);
  const [collapsedHeight, setCollapsedHeight] = useState<number | null>(null);

  const fromSaved = Boolean(params.courseId);

  const recommendRequest = useMemo<CourseRecommendRequest | null>(() => {
    if (
      params.courseId ||
      !params.size ||
      !params.startLat ||
      !params.startLng
    ) {
      return null;
    }
    return {
      size: params.size as SizeKey,
      purposes: params.purposes
        ? (params.purposes.split(",").filter(Boolean) as CoursePurpose[])
        : [],
      duration: (params.duration as CourseDuration | undefined) ?? "halfDay",
      start: {
        latitude: Number(params.startLat),
        longitude: Number(params.startLng),
      },
      ...(params.startStoreId ? { startStoreId: params.startStoreId } : {}),
      ...(params.tags ? { tags: params.tags.split(",").filter(Boolean) } : {}),
    };
  }, [
    params.courseId,
    params.size,
    params.purposes,
    params.duration,
    params.tags,
    params.startLat,
    params.startLng,
    params.startStoreId,
  ]);

  const recommendQuery = useRecommendCourseQuery(recommendRequest);
  const detailQuery = useCourseDetailQuery(params.courseId, {
    enabled: fromSaved,
  });
  // 이름 변경은 저장 목록 title만 바꾸므로, 상세 타이틀 동기화를 위해 목록 캐시를 함께 읽는다.
  const savedCoursesQuery = useSavedCoursesQuery({ enabled: fromSaved });
  const saveMutation = useSaveCourseMutation();
  const composeMutation = useComposeCourseMutation();

  const activeQuery = fromSaved ? detailQuery : recommendQuery;
  const course = composedCourse ?? activeQuery.data;

  const save = () => {
    if (!course) {
      return;
    }
    // 서버 추천 응답의 title이 비어 오는 경우가 있어(POST /courses는 @NotBlank),
    // 화면 제목과 동일한 폴백(크기·목적·시간)으로 채워 저장한다.
    const saveTitle = course.title?.trim() || buildTitle(params, course);
    saveMutation.mutate(
      { ...course, title: saveTitle },
      {
        onSuccess: () => {
          setSaved(true);
          setSavedModalOpen(true);
        },
        onError: () => {
          ToastAndroid.show("코스를 저장하지 못했어요", ToastAndroid.SHORT);
        },
      },
    );
  };

  const toggleRemoved = (placeId: string) =>
    setRemovedIds((prev) =>
      prev.includes(placeId)
        ? prev.filter((id) => id !== placeId)
        : [...prev, placeId],
    );

  const closeRemoving = () => {
    setRemoving(false);
    setRemovedIds([]);
  };

  const finishRemoving = () => {
    if (!course || removedIds.length === 0) {
      closeRemoving();
      return;
    }
    const storeIds = course.waypoints
      .filter(
        (waypoint) =>
          !waypoint.isStart && !removedIds.includes(waypoint.placeId),
      )
      .map((waypoint) => waypoint.placeId);
    composeMutation.mutate(
      { course, storeIds },
      {
        onSuccess: (next) => {
          setComposedCourse(next);
          closeRemoving();
        },
        onError: () => {
          ToastAndroid.show(
            "경로를 다시 계산하지 못했어요. 잠시 후 다시 시도해 주세요",
            ToastAndroid.SHORT,
          );
        },
      },
    );
  };

  const goSavedTab = () => {
    setSavedModalOpen(false);
    router.dismissAll();
    router.navigate("/saved");
  };

  const goStore = (placeId: string) => {
    // 출발 위치(더미 storeId)는 진짜 가게가 아니므로 상세로 이동하지 않는다.
    if (placeId === STARTING_POINT_ID) {
      return;
    }
    router.push({ pathname: "/store/[placeId]", params: { placeId } });
  };

  // 인근 장소: storeId가 생기면 실제 가게 상세로, 아직 없으면 가진 정보만으로 프리뷰를 연다.
  const goNearby = (place: NearbyPlace) => {
    if (place.storeId) {
      goStore(place.storeId);
      return;
    }
    router.push({
      pathname: "/store/[placeId]",
      params: {
        placeId: "nearby",
        nearby: "1",
        title: place.title,
        category: place.category,
        ...(place.address ? { address: place.address } : {}),
        ...(place.imageUrl ? { imageUrl: place.imageUrl } : {}),
        ...(place.source ? { source: place.source } : {}),
      },
    });
  };

  if (activeQuery.isLoading) {
    return (
      <View style={styles.centered}>
        <LoadingView />
      </View>
    );
  }

  if (activeQuery.isError || !course) {
    return (
      <View style={styles.centered}>
        <ErrorState
          message="코스를 불러오지 못했어요"
          onRetry={() => activeQuery.refetch()}
        />
      </View>
    );
  }

  // 지점이 비어 오면 지도(카메라 계산)가 터지므로 방어적으로 안내만 노출한다.
  if (course.waypoints.length === 0) {
    return (
      <View style={styles.centered}>
        <ErrorState
          message="코스 지점 정보를 불러오지 못했어요"
          onRetry={() => activeQuery.refetch()}
        />
      </View>
    );
  }

  const savedTitle = fromSaved
    ? savedCoursesQuery.data?.find((item) => item.id === params.courseId)?.title
    : undefined;
  const title = savedTitle || course.title || buildTitle(params, course);

  // 출발 위치(isStart)는 진짜 가게가 아니므로 지점 수·순번에서 제외한다.
  const storeCount = course.waypoints.filter(
    (waypoint) => !waypoint.isStart,
  ).length;
  const showEdit = !fromSaved && !saved;
  const editDisabled = removing
    ? composeMutation.isPending
    : storeCount <= MIN_STORES || saveMutation.isPending;
  const editColor = editDisabled ? Palette.gray[300] : Palette.main[500];
  const removalFull = storeCount - removedIds.length <= MIN_STORES;
  // 리스트 순번: 출발 위치는 번호를 붙이지 않고, 실제 가게만 1부터 센다.
  let stepCounter = 0;
  const waypointRows = course.waypoints.map((waypoint) => ({
    waypoint,
    stepNumber: waypoint.isStart ? null : ++stepCounter,
  }));

  return (
    <View style={styles.root}>
      <View style={styles.mapWrap}>
        {/* 첫 카메라 위치가 시트 높이를 반영하도록 높이를 안 뒤에 그린다. */}
        {sheetHeight > 0 ? (
          <CourseMap
            waypoints={course.waypoints}
            walkPath={course.walkPath}
            nearby={course.nearby}
            expandedSheetHeight={sheetHeight}
            collapsedSheetHeight={collapsedHeight}
            onSelectWaypoint={goStore}
            onSelectNearby={goNearby}
          />
        ) : null}
      </View>

      <CollapsibleSheet
        onExpandedHeightChange={setSheetHeight}
        onCollapsedHeightChange={setCollapsedHeight}
        header={
          <View style={styles.header}>
            <ThemedText
              type="subtitle01"
              color={Palette.gray[700]}
              numberOfLines={1}
            >
              {title}
            </ThemedText>
            <View style={styles.metaRow}>
              <ThemedText type="label04" color={Palette.gray[500]}>
                {storeCount}지점 · 총 {formatDistance(course.totalDistance)}
              </ThemedText>
              <View style={styles.walkMeta}>
                <Footprints
                  size={14}
                  color={Palette.gray[500]}
                  strokeWidth={2}
                />
                <ThemedText type="label04" color={Palette.gray[500]}>
                  도보 약 {formatWalkTime(course.totalTime)}
                </ThemedText>
              </View>
            </View>
          </View>
        }
        footer={
          <>
            <Button
              label="닫기"
              variant="secondary"
              onPress={() => router.dismissAll()}
              style={styles.footerButton}
            />
            {fromSaved ? null : (
              <Button
                label={
                  saveMutation.isPending
                    ? "저장 중…"
                    : saved
                      ? "저장됨"
                      : "코스 저장"
                }
                variant="main"
                disabled={saved || removing || saveMutation.isPending}
                onPress={save}
                style={styles.footerButton}
              />
            )}
          </>
        }
      >
        {course.relaxed || course.walkPath === null ? (
          <View style={styles.noticeBox}>
            {course.relaxed ? (
              <ThemedText type="subtitle05" color={Palette.main[500]}>
                조건에 딱 맞는 곳이 적어 조건을 조금 넓혔어요
              </ThemedText>
            ) : null}
            {course.walkPath === null ? (
              <ThemedText type="label06" color={Palette.gray[400]}>
                경로를 불러오지 못해 지점을 직선으로 이었어요
              </ThemedText>
            ) : null}
          </View>
        ) : null}

        <View style={styles.listDivider} />

        {showEdit ? (
          <View style={styles.editRow}>
            <Pressable
              onPress={removing ? finishRemoving : () => setRemoving(true)}
              disabled={editDisabled}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityState={{
                disabled: editDisabled,
                busy: composeMutation.isPending,
              }}
              style={({ pressed }) => [
                styles.editButton,
                pressed && styles.editButtonPressed,
              ]}
            >
              {removing ? (
                <Check size={16} color={editColor} strokeWidth={2.5} />
              ) : (
                <Pencil size={16} color={editColor} strokeWidth={2.5} />
              )}
              <ThemedText type="label03" color={editColor}>
                {removing ? "편집 완료" : "장소 편집"}
              </ThemedText>
            </Pressable>
            <ThemedText
              type="label06"
              color={Palette.gray[500]}
              numberOfLines={1}
              style={styles.editGuide}
            >
              {composeMutation.isPending
                ? "경로를 다시 계산하고 있어요…"
                : `가고 싶지 않은 장소를 빼 주세요 (최소 ${MIN_STORES}곳 유지)`}
            </ThemedText>
          </View>
        ) : null}

        <ScrollView
          style={styles.list}
          contentContainerStyle={[
            styles.listContent,
            showEdit && styles.listContentWithEdit,
          ]}
          showsVerticalScrollIndicator={false}
        >
          {waypointRows.map(({ waypoint, stepNumber }, index) => (
            <WaypointListItem
              key={`${waypoint.placeId}-${index}`}
              waypoint={waypoint}
              stepNumber={stepNumber}
              isLast={index === waypointRows.length - 1}
              isStartStore={waypoint.placeId === course.startStoreId}
              removal={
                removing
                  ? {
                      selected: removedIds.includes(waypoint.placeId),
                      disabled:
                        composeMutation.isPending ||
                        (removalFull && !removedIds.includes(waypoint.placeId)),
                      onToggle: toggleRemoved,
                    }
                  : undefined
              }
              onPress={goStore}
            />
          ))}

          {course.nearby.length > 0 ? (
            <View style={styles.nearbySection}>
              <ThemedText
                type="subtitle03"
                color={Palette.gray[700]}
                style={styles.nearbyTitle}
              >
                주변 가볼 만한 곳
              </ThemedText>
              {course.nearby.map((place, index) => (
                <NearbyPlaceCard
                  key={`nearby-${index}`}
                  place={place}
                  onPress={goNearby}
                />
              ))}
            </View>
          ) : null}
        </ScrollView>
      </CollapsibleSheet>

      <CourseSavedModal
        visible={savedModalOpen}
        onClose={() => setSavedModalOpen(false)}
        onGoSaved={goSavedTab}
      />
    </View>
  );
}

function buildTitle(
  params: { size?: string; purposes?: string; duration?: string },
  course: Course,
): string {
  const size = (params.size as SizeKey) ?? course.size;
  const purposes = params.purposes
    ? (params.purposes.split(",").filter(Boolean) as CoursePurpose[])
    : course.purposes;
  const duration =
    (params.duration as CourseDuration | undefined) ?? course.duration;

  const purposeText = purposes.map((p) => PURPOSE_LABEL[p]).join(" ");
  return [SIZE_LABEL[size], purposeText, DURATION_LABEL[duration]]
    .filter(Boolean)
    .join(" · ");
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
  centered: {
    flex: 1,
    backgroundColor: Palette.background.base,
  },
  mapWrap: {
    ...StyleSheet.absoluteFill,
  },
  header: {
    gap: 12,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.three,
  },
  editRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  editGuide: {
    flexShrink: 1,
  },
  editButtonPressed: {
    opacity: 0.85,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  walkMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
  },
  noticeBox: {
    marginHorizontal: Spacing.four,
    marginBottom: Spacing.two,
    padding: Spacing.three,
    gap: Spacing.one,
    borderRadius: Radius.medium,
    backgroundColor: "rgba(255, 154, 134, 0.12)",
  },
  listDivider: {
    height: 1,
    marginTop: Spacing.one,
    backgroundColor: Palette.border.disabled,
  },
  list: {
    flexShrink: 1,
  },
  listContent: {
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
  },
  listContentWithEdit: {
    paddingTop: Spacing.three,
  },
  nearbySection: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  nearbyTitle: {
    marginBottom: Spacing.one,
  },
  footerButton: {
    flex: 1,
  },
});
