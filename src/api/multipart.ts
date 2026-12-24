// RN FormData의 파일 파트 형태. axios가 이 shape의 Content-Type을 그대로 파트 헤더로 쓴다.
export interface FilePart {
  uri: string;
  name: string;
  type: string;
}

export function imageFilePart(uri: string, name: string): FilePart {
  const ext = uri.split(".").pop()?.toLowerCase() ?? "";
  const type =
    ext === "png"
      ? "image/png"
      : ext === "webp"
        ? "image/webp"
        : ext === "heic"
          ? "image/heic"
          : "image/jpeg";
  return { uri, name: `${name}.${ext || "jpg"}`, type };
}

export const MULTIPART_HEADERS = { "Content-Type": "multipart/form-data" };
