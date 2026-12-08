const fs = require("fs");

/** Firebase config for Android push: an EAS file variable, or `google-services.json` in the project root once it exists. */
function googleServicesFile() {
  return process.env.GOOGLE_SERVICES_JSON ?? (fs.existsSync("./google-services.json") ? "./google-services.json" : undefined);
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
      package: isDevelopmentBuild ? "com.ownmanagement.app.dev" : config.android.package
    }
  };
};
