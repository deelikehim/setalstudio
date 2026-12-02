import { describe, it, expect } from "vitest";
import { homeOrder, workOrder } from "./portfolio";

const items = [
  { id: "a", homePosition: 2, workPosition: null },
  { id: "b", homePosition: null, workPosition: 1 },
  { id: "c", homePosition: 1, workPosition: 2 },
];

describe("portfolio ordering", () => {
  it("homepage shows only placed items, first position first", () => {
    expect(homeOrder(items).map((i) => i.id)).toEqual(["c", "a"]);
  });
  it("work page uses its own separate order", () => {
    expect(workOrder(items).map((i) => i.id)).toEqual(["b", "c"]);
  });
});
