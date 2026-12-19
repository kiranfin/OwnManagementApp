import { ServerView } from "../../types";
import { removeServerText } from "./useServerFlows";

const withAgent = (sharedWithOtherAccounts: boolean) => ({ agent: { sharedWithOtherAccounts } }) as ServerView;

describe("removeServerText", () => {
  it("tells the owner to stop the agent when only this account uses it", () => {
    expect(removeServerText(withAgent(false))).toMatch(/Agent auf dem Server musst du selbst stoppen/);
  });

  it("tells the owner not to stop an agent that another account uses", () => {
    expect(removeServerText(withAgent(true))).toMatch(/stoppe ihn nicht/);
  });
});
