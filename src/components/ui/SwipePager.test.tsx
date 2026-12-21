import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createRef, Ref, useEffect, useState } from "react";
import { Text } from "react-native";
import { SwipePager, SwipePagerHandle } from "./SwipePager";

jest.mock("../../hooks/useReducedMotion", () => ({ useReducedMotion: () => true }));

const LAYOUT = { nativeEvent: { layout: { height: 300, width: 360, x: 0, y: 0 } } };

/** Records every mount, so a test can tell a kept page from one that was built again. */
function Probe({ label, mounts }: { label: string; mounts: string[] }) {
  useEffect(() => {
    mounts.push(label);
    // Only the mount counts, a kept page must not log again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <Text>{label}</Text>;
}

/** A parent like the calendars: it moves its month in onShift, in the same batch as the pager. */
function MonthPager({ mounts, pagerRef }: { mounts: string[]; pagerRef: Ref<SwipePagerHandle> }) {
  const [month, setMonth] = useState(12);
  return (
    <SwipePager
      onShift={(direction) => setMonth((current) => current + direction)}
      ref={pagerRef}
      renderPage={(offset) => <Probe label={`Monat ${month + offset}`} mounts={mounts} />}
    />
  );
}

describe("SwipePager", () => {
  const renderPage = (offset: number) => <Text>{`Seite ${offset}`}</Text>;

  it("shows only the current page until it knows its width", () => {
    render(<SwipePager onShift={jest.fn()} renderPage={renderPage} />);

    expect(screen.getByText("Seite 0")).toBeTruthy();
    expect(screen.queryByText("Seite -1")).toBeNull();
    expect(screen.queryByText("Seite 1")).toBeNull();
  });

  it("puts the neighbours beside the current page once it is measured", () => {
    render(<SwipePager onShift={jest.fn()} renderPage={renderPage} />);

    fireEvent(screen.getByText("Seite 0"), "layout", LAYOUT);

    expect(screen.getByText("Seite -1")).toBeTruthy();
    expect(screen.getByText("Seite 0")).toBeTruthy();
    expect(screen.getByText("Seite 1")).toBeTruthy();
  });

  it("keeps the page that slid in and only builds the new neighbour", () => {
    jest.useFakeTimers();
    const mounts: string[] = [];
    const pager = createRef<SwipePagerHandle>();
    render(<MonthPager mounts={mounts} pagerRef={pager} />);
    fireEvent(screen.getByText("Monat 12"), "layout", LAYOUT);
    mounts.length = 0;

    act(() => {
      pager.current?.go(1);
      jest.runAllTimers();
    });

    expect(screen.getByText("Monat 14")).toBeTruthy();
    expect(screen.queryByText("Monat 11")).toBeNull();
    expect(mounts).toEqual(["Monat 14"]);
    jest.useRealTimers();
  });

  // Regression: a tap or swipe during a slide was dropped, and a swipe could block the pager for good.
  it("makes every step that is asked for while it still slides", () => {
    jest.useFakeTimers();
    const pager = createRef<SwipePagerHandle>();
    render(<MonthPager mounts={[]} pagerRef={pager} />);
    fireEvent(screen.getByText("Monat 12"), "layout", LAYOUT);

    act(() => {
      pager.current?.go(1);
      pager.current?.go(1);
      pager.current?.go(1);
    });
    for (let round = 0; round < 4; round += 1) act(() => jest.runAllTimers());

    expect(screen.getByText("Monat 16")).toBeTruthy();
    expect(screen.queryByText("Monat 13")).toBeNull();
    jest.useRealTimers();
  });
});
