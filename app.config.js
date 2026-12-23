const fs = require("fs");

/** Firebase config for Android push: an EAS file variable, or `google-services.json` in the project root once it exists. */
function googleServicesFile() {
  return process.env.GOOGLE_SERVICES_JSON ?? (fs.existsSync("./google-services.json") ? "./google-services.json" : undefined);
}

/** Android refuses to install a build over one with a higher version code, so it grows with the version: 0.28.4 is 28004. */
function androidVersionCode(version) {
  const [major, minor, patch] = version.split(".").map(Number);
  return major * 1_000_000 + minor * 1_000 + patch;
}

module.exports = ({ config }) => {
  const isDevelopmentBuild = process.env.APP_VARIANT === "development";

  return {
    ...config,
    name: isDevelopmentBuild ? "OwnManagement Dev" : config.name,
    scheme: isDevelopmentBuild ? "ownmanagement-dev" : config.scheme,
    ios: {
      ...config.ios,
      bundleIdentifier: isDevelopmentBuild ? "com.ownmanagement.app.dev" : config.ios.bundleIdentifier
    },
    android: {
      ...config.android,
      googleServicesFile: googleServicesFile(),
      package: isDevelopmentBuild ? "com.ownmanagement.app.dev" : config.android.package,
      versionCode: androidVersionCode(config.version)
    }
  };
};
