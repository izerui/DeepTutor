import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataTable, type Column } from "@/shared/ui/DataTable";
import { useAddressState } from "@/shared/ui/address-state";
import { FilterBar, matches } from "@/shared/ui/FilterBar";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({ i18n: { language: "en" }, t: (key: string, values?: Record<string, unknown>) => key.replace(/{{(\w+)}}/g, (_, name) => String(values?.[name])) }),
}));

interface Row { id: string; name: string; done: number | null }
const ROWS: Row[] = Array.from({ length: 23 }, (_, index) => ({ id: `r${index}`, name: `Row ${index}`, done: index === 3 ? null : index }));
const COLUMNS: Column<Row>[] = [
  { key: "name", header: "Name", cell: (row) => row.name },
  { key: "done", header: "Done", cell: (row) => String(row.done ?? "—"), sort: (row) => row.done },
];
const names = () => screen.getAllByTestId("row").map((row) => within(row).getAllByRole("cell").find((cell) => cell.textContent?.startsWith("Row"))?.textContent);

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, "", "/list");
});
afterEach(() => vi.restoreAllMocks());

describe("DataTable", () => {
  it("sorts down, up, then back to the given order, with unknown values last", () => {
    render(<DataTable label="Things" storageKey="t" rows={ROWS} rowKey={(row) => row.id} columns={COLUMNS} rowTestId="row" />);
    const header = () => screen.getByRole("columnheader", { name: /Done/ });
    const sort = within(header()).getByRole("button");
    expect(header().getAttribute("aria-sort")).toBeNull();
    fireEvent.click(sort);
    expect(header().getAttribute("aria-sort")).toBe("descending");
    expect(names()[0]).toBe("Row 22");
    fireEvent.click(sort);
    expect(header().getAttribute("aria-sort")).toBe("ascending");
    expect(names().slice(0, 4)).toEqual(["Row 0", "Row 1", "Row 2", "Row 4"]);
    fireEvent.click(sort);
    expect(names().slice(0, 4)).toEqual(["Row 0", "Row 1", "Row 2", "Row 3"]);
  });

  it("offers batch actions for the ticked rows only and clears them afterwards", () => {
    const run = vi.fn();
    render(<DataTable label="Things" storageKey="t" rows={ROWS} rowKey={(row) => row.id} columns={COLUMNS} rowTestId="row"
      bulk={{ actions: (rows, clear) => <button onClick={() => { run(rows.map((row) => row.id)); clear(); }}>Remove</button> }} />);
    expect(screen.queryByText("Remove")).toBeNull();
    const ticks = screen.getAllByRole("checkbox", { name: /Select this row/ });
    fireEvent.click(ticks[0]);
    fireEvent.click(ticks[2]);
    fireEvent.click(screen.getByText("Remove"));
    expect(run).toHaveBeenCalledWith(["r0", "r2"]);
    expect(screen.queryByText("Remove")).toBeNull();
  });
});

describe("FilterBar and the address", () => {
  function Harness() {
    const [values, set] = useAddressState(["q", "kind"]);
    return (
      <>
        <FilterBar values={values} onChange={set} search={{ key: "q", placeholder: "Find" }}
          fields={[{ key: "kind", label: "Kind", any: "All kinds", options: [{ value: "book", label: "Book" }] }]} />
        <output>{`${values.q}|${values.kind}`}</output>
      </>
    );
  }
  it("keeps the conditions in the address and reads them back", () => {
    window.history.replaceState(null, "", "/list?kind=book&other=1");
    render(<Harness />);
    expect(screen.getByRole("status").textContent).toBe("|book");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "" } });
    expect(window.location.search).toBe("?other=1");
  });
  it("matches every word, in any field, whatever the case", () => {
    expect(matches("lim FUN", "Functions", "Limits")).toBe(true);
    expect(matches("lim sets", "Functions", "Limits")).toBe(false);
  });
});
