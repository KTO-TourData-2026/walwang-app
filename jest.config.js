const preset = require("jest-expo/android/jest-preset");

const [codePattern, [babelJest, babelOptions]] = Object.entries(
  preset.transform,
).find(([, value]) => Array.isArray(value) && value[0] === "babel-jest");

module.exports = {
  ...preset,
  // babel.config.js가 없어 Jest에는 프리셋을 직접 알려줘야 한다. 앱 빌드 설정은 바꾸지 않는다.
  transform: {
    ...preset.transform,
    [codePattern]: [
      babelJest,
      { ...babelOptions, presets: ["babel-preset-expo"] },
    ],
  },
  moduleNameMapper: {
    // 먼저 맞는 규칙이 적용되므로 @/assets를 @/보다 앞에 둔다.
    "^@/assets/(.*)$": "<rootDir>/assets/$1",
    ...preset.moduleNameMapper,
    // 기본 진입점이 Jest가 읽지 못하는 .mjs라 CommonJS 파일로 바꾼다.
    "^lucide-react-native$":
      "<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  testMatch: ["<rootDir>/src/__tests__/**/*-test.[jt]s?(x)"],
  setupFilesAfterEnv: ["<rootDir>/src/__tests__/helpers/setup.tsx"],
  clearMocks: true,
  testTimeout: 30000,
};
