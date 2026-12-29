import { QueryClient } from "@tanstack/react-query";
import type { RawBrushRecord } from "../../modules/toothbrush";
import { decodeBrushRecord } from "../utils/brushRecord";
import { sendBrushRecords } from "./brushImport";
import { saveBrushing } from "./brushingSave";
import { ackBrushRecords, pendingBrushRecords } from "./toothbrush";

jest.mock("../utils/brushRecord", () => ({ decodeBrushRecord: jest.fn() }));
jest.mock("./brushingSave", () => ({ saveBrushing: jest.fn() }));
jest.mock("./toothbrush", () => ({ ackBrushRecords: jest.fn(), fetchFromBrush: jest.fn(), pendingBrushRecords: jest.fn() }));
jest.mock("../store/brush.store", () => ({ useBrushStore: { getState: jest.fn() } }));

const context = { queryClient: new QueryClient(), token: "token", userId: "user" };
const raw = (key: string) => ({ key }) as RawBrushRecord;
const session = { input: { clientId: "brush-1" }, status: "session" };

describe("sendBrushRecords", () => {
  beforeEach(() => jest.resetAllMocks());

  it("forgets stored and skipped records and keeps the ones it cannot read", async () => {
    jest.mocked(pendingBrushRecords).mockReturnValue([raw("a"), raw("b"), raw("c")]);
    jest
      .mocked(decodeBrushRecord)
      .mockReturnValueOnce(session as ReturnType<typeof decodeBrushRecord>)
      .mockReturnValueOnce({ status: "skipped" })
      .mockReturnValueOnce({ status: "unsupported" });
    jest.mocked(saveBrushing).mockResolvedValue(null);

    await expect(sendBrushRecords(context)).resolves.toBe(1);

    expect(jest.mocked(ackBrushRecords).mock.calls).toEqual([[["a"]], [["b"]]]);
  });

  it("keeps a record that could not be saved", async () => {
    jest.spyOn(console, "warn").mockImplementation(() => undefined);
    jest.mocked(pendingBrushRecords).mockReturnValue([raw("a")]);
    jest.mocked(decodeBrushRecord).mockReturnValue(session as ReturnType<typeof decodeBrushRecord>);
    jest.mocked(saveBrushing).mockResolvedValue("Server nicht erreichbar");

    await expect(sendBrushRecords(context)).resolves.toBe(0);

    expect(ackBrushRecords).not.toHaveBeenCalled();
  });
});
