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

  it("falls back to the default initial face for an unknown face", () => {
    const { container } = render(<UserAvatar username="bob" avatar="face:nope" size={40} />);
    expect(container.querySelector("svg[viewBox='0 0 40 40']")).toBeNull();
    expect(container.textContent).toBe("B");
  });
});

describe("UserAvatar default", () => {
  // The prototype's user face: a warm grey disc with the name's initial,
  // identical in both themes (avatars are not recoloured by the theme).
  it("shows the initial on the warm grey face when nothing was picked", () => {
    const { container } = render(<UserAvatar username="learner" size={34} />);
    const face = container.querySelector<HTMLElement>("[data-avatar-default]");
    expect(face?.textContent).toBe("L");
    expect(face?.style.backgroundColor).toBe("rgb(217, 209, 193)");
    expect(face?.style.color).toBe("rgb(60, 58, 53)");
    expect(container.querySelector("svg.lucide")).toBeNull();
  });

  it("uses the last character of a Chinese name, as the prototype does", () => {
    const { container } = render(<UserAvatar username="陈一诺" size={34} />);
    expect(container.textContent).toBe("诺");
  });

  it("keeps an icon and colour the learner picked", () => {
    const { container } = render(<UserAvatar username="learner" avatar="icon:leaf:teal" size={34} />);
    expect(container.querySelector("svg.lucide")).toBeTruthy();
    expect(container.querySelector("[data-avatar-default]")).toBeNull();
  });
});
