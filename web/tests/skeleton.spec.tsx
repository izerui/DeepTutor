import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SkeletonBox, SkeletonCard, SkeletonCardGrid, SkeletonLine } from "@/components/ui/Skeleton";

describe("Skeleton 原语", () => {
  it("SkeletonLine 渲染 dt-skel 且内联尺寸生效", () => {
    const { container } = render(<SkeletonLine width={120} height={14} />);
    const el = container.querySelector(".dt-skel");
    expect(el).not.toBeNull();
    expect(el?.getAttribute("style")).toContain("width: 120px");
    expect(el?.getAttribute("style")).toContain("height: 14px");
  });

  it("SkeletonLine 支持百分比宽度字符串", () => {
    const { container } = render(<SkeletonLine width="60%" />);
    expect(container.querySelector(".dt-skel")?.getAttribute("style")).toContain("width: 60%");
  });

  it("SkeletonCard 渲染标题线加 N 行文字线", () => {
    const { container } = render(<SkeletonCard lines={3} />);
    const card = container.querySelector(".dt-skel-card");
    expect(card).not.toBeNull();
    expect(container.querySelectorAll(".dt-skel")).toHaveLength(4); // 标题线 + 3 行
  });

  it("SkeletonCardGrid 渲染 count 个卡", () => {
    const { container } = render(<SkeletonCardGrid count={6} />);
    expect(container.querySelectorAll(".dt-skel-card")).toHaveLength(6);
  });

  it("SkeletonBox 渲染任意矩形占位", () => {
    const { container } = render(<SkeletonBox width={96} height={72} />);
    expect(container.querySelector(".dt-skel")?.getAttribute("style")).toContain("width: 96px");
    expect(container.querySelector(".dt-skel")?.getAttribute("style")).toContain("height: 72px");
  });

  it("所有原语无文字内容", () => {
    const { container } = render(<SkeletonCardGrid count={2} />);
    expect(container.textContent).toBe("");
  });
});
