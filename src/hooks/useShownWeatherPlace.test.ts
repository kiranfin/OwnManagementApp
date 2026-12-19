import { renderHook } from "@testing-library/react-native";
import { useShownWeatherPlace } from "./useShownWeatherPlace";

type Props = { hasOwnForecast: boolean; locationId: string };

function setup(initial: Props) {
  return renderHook(({ hasOwnForecast, locationId }: Props) => useShownWeatherPlace(locationId, hasOwnForecast), { initialProps: initial });
}

describe("useShownWeatherPlace", () => {
  it("does not dim Heute's forecast of the same place while the screen opens", () => {
    const { rerender, result } = setup({ hasOwnForecast: false, locationId: "home" });

    expect(result.current).toEqual({ replayKey: "home", switching: false });

    rerender({ hasOwnForecast: true, locationId: "home" });

    expect(result.current).toEqual({ replayKey: "home", switching: false });
  });

  it("dims the previous place while another one loads and replays once it is there", () => {
    const { rerender, result } = setup({ hasOwnForecast: true, locationId: "home" });

    rerender({ hasOwnForecast: false, locationId: "work" });

    expect(result.current).toEqual({ replayKey: "home", switching: true });

    rerender({ hasOwnForecast: true, locationId: "work" });

    expect(result.current).toEqual({ replayKey: "work", switching: false });
  });
});
