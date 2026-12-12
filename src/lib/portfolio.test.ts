import assert from "node:assert/strict";
import test from "node:test";
import { homeOrder, workOrder } from "./portfolio";

const items = [
  { id: "a", homePosition: 2, workPosition: null },
  { id: "b", homePosition: null, workPosition: 1 },
  { id: "c", homePosition: 1, workPosition: 2 },
];

test("homepage shows only placed items, first position first", () => {
  assert.deepEqual(homeOrder(items).map((i) => i.id), ["c", "a"]);
});

test("work page uses its own separate order", () => {
  assert.deepEqual(workOrder(items).map((i) => i.id), ["b", "c"]);
});
