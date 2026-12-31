import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PurchasePanel } from "./purchase-panel";

describe("PurchasePanel", () => {
  it("groups labelled controls, caps quantity, and announces the selected configuration", async () => {
    const user = userEvent.setup();

    render(
      <PurchasePanel
        colours={["Bone", "Graphite"]}
        finishOptions={[
          { name: "Standard", surcharge: { amountMinor: 0, currency: "CAD" } },
          { name: "Glossy", surcharge: { amountMinor: 200, currency: "CAD" } },
        ]}
        stockByColour={{ Bone: 12, Graphite: 3 }}
        maximumQuantity={15}
        name="Monitor Riser"
        productId="monitor-riser"
        basePrice={{ amountMinor: 12900, currency: "CAD" }}
      />,
    );

    expect(
      screen.getByRole("group", { name: "Select a configuration" }),
    ).toBeInTheDocument();

    const finish = screen.getByRole("combobox", { name: "Print Finish" });
    const colour = screen.getByRole("combobox", { name: "Colour" });
    const quantity = screen.getByRole("combobox", { name: "Quantity" });

    expect(quantity).toHaveTextContent("10");
    expect(quantity.querySelectorAll("option")).toHaveLength(10);
    expect(finish).toHaveValue("Standard");
    expect(screen.getByRole("option", { name: "Default (included)" })).toBeInTheDocument();
    expect(screen.getByText("$129.00 per object · 12 available")).toBeInTheDocument();

    finish.focus();
    expect(finish).toHaveFocus();
    await user.tab();
    expect(colour).toHaveFocus();
    await user.tab();
    expect(quantity).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Add to cart" })).toHaveFocus();

    await user.selectOptions(finish, "Glossy");
    expect(screen.getByRole("button", { name: "Add to cart" })).toBeDisabled();
    expect(screen.getByText(/131.00 per object/)).toBeVisible();
    await user.selectOptions(finish, "Standard");
    await user.selectOptions(colour, "Graphite");
    await user.selectOptions(quantity, "3");
    await user.click(screen.getByRole("button", { name: "Add to cart" }));

    expect(finish).toHaveValue("Standard");
    expect(colour).toHaveValue("Graphite");
    expect(quantity).toHaveValue("3");
    expect(screen.getByText("$129.00 per object · 3 available")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Added Monitor Riser to cart.",
    );
  });
});
