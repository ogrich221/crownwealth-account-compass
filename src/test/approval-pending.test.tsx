import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ApprovalPendingCard } from "@/components/bank/ApprovalPendingCard";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

describe("ApprovalPendingCard", () => {
  it("renders the Crownwealth Bank logo, waiting-for-approval write-up, and actions for pending users", () => {
    const onCheckStatus = vi.fn();
    const onSignOut = vi.fn();

    render(
      <ApprovalPendingCard
        status="pending"
        fullName="Ada Lovelace"
        email="ada@example.com"
        onCheckStatus={onCheckStatus}
        onSignOut={onSignOut}
      />,
    );

    expect(screen.getByText("CROWNWEALTH")).toBeInTheDocument();
    expect(screen.getByText("Awaiting Administrator Approval")).toBeInTheDocument();
    expect(screen.getByText(/Welcome, Ada — Your Account Is Under Review/)).toBeInTheDocument();
    expect(screen.getByText(/ada@example.com/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Check approval status/i }));
    expect(onCheckStatus).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Sign out/i }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("shows continue application link when status is incomplete", () => {
    render(
      <ApprovalPendingCard
        status="incomplete"
        fullName={null}
        email="new@example.com"
        onCheckStatus={vi.fn()}
        onSignOut={vi.fn()}
      />,
    );

    expect(screen.getByText("Application Incomplete")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Continue application/i })).toHaveAttribute("href", "/open-account");
  });
});
