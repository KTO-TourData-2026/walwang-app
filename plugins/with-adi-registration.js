const fs = require("fs/promises");
const path = require("path");

const { withDangerousMod } = require("expo/config-plugins");

const FILE_NAME = "adi-registration.properties";

/**
 * Android 개발자 인증용 파일을 APK의 assets/에 넣는다.
 * Google이 이 파일과 서명 키로 패키지 소유권을 확인하므로 파일명과 위치를 바꾸면 안 된다.
 */
module.exports = (config) =>
  withDangerousMod(config, [
    "android",
    async (modConfig) => {
      const { projectRoot, platformProjectRoot } = modConfig.modRequest;
      const assetsDir = path.join(platformProjectRoot, "app/src/main/assets");

      await fs.mkdir(assetsDir, { recursive: true });
      await fs.copyFile(
        path.join(projectRoot, "assets", FILE_NAME),
        path.join(assetsDir, FILE_NAME),
      );

      return modConfig;
    },
  ]);
