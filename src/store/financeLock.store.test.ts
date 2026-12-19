import { useFinanceLockStore, selectFinanceLocked } from "./financeLock.store";

const mockVault = { hash: "" };

jest.mock("../utils/financePin", () => ({
  financePin: {
    clear: jest.fn(async () => {
      mockVault.hash = "";
    }),
    matches: jest.fn(async (pin: string) => mockVault.hash === pin),
    save: jest.fn(async (pin: string) => {
      mockVault.hash = pin;
    })
  }
}));

const initial = useFinanceLockStore.getState();

beforeEach(() => {
  useFinanceLockStore.setState({ ...initial, hydrated: true });
  mockVault.hash = "";
});

describe("finance lock store", () => {
  it("is open without a PIN and locked with one until it is entered", async () => {
    expect(selectFinanceLocked(useFinanceLockStore.getState())).toBe(false);

    await useFinanceLockStore.getState().setPin("1234");
    useFinanceLockStore.getState().lock();
    expect(selectFinanceLocked(useFinanceLockStore.getState())).toBe(true);

    expect(await useFinanceLockStore.getState().tryPin("1234")).toBe("ok");
    expect(selectFinanceLocked(useFinanceLockStore.getState())).toBe(false);
  });

  it("counts wrong tries and blocks the pad after the fifth", async () => {
    await useFinanceLockStore.getState().setPin("1234");
    useFinanceLockStore.getState().lock();

    for (let i = 0; i < 5; i += 1) expect(await useFinanceLockStore.getState().tryPin("0000", 1000)).toBe("wrong");

    expect(useFinanceLockStore.getState().lockedUntil).toBe(1000 + 30_000);
    expect(await useFinanceLockStore.getState().tryPin("1234", 2000)).toBe("wait");
    expect(await useFinanceLockStore.getState().tryPin("1234", 31_001)).toBe("ok");
    expect(useFinanceLockStore.getState().failedTries).toBe(0);
  });

  it("forgets the PIN and the biometric choice when it is switched off", async () => {
    await useFinanceLockStore.getState().setPin("1234");
    useFinanceLockStore.getState().setBiometric(true);

    await useFinanceLockStore.getState().disable();

    const state = useFinanceLockStore.getState();
    expect(state).toMatchObject({ biometric: false, enabled: false });
    expect(await state.tryPin("1234")).toBe("wrong");
  });
});
