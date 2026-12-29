import { moduleGroups, moduleIds } from "./modules";

it("puts every module into exactly one group of the Windows sidebar", () => {
  const grouped = moduleGroups.flatMap((group) => group.ids);

  expect([...grouped].sort()).toEqual([...moduleIds].sort());
});
