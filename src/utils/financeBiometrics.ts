import * as LocalAuthentication from "expo-local-authentication";

/** True when the phone has a fingerprint or face sensor with at least one enrolled finger or face. */
export async function biometricsAvailable() {
  return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
}

/** Asks the system sheet for the fingerprint. The PIN stays the fallback, so the system's own PIN is switched off. */
export async function authenticateWithBiometrics() {
  const result = await LocalAuthentication.authenticateAsync({
    cancelLabel: "PIN eingeben",
    disableDeviceFallback: true,
    promptMessage: "Finanzen entsperren"
  });
  return result.success;
}
