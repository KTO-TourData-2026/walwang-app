import { useMutation } from "@tanstack/react-query";

import { composeCourse } from "@/api/course";
import type { Course } from "@/types/course";

// 장소를 뺀 뒤 남은 가게로 경로·거리를 다시 계산한다(`POST /courses/compose`).
export function useComposeCourseMutation() {
  return useMutation({
    mutationFn: ({
      course,
      storeIds,
    }: {
      course: Course;
      storeIds: string[];
    }) => composeCourse(course, storeIds),
  });
}
