import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

const { auth, router } = vi.hoisted(() => ({
  auth: { value: { enabled: true, isAdmin: false, loading: false } },
  router: { replace: vi.fn() },
}));
vi.mock("@/hooks/useAuthStatus", () => ({ useAuthStatus: () => auth.value }));
vi.mock("next/navigation", () => ({ usePathname: () => '/', useRouter: () => router }));

import { AdminGate } from "@/components/admin/AdminGate";

beforeEach(() => router.replace.mockReset());

it("sends a learner who opens an admin address back home, without showing the admin pages", () => {
  auth.value = { enabled: true, isAdmin: false, loading: false };
  render(<AdminGate><p>admin pages</p></AdminGate>);
  expect(screen.queryByText("admin pages")).toBeNull();
  expect(router.replace).toHaveBeenCalledWith("/start");
});

it("waits for the account before deciding", () => {
  auth.value = { enabled: true, isAdmin: false, loading: true };
  render(<AdminGate><p>admin pages</p></AdminGate>);
  expect(screen.queryByText("admin pages")).toBeNull();
  expect(router.replace).not.toHaveBeenCalled();
});

it("shows the administration to administrators", () => {
  auth.value = { enabled: true, isAdmin: true, loading: false };
  render(<AdminGate><p>admin pages</p></AdminGate>);
  expect(screen.getByText("admin pages")).toBeTruthy();
  expect(router.replace).not.toHaveBeenCalled();
});
