import { File, Paths } from "expo-file-system";

import { apiClient, idempotencyHeader } from "@/api/client";
import { getDemoMode } from "@/api/demo";
import { API_ENDPOINTS } from "@/api/endpoints";
import {
  mapCategory,
  toServerSize,
  toServerTags,
  toSizeKey,
} from "@/api/mappers";
import {
  imageFilePart,
  MULTIPART_HEADERS,
  type FilePart,
} from "@/api/multipart";
import type { SizeKey } from "@/types/place";
import type {
  MyReview,
  MyReviewResponse,
  ReceiptVerifyResponse,
  ReviewCreateRequest,
  ReviewCreateResponse,
  ReviewReportRequest,
} from "@/types/review";
import { resizeReviewPhoto } from "@/utils/image";

// review 도메인 단일 호출 함수. 서버 원본을 이 파일(경계)에서 앱 타입으로 매핑한다.

// JSON 객체를 캐시에 임시 파일로 써서 application/json 파일 파트로 만든다.
// (RN FormData는 문자열 파트에 Content-Type을 못 붙여 Spring @RequestPart가 파싱하지 못한다.)
function jsonFilePart(name: string, body: unknown): FilePart {
  const file = new File(Paths.cache, `walwang-${name}.json`);
  file.create({ overwrite: true });
  file.write(JSON.stringify(body));
  return { uri: file.uri, name, type: "application/json" };
}

// 내가 쓴 리뷰(`GET /user/me/reviews`)는 store 정보를 직접 내려주므로 목 place 조회가 필요 없다.
export function mapMyReview(res: MyReviewResponse): MyReview {
  return {
    id: String(res.reviewId),
    storeId: String(res.storeId),
    storeName: res.storeName,
    category: mapCategory(res.type),
    dogAllowed: res.dogAllowed,
    dogSize: toSizeKey(res.dogSize),
    photoUrl: res.photoUrl ?? null,
    thumbnailUrl: res.thumbnailUrl ?? null,
    createdAt: res.createdAt,
  };
}

// 내 리뷰 목록. 받은 수가 size와 같으면 다음 페이지가 있다고 본다(서버에 total 없음).
export async function getMyReviewsPage(
  page = 0,
  size = 20,
): Promise<MyReview[]> {
  const { data } = await apiClient.get<MyReviewResponse[]>(
    API_ENDPOINTS.user.myReviews,
    { params: { page, size, demo: getDemoMode() } },
  );
  return data.map(mapMyReview);
}

// 리뷰 삭제(마이 리뷰·가게 전체리뷰 공통). 성공 시 바디 없음.
export async function deleteReview(reviewId: string): Promise<void> {
  await apiClient.delete(API_ENDPOINTS.review.detail(reviewId));
}

// 리뷰 신고. 성공(201) 시 바디 없음.
export async function reportReview(
  reviewId: string,
  reason: string,
): Promise<void> {
  const body: ReviewReportRequest = { reason };
  await apiClient.post(API_ENDPOINTS.review.reports(reviewId), body);
}

// 사진 업로드에 OCR·도장 생성까지 기다려서 기본 제한(10초)을 넘길 수 있다.
const UPLOAD_TIMEOUT = 30_000;

// 영수증 OCR 인증(`POST /reviews/receipt-verify`). 쿼리는 store_id(스네이크케이스 — 다른 API와 다름).
// 통과 시 receiptToken을 발급하며, 리뷰 등록의 receiptToken으로 전달한다.
export async function verifyReceipt(
  storeId: string,
  imageUri: string,
): Promise<ReceiptVerifyResponse> {
  const form = new FormData();
  // RN FormData는 { uri, name, type } 파일 파트를 받는다(웹 File 아님).
  form.append("receipt", imageFilePart(imageUri, "receipt") as unknown as Blob);
  const { data } = await apiClient.post<ReceiptVerifyResponse>(
    API_ENDPOINTS.review.receiptVerify,
    form,
    {
      params: { store_id: storeId, demo: getDemoMode() },
      headers: MULTIPART_HEADERS,
      timeout: UPLOAD_TIMEOUT,
    },
  );
  return data;
}

// 리뷰 등록 입력(드래프트 → 요청). 태그는 한글, 사진은 로컬 URI로 받아 경계에서 변환한다.
export interface CreateReviewInput {
  storeId: string;
  dogAllowed: boolean;
  dogSize: SizeKey;
  content: string;
  tags: string[];
  receiptToken?: string | null;
  photoUri?: string | null;
}

// 리뷰 등록(`POST /reviews`). multipart: data(JSON 파트) + photo(파일 파트, 선택).
export async function createReview(
  input: CreateReviewInput,
  idempotencyKey: string,
): Promise<ReviewCreateResponse> {
  const tags = toServerTags(input.tags);

  const body: ReviewCreateRequest = {
    storeId: input.storeId,
    dogAllowed: input.dogAllowed,
    dogSize: toServerSize(input.dogSize),
    ...(input.content.trim() ? { content: input.content.trim() } : {}),
    ...(tags.length > 0 ? { tags } : {}),
    ...(input.receiptToken ? { receiptToken: input.receiptToken } : {}),
  };

  const form = new FormData();
  form.append("data", jsonFilePart("data", body) as unknown as Blob);
  if (input.photoUri) {
    const photoUri = await resizeReviewPhoto(input.photoUri);
    form.append("photo", imageFilePart(photoUri, "photo") as unknown as Blob);
  }

  const { data } = await apiClient.post<ReviewCreateResponse>(
    API_ENDPOINTS.review.base,
    form,
    {
      params: { demo: getDemoMode() },
      headers: { ...MULTIPART_HEADERS, ...idempotencyHeader(idempotencyKey) },
      timeout: UPLOAD_TIMEOUT,
    },
  );
  return data;
}
