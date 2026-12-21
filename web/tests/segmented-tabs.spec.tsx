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

  it("切换时只移动选中底色，重绘不重播", () => {
    const { rerender } = render(<SegmentedTabs items={items} value="all" onChange={() => {}} />);
    const [old, next] = screen.getAllByRole("tab");
    old.getBoundingClientRect = () => new DOMRect(0, 0, 60, 30);
    next.getBoundingClientRect = () => new DOMRect(10, 32, 80, 30);
    next.animate = vi.fn();
    rerender(<SegmentedTabs items={items} value="due" onChange={() => {}} ariaLabel="视图" />);
    rerender(<SegmentedTabs items={[...items]} value="due" onChange={() => {}} />);
    expect(next.animate).toHaveBeenCalledTimes(1);
    expect(next.animate).toHaveBeenCalledWith(
      [{ transform: "translate(-10px, -32px) scaleX(0.75)" }, { transform: "none" }],
      expect.objectContaining({ duration: 220, pseudoElement: "::before" }),
    );
  });

  it("disabled 项不可点击也不触发 onChange", async () => {
    const onChange = vi.fn();
    const locked = [...items, { key: "admin", label: "管理", disabled: true }];
    render(<SegmentedTabs items={locked} value="all" onChange={onChange} ariaLabel="视图" />);
    const tab = screen.getByRole("tab", { name: "管理" });
    expect(tab).toBeDisabled();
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
  it("fill 让按钮平分行宽", () => {
    const { rerender } = render(
      <SegmentedTabs items={items} value="all" onChange={() => {}} ariaLabel="视图" fill />,
    );
    const tab = screen.getByRole("tab", { name: "全部" });
    expect(tab.className).toContain("flex-1");
    expect(tab.className).toContain("justify-center");
    rerender(<SegmentedTabs items={items} value="all" onChange={() => {}} />);
    expect(tab).not.toHaveClass("flex-1");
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
    expect(selected).toHaveClass("text-foreground");
  });

  it("选中项不在 items 中时隐藏指示条（不悬空）", () => {
    const { rerender } = render(
      <SegmentedTabs items={items} value="all" onChange={() => {}} ariaLabel="视图" />,
    );
    expect(screen.getByRole("tab", { selected: true })).toHaveAttribute("tabindex", "0");
    rerender(
      <SegmentedTabs items={items.slice(0, 2)} value="gone" onChange={() => {}} ariaLabel="视图" />,
    );
    expect(screen.queryByRole("tab", { selected: true })).toBeNull();
    expect(screen.getAllByRole("tab").map(tab => tab.tabIndex)).toEqual([0, -1]);
  });
});
