import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

import { UserAvatar } from "@/components/UserAvatar";

describe("UserAvatar eye faces", () => {
  it("draws the picked eye face instead of an icon", () => {
    const { container } = render(<UserAvatar username="bob" avatar="face:mint" size={40} />);
    const svg = container.querySelector("svg[viewBox='0 0 40 40']");
    expect(svg).toBeTruthy();
    expect(svg?.querySelector("circle")?.getAttribute("fill")).toBe("#B8DCD6");
  });

  it("keeps the deterministic icon for an unknown face", () => {
    const { container } = render(<UserAvatar username="bob" avatar="face:nope" size={40} />);
    expect(container.querySelector("svg[viewBox='0 0 40 40']")).toBeNull();
    expect(container.querySelector("svg.lucide")).toBeTruthy();
  });
});
