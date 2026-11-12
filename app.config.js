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
      package: isDevelopmentBuild ? "com.ownmanagement.app.dev" : config.android.package
    }
  };
};
