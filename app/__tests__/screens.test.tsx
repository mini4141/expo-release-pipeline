import { fireEvent, render, screen } from "@testing-library/react-native";
import { ChannelBadge } from "../src/components/ChannelBadge";
import { DrillForm } from "../src/components/DrillForm";

describe("drill form", () => {
  it("submits a valid drill", async () => {
    const onSubmit = jest.fn();
    await render(<DrillForm onSubmit={onSubmit} />);
    await fireEvent.changeText(screen.getByTestId("drill-kind"), "sprint");
    await fireEvent.changeText(screen.getByTestId("drill-reps"), "5");
    await fireEvent.press(screen.getByTestId("drill-submit"));
    expect(onSubmit).toHaveBeenCalledWith("sprint", 5);
  });
});

describe("quick sprint preset", () => {
  it("logs five sprint reps in one tap", async () => {
    const onSubmit = jest.fn();
    await render(<DrillForm onSubmit={onSubmit} />);
    await fireEvent.press(screen.getByTestId("drill-quick-sprint"));
    expect(onSubmit).toHaveBeenCalledWith("sprint", 5);
  });
});

describe("channel badge", () => {
  it("shows the active channel and update", async () => {
    await render(<ChannelBadge info={{ channel: "experiment", updateId: "abcdef12-0000", label: "1.4.1-exp", source: "ota" }} />);
    expect(screen.getByTestId("badge-channel")).toHaveTextContent("Channel: experiment");
    expect(screen.getByTestId("badge-update")).toHaveTextContent(/abcdef12/);
  });
});
