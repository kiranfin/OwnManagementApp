import { MutationKey, useMutationState } from "@tanstack/react-query";
import { useMemo } from "react";

/**
 * Ids of the rows whose mutation is running right now, so a row shows its spinner or dimmed state only when its own
 * request is pending instead of every row sharing one `isPending`. The mutation needs the same `mutationKey`;
 * `toId` reads the row id from the variables it was started with.
 */
export function usePendingIds<TVariables>(mutationKey: MutationKey, toId: (variables: TVariables) => string | readonly string[]) {
  const pending = useMutationState({
    filters: { mutationKey, status: "pending" },
    select: (mutation) => mutation.state.variables as TVariables
  });

  return useMemo(() => new Set(pending.flatMap((variables) => toId(variables))), [pending, toId]);
}
