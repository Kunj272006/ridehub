import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import App from "../App";

function mockFetchSequence(sessionUser: Record<string, unknown> | null) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("/api/auth/session")) {
      return new Response(
        JSON.stringify({
          authenticated: Boolean(sessionUser),
          user: sessionUser,
          demoModeEnabled: false,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (url.includes("/api/vehicles") || url.includes("/api/shops")) {
      return new Response(
        JSON.stringify({
          vehicles: [],
          shops: [],
          dataSource: "dev_memory",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (url.includes("/api/bookings") || url.includes("/api/rewards")) {
      return new Response(
        JSON.stringify({ bookings: [], coupons: [], points: 100 }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });

  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("Frontend RBAC Routing & Pre-OTP Auth Validation", () => {
  beforeEach(() => {
    window.history.pushState({}, "", "/");
  });

  it("redirects unauthenticated visitors on /dashboard and /admin to /auth", async () => {
    mockFetchSequence(null);
    window.history.pushState({}, "", "/dashboard");
    render(<App />);

    await waitFor(() => {
      expect(window.location.pathname).toBe("/auth");
      expect(screen.getByText(/Sign In to RideHub/i)).toBeInTheDocument();
    });
  });

  it("blocks authenticated customer from accessing /dashboard with explicit 403 Unauthorized screen", async () => {
    mockFetchSequence({
      id: "user-cust-1",
      role: "customer",
      name: "Aarav Sharma",
      email: "aarav@ridehub.in",
      phone: "+91 98765 43210",
      docsStatus: "Verified",
      points: 450,
    });
    window.history.pushState({}, "", "/dashboard");
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/403 • Unauthorized Access/i)).toBeInTheDocument();
    });
  });

  it("blocks customer role from /admin and renders crisp 404 for unknown routes", async () => {
    mockFetchSequence({
      id: "user-cust-1",
      role: "customer",
      name: "Aarav Sharma",
      email: "aarav@ridehub.in",
      phone: "+91 98765 43210",
      docsStatus: "Verified",
      points: 450,
    });

    window.history.pushState({}, "", "/admin");
    const { unmount } = render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/403 • Unauthorized Access/i)).toBeInTheDocument();
    });
    unmount();

    window.history.pushState({}, "", "/nonexistent-test-404");
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Route Not Found/i)).toBeInTheDocument();
    });
  });

  it("rejects alphabetic phone on Sign In before calling /api/auth/otp/send", async () => {
    const fetchMock = mockFetchSequence(null);
    window.history.pushState({}, "", "/auth");
    render(<App />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/98765 43210/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/name@domain.com/i), {
      target: { value: "test@example.com" },
    });
    fireEvent.change(screen.getByPlaceholderText(/98765 43210/i), {
      target: { value: "abcdefghij" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Send Verification OTP Code/i }));

    await waitFor(() => {
      expect(screen.getByText(/letters are not allowed/i)).toBeInTheDocument();
    });

    const otpCalls = fetchMock.mock.calls.filter((call) =>
      String(call[0]).includes("/api/auth/otp/send")
    );
    expect(otpCalls).toHaveLength(0);
  });
});
