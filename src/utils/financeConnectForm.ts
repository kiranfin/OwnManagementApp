import { FintsConnectForm } from "../types";

const BLZ_PATTERN = /^\d{8}$/;
const MAX_LOGIN_LENGTH = 64;

/** What is wrong with a field, in German, or `undefined` when it is fine. A field that is still empty has no error yet. */
export type ConnectFormErrors = Partial<Record<keyof FintsConnectForm, string>>;

export function connectFormErrors(form: FintsConnectForm): ConnectFormErrors {
  const errors: ConnectFormErrors = {};

  if (form.blz && !BLZ_PATTERN.test(form.blz)) errors.blz = "Die Bankleitzahl hat 8 Ziffern";
  if (form.bankUrl && !/^https:\/\/[^\s/]+\.[^\s/]+/i.test(form.bankUrl.trim())) errors.bankUrl = "Die Adresse muss mit https beginnen";
  if (form.loginName.length > MAX_LOGIN_LENGTH) errors.loginName = "Der Anmeldename ist zu lang";

  return errors;
}

/** All four fields filled in and without an error: the button may start the connection. */
export function connectFormReady(form: FintsConnectForm) {
  const filled = form.blz !== "" && form.bankUrl.trim() !== "" && form.loginName !== "" && form.pin !== "";
  return filled && Object.keys(connectFormErrors(form)).length === 0;
}
