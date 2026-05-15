import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import LandingPage from "../pages/Landing";

describe("LandingPage", () => {
  it("renders the hero headline and primary CTA", () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/mental math/i);
    expect(screen.getByRole("link", { name: /play now/i })).toHaveAttribute("href", "/play");
  });
});
