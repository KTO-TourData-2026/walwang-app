import {
  ImageManipulator,
  SaveFormat,
  type ImageManipulatorContext,
  type ImageRef,
} from "expo-image-manipulator";

const REVIEW_PHOTO_MAX_EDGE = 1080;
const REVIEW_PHOTO_COMPRESS = 0.7;
const PROFILE_PHOTO_MAX_EDGE = 1024;
const PROFILE_PHOTO_COMPRESS = 0.8;

async function resizeToJpeg(
  uri: string,
  maxEdge: number,
  compress: number,
): Promise<string> {
  let source: ImageManipulatorContext | undefined;
  let context: ImageManipulatorContext | undefined;
  let original: ImageRef | undefined;
  let rendered: ImageRef | undefined;
  try {
    source = ImageManipulator.manipulate(uri);
    original = await source.renderAsync();
    const { width, height } = original;

    context = ImageManipulator.manipulate(uri);
    if (Math.max(width, height) > maxEdge) {
      context.resize(
        width >= height ? { width: maxEdge } : { height: maxEdge },
      );
    }
    rendered = await context.renderAsync();
    const result = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress,
    });
    return result.uri;
  } finally {
    source?.release();
    original?.release();
    context?.release();
    rendered?.release();
  }
}

// 리뷰 사진 전용 리사이즈(장변 1080·JPEG 0.7). 영수증(verifyReceipt·OCR)과 공용 카메라
// (camera-capture.tsx)는 원본을 유지해야 하므로 리뷰 경로에서만 적용한다. 실패 시 원본으로 폴백.
export async function resizeReviewPhoto(uri: string): Promise<string> {
  try {
    return await resizeToJpeg(
      uri,
      REVIEW_PHOTO_MAX_EDGE,
      REVIEW_PHOTO_COMPRESS,
    );
  } catch {
    return uri;
  }
}

// 서버가 JPEG·PNG만 받으므로 변환에 실패하면 원본을 보내지 않고 에러를 던진다.
export function resizeProfilePhoto(uri: string): Promise<string> {
  return resizeToJpeg(uri, PROFILE_PHOTO_MAX_EDGE, PROFILE_PHOTO_COMPRESS);
}
