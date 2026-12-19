import { PIN_LENGTH } from "./financeLock";

/** Choosing a PIN takes two rounds: type it, type it again. `value` is what is on the boxes right now. */
export type PinSetupState = { done: boolean; first: string; mismatch: boolean; step: 1 | 2; value: string };

export const initialPinSetup: PinSetupState = { done: false, first: "", mismatch: false, step: 1, value: "" };

/** One digit typed. The fourth digit of round one moves on, the fourth of round two finishes or reports a mismatch. */
export function pressPinDigit(state: PinSetupState, digit: string): PinSetupState {
  // After a mismatch the boxes still show the wrong repetition, the next key starts that round again.
  const base = state.mismatch ? "" : state.value;
  if (state.done || base.length >= PIN_LENGTH) return state;

  const value = base + digit;
  if (value.length < PIN_LENGTH) return { ...state, mismatch: false, value };
  if (state.step === 1) return { ...state, first: value, mismatch: false, step: 2, value: "" };

  return value === state.first ? { ...state, done: true, mismatch: false, value } : { ...state, mismatch: true, value };
}

export function erasePinDigit(state: PinSetupState): PinSetupState {
  if (state.done) return state;
  return { ...state, mismatch: false, value: state.mismatch ? "" : state.value.slice(0, -1) };
}
