import { Directory, File, Paths } from "expo-file-system";

// 테두리·그림자 모양을 바꾸면 버전을 올려야 예전에 저장한 이미지를 쓰지 않는다.
const STICKER_DIR = "stamp-stickers-v1";

function stickerFile(stampUrl: string): File {
  const name = stampUrl
    .split("?")[0]
    .replace(/[^\w.-]/g, "_")
    .slice(-120);
  return new File(Paths.cache, STICKER_DIR, `${name}.png`);
}

export function findSticker(stampUrl: string): string | null {
  try {
    const file = stickerFile(stampUrl);
    return file.exists ? file.uri : null;
  } catch {
    return null;
  }
}

export function saveSticker(stampUrl: string, base64: string): void {
  try {
    new Directory(Paths.cache, STICKER_DIR).create({
      idempotent: true,
      intermediates: true,
    });
    stickerFile(stampUrl).write(base64, { encoding: "base64" });
  } catch (error) {
    console.warn("도장 이미지를 저장하지 못했습니다.", error);
  }
}

export function removeSticker(stampUrl: string): void {
  try {
    stickerFile(stampUrl).delete();
  } catch {
    // 이미 없으면 지울 것이 없다.
  }
}
