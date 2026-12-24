/** 가짜 SecureStore의 저장 공간. */
export const secureStorage = new Map<string, string>();

/** 앱이 캐시 폴더에 쓴 파일(uri → 내용). */
export const writtenFiles = new Map<string, string>();
