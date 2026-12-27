import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Sign-in and sign-up follow docs/design/prototype/login.html: one card with a
// "Sign in | Sign up" switch, a title and lead per mode, and a password field
// that can be shown.
const { auth, t } = vi.hoisted(() => ({
  auth: {
    login: vi.fn(),
    fetchAuthStatus: vi.fn(),
    checkIsFirstUser: vi.fn(),
    fetchRegistrationOpen: vi.fn(),
    register: vi.fn(),
  },
  t: (key: string) => key,
}));
vi.mock("react-i18next", () => ({ useTranslation: () => ({ t, i18n: { language: "en" } }) }));
vi.mock("@/lib/auth", () => auth);
vi.mock("next/navigation", () => ({ usePathname: () => '/',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("next=/market"),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

import LoginPage from "@/app/(auth)/login/page";
import RegisterPage from "@/app/(auth)/register/page";

beforeEach(() => {
  Object.values(auth).forEach((fn) => fn.mockReset());
  auth.fetchAuthStatus.mockResolvedValue({ authenticated: false });
  auth.checkIsFirstUser.mockResolvedValue(false);
  auth.fetchRegistrationOpen.mockResolvedValue(true);
});

describe("sign-in page", () => {
  it("leads with the welcome title and a switch to sign up that keeps the return path", async () => {
    render(<LoginPage />);
    expect(await screen.findByRole("heading", { level: 1, name: "Welcome back to DeepTutor" })).toBeTruthy();
    expect(screen.getByText("Sign in to pick up yesterday's reviews and mastery paths.")).toBeTruthy();
    const modes = within(screen.getByRole("navigation", { name: "Sign in or sign up" }));
    expect(modes.getByRole("link", { name: "Sign in" }).getAttribute("aria-current")).toBe("page");
    expect(modes.getByRole("link", { name: "Sign up" }).getAttribute("href")).toBe("/register?next=%2Fmarket");
  });

  it("lets the password be shown and hidden again", async () => {
    render(<LoginPage />);
    const password = (await screen.findByLabelText("Password")) as HTMLInputElement;
    expect(password.type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password.type).toBe("text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password.type).toBe("password");
  });
});

describe("sign-up page", () => {
  it("titles the card for a new account and marks the sign-up mode", async () => {
    render(<RegisterPage />);
    expect(await screen.findByRole("heading", { level: 1, name: "Create your account" })).toBeTruthy();
    expect(screen.getByText("After signing up you get your own learning space, subjects and tutors.")).toBeTruthy();
    const modes = within(screen.getByRole("navigation", { name: "Sign in or sign up" }));
    expect(modes.getByRole("link", { name: "Sign up" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getAllByRole("button", { name: "Show password" })).toHaveLength(2);
  });
});
