import { expect, it } from "vitest";
import { total } from "./fautif";

it("additionne deux nombres", () => {
  expect(total(1, 1)).toBe(3);
});
