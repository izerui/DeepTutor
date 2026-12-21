import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SegmentedTabs } from "@/components/ui/SegmentedTabs";

const items = [
  { key: "all", label: "全部" },
  { key: "due", label: "到期" },
  { key: "done", label: "完成" },
];

describe("SegmentedTabs", () => {
  it("渲染 role=tablist 与 tab，aria-selected 匹配 value", () => {
    render(<SegmentedTabs items={items} value="due" onChange={() => {}} ariaLabel="视图" />);
    const list = screen.getByRole("tablist", { name: "视图" });
    expect(list).toBeInTheDocument();
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAttribute("aria-selected", "false");
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
  });

  it("点击未选中项触发 onChange(key) 且选中态切换", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<SegmentedTabs items={items} value="all" onChange={onChange} ariaLabel="视图" />);
    await userEvent.click(screen.getByRole("tab", { name: "完成" }));
    expect(onChange).toHaveBeenCalledWith("done");
    rerender(<SegmentedTabs items={items} value="done" onChange={onChange} ariaLabel="视图" />);
    expect(screen.getByRole("tab", { name: "完成" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "全部" })).toHaveAttribute("aria-selected", "false");
  });

  it("指示条 .dt-seg-ind 在 tablist 内且 aria-hidden", () => {
    const { container } = render(<SegmentedTabs items={items} value="all" onChange={() => {}} ariaLabel="视图" />);
    const ind = container.querySelector(".dt-seg-ind");
    expect(ind).not.toBeNull();
    expect(ind).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("tablist")).toContainElement(ind as HTMLElement);
  });

  it("初始渲染无滑动类，切换后播放 220ms 过渡", async () => {
    const { rerender, container } = render(<SegmentedTabs items={items} value="all" onChange={() => {}} ariaLabel="视图" />);
    expect(container.querySelector(".dt-seg-ind")).not.toHaveClass("dt-seg-ind--anim");
    rerender(<SegmentedTabs items={items} value="due" onChange={() => {}} ariaLabel="视图" />);
    expect(container.querySelector(".dt-seg-ind")).toHaveClass("dt-seg-ind--anim");
  });

  it("disabled 项不可点击也不触发 onChange", async () => {
    const onChange = vi.fn();
    const locked = [...items, { key: "admin", label: "管理", disabled: true }];
    render(<SegmentedTabs items={locked} value="all" onChange={onChange} ariaLabel="视图" />);
    const tab = screen.getByRole("tab", { name: "管理" });
    expect(tab).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(tab);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("SegmentedTabs 键盘与 id", () => {
  it("ArrowRight/ArrowLeft 循环切换并触发 onChange", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<SegmentedTabs items={items} value="all" onChange={onChange} ariaLabel="视图" />);
    screen.getByRole("tab", { name: "全部" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("due");
    // 组件是受控的：父级更新 value 后 ArrowLeft 才从新值计算
    rerender(<SegmentedTabs items={items} value="due" onChange={onChange} ariaLabel="视图" />);
    await userEvent.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenLastCalledWith("all");
  });

  it("idFor 给按钮设置 id，供 tabpanel 的 aria-labelledby 使用", () => {
    render(
      <SegmentedTabs
        items={items}
        value="all"
        onChange={() => {}}
        ariaLabel="视图"
        idFor={(key) => `tab-${key}`}
      />,
    );
    expect(screen.getByRole("tab", { name: "全部" })).toHaveAttribute("id", "tab-all");
  });

  it("disabled 项不参与方向键循环", async () => {
    const onChange = vi.fn();
    const locked = [...items, { key: "admin", label: "管理", disabled: true }];
    render(<SegmentedTabs items={locked} value="all" onChange={onChange} ariaLabel="视图" />);
    screen.getByRole("tab", { name: "全部" }).focus();
    await userEvent.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenLastCalledWith("done");
  });
});

describe("SegmentedTabs fill", () => {
  it("fill 让按钮平分行宽（flex-auto + 居中）", () => {
    const { container } = render(
      <SegmentedTabs items={items} value="all" onChange={() => {}} ariaLabel="视图" fill />,
    );
    const tab = screen.getByRole("tab", { name: "全部" });
    expect(tab.className).toContain("flex-auto");
    expect(tab.className).toContain("justify-center");
    const plain = render(<SegmentedTabs items={items} value="all" onChange={() => {}} ariaLabel="视图" />);
    const plainTab = plain.container.querySelector('[role="tab"]');
    expect(plainTab?.className).not.toContain("flex-auto");
    container.remove(); plain.unmount();
  });
});

describe("SegmentedTabs 终审修复", () => {
  it("未选中项用次要文字色并悬停变色，按钮内容纵向居中", () => {
    render(<SegmentedTabs items={items} value="all" onChange={() => {}} ariaLabel="视图" />);
    const unselected = screen.getByRole("tab", { name: "到期" });
    expect(unselected.className).toContain("text-[var(--muted-foreground)]");
    expect(unselected.className).toContain("hover:text-[var(--foreground)]");
    expect(unselected.className).toContain("inline-flex");
    expect(unselected.className).toContain("items-center");
    const selected = screen.getByRole("tab", { name: "全部" });
    expect(selected.className).toContain("text-[var(--foreground)]");
  });

  it("选中项不在 items 中时隐藏指示条（不悬空）", () => {
    const { container, rerender } = render(
      <SegmentedTabs items={items} value="all" onChange={() => {}} ariaLabel="视图" />,
    );
    expect(container.querySelector(".dt-seg-ind")?.getAttribute("style")).not.toContain("opacity: 0");
    rerender(
      <SegmentedTabs items={items.slice(0, 2)} value="gone" onChange={() => {}} ariaLabel="视图" />,
    );
    expect(container.querySelector(".dt-seg-ind")?.getAttribute("style")).toContain("opacity: 0");
  });
});
