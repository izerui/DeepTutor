import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ListPage } from "@/components/layout/ListPage";
import type { Column } from "@/shared/ui/DataTable";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ i18n: { language: "en" }, t: (key: string, values?: Record<string, unknown>) => key.replace(/{{(\w+)}}/g, (_, name) => String(values?.[name])) }),
}));

interface Row { id: string; name: string; rank: number }
const ROWS: Row[] = Array.from({ length: 45 }, (_, index) => ({ id: `r${index}`, name: `Row ${index}`, rank: index }));
const COLUMNS: Column<Row>[] = [
  { key: "name", header: "Name", cell: (row) => row.name },
  { key: "rank", header: "Rank", cell: (row) => row.rank, sort: (row) => row.rank },
];
const remove = vi.fn();
const show = (initialKey?: string) => render(
  <ListPage title="Things" label="Things" storageKey="things" rowTestId="row" rows={ROWS} rowKey={(row) => row.id} columns={COLUMNS}
    initialKey={initialKey} empty={{ title: "None" }} search={{ placeholder: "Find", text: (row) => [row.name] }}
    filters={[{ key: "odd", label: "Odd", any: "Any", options: [{ value: "1", label: "Odd only" }], test: (row) => row.rank % 2 === 1 }]}
    detail={(row) => <p data-testid="detail">{row.name}</p>}
    bulk={{ actions: (rows) => <button onClick={() => remove(rows.map((row) => row.id))}>Remove</button> }} />,
);
const detail = () => screen.getByTestId("detail").textContent;
const first = () => screen.getAllByTestId("row")[0].dataset.row;
const goTo = (page: number) => fireEvent.click(screen.getByRole("button", { name: String(page) }));

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, "", "/things");
  remove.mockClear();
});

describe("ListPage", () => {
  it("shows the detail of a row on the page in view, never of one left behind", () => {
    show();
    fireEvent.click(screen.getByText("Row 3"));
    expect(detail()).toBe("Row 3");
    goTo(2);
    expect(first()).toBe("r20");
    expect(detail()).toBe("Row 20");
  });

  it("acts only on what is ticked on the page in view", () => {
    show();
    fireEvent.click(within(screen.getAllByTestId("row")[0]).getByRole("checkbox"));
    goTo(2);
    expect(screen.queryByText("Remove")).toBeNull();
    fireEvent.click(within(screen.getAllByTestId("row")[1]).getByRole("checkbox"));
    fireEvent.click(screen.getByText("Remove"));
    expect(remove).toHaveBeenCalledWith(["r21"]);
    goTo(1);
    expect(screen.queryByText("Remove")).toBeNull();
    fireEvent.click(within(screen.getAllByTestId("row")[0]).getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: /Rank/ }));
    expect(screen.queryByText("Remove")).toBeNull();
  });

  it("keeps page and order in the address, and starts from the top when a condition changes", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: /Rank/ }));
    goTo(2);
    expect(new URLSearchParams(window.location.search).get("sort")).toBe("rank:desc");
    expect(new URLSearchParams(window.location.search).get("page")).toBe("2");
    expect(first()).toBe("r24");
    fireEvent.change(screen.getByRole("combobox", { name: "Odd" }), { target: { value: "1" } });
    expect(new URLSearchParams(window.location.search).get("page")).toBeNull();
    expect(first()).toBe("r43");
  });

  it("comes back to the page and order the address names, and survives a page that is gone", () => {
    window.history.replaceState(null, "", "/things?sort=rank:desc&page=3");
    show();
    expect(first()).toBe("r4");
    act(() => {
      window.history.replaceState(null, "", "/things?page=99");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(first()).toBe("r40");
  });

  it("opens on the page that holds the row a link names, and still lets one leave it", () => {
    show("r25");
    expect(first()).toBe("r20");
    expect(detail()).toBe("Row 25");
    goTo(1);
    expect(first()).toBe("r0");
    fireEvent.change(screen.getByRole("combobox", { name: "Odd" }), { target: { value: "1" } });
    expect(first()).toBe("r1");
    // Said in the address, so a reload does not jump back to the link's page.
    expect(new URLSearchParams(window.location.search).get("page")).toBe("1");
  });
});
