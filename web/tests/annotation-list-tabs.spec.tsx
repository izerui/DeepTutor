import { render } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { AnnotationList } from "@/components/reading/AnnotationList";
import { initI18n } from "@/i18n/init";

beforeAll(() => {
  initI18n("en");
});

describe("AnnotationList 页签", () => {
  it("页签区只有一个 tablist（不嵌套）", () => {
    const { container } = render(
      <AnnotationList
        annotations={[]}
        unit="page"
        activeId={null}
        onSelect={() => {}}
        onDelete={() => {}}
      />,
    );
    const tablists = container.querySelectorAll('[role="tablist"]');
    expect(tablists).toHaveLength(1);
    expect(container.querySelectorAll('[role="tab"]')).toHaveLength(2);
  });
});
