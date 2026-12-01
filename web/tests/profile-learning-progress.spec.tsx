import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getPracticeAnalytics = vi.fn();
const fetchAccountProgress = vi.fn();

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, unknown>) =>
      vars ? key.replace(/\{\{(\w+)\}\}/g, (_, name) => String(vars[name])) : key,
    i18n: { language: "en" },
  }),
}));
vi.mock("@/lib/practice-api", () => ({
  getPracticeAnalytics: (...args: unknown[]) => getPracticeAnalytics(...args),
}));
vi.mock("@/lib/profile-api", () => ({
  fetchAccountProgress: (...args: unknown[]) => fetchAccountProgress(...args),
}));

import { LearningProgressCard } from "@/components/profile/LearningProgressCard";

function report(reviews: number[], correct: number) {
  const daily = Array.from({ length: 30 }, (_, index) => ({
    date: `2026-11-${String(index + 1).padStart(2, "0")}`,
    questions: 0,
    mistakes: 0,
    reviews: index >= 23 ? reviews[index - 23] : 1,
  }));
  return {
    timezone: "UTC",
    days: 30,
    start_date: daily[0].date,
    end_date: daily[29].date,
    updated_at: 0,
    daily,
    sources: [],
    totals: { questions: 0, mistakes: 0, reviews: daily.reduce((sum, day) => sum + day.reviews, 0) },
    correct_reviews: correct,
  };
}

describe("LearningProgressCard", () => {
  beforeEach(() => {
    getPracticeAnalytics.mockReset();
    fetchAccountProgress.mockReset();
  });

  it("shows real counts across all workspaces and labels the chart as reviewed questions", async () => {
    getPracticeAnalytics.mockResolvedValue(report([0, 2, 0, 3, 1, 0, 4], 20));
    fetchAccountProgress.mockResolvedValue([
      { book_id: "a", name: "Calculus", kp_count: 10, avg_mastery_pct: 64, mastered_kp_count: 6, updated_at: 2 },
      { book_id: "b", name: "Physics", kp_count: 5, avg_mastery_pct: 20, mastered_kp_count: 1, updated_at: 1 },
    ]);
    render(<LearningProgressCard />);

    await screen.findByText("Calculus");
    expect(getPracticeAnalytics).toHaveBeenCalledWith("", 30, "*");
    // 7-day reviews: 0+2+0+3+1+0+4 = 10; mastered 6+1 = 7; accuracy 20 / (23 + 10) = 61%.
    expect(screen.getByText("10")).toBeTruthy();
    expect(screen.getByText("7")).toBeTruthy();
    expect(screen.getByText("61%")).toBeTruthy();
    expect(screen.getByText("6 of 10 mastered")).toBeTruthy();
    expect(screen.getByText("60%")).toBeTruthy();
    expect(screen.getByRole("listitem", { name: "Today: 4" })).toBeTruthy();
    expect(screen.getByText(/Study time is not recorded yet/)).toBeTruthy();
  });

  it("shows a dash instead of inventing an accuracy with no reviews", async () => {
    const empty = report([0, 0, 0, 0, 0, 0, 0], 0);
    empty.daily.forEach((day) => (day.reviews = 0));
    empty.totals.reviews = 0;
    getPracticeAnalytics.mockResolvedValue(empty);
    fetchAccountProgress.mockResolvedValue([]);
    render(<LearningProgressCard />);

    await screen.findByText("No learning paths yet.");
    expect(screen.getAllByText("—")).toHaveLength(1);
  });

  it("offers a retry when nothing could be loaded", async () => {
    getPracticeAnalytics.mockRejectedValue(new Error("down"));
    fetchAccountProgress.mockRejectedValue(new Error("down"));
    render(<LearningProgressCard />);

    await screen.findByRole("alert");
    getPracticeAnalytics.mockResolvedValue(report([0, 0, 0, 0, 0, 0, 1], 1));
    fetchAccountProgress.mockResolvedValue([]);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });
});
