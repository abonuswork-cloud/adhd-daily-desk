import { describe, expect, it } from "vitest";
import { addOwnTask, type Block } from "../lib/desk-tasks";

const task = { id: "own-1", text: "Send my invoice", done: false };
const planned: Block = { id: "plan-1", label: "Read", minutes: 60, category: "Hobby Maxxing", tasks: [{ id: "read-1", text: "Read a chapter", done: false }] };

describe("manually added desk tasks", () => {
  it("creates a separate bucket without changing the final planned block", () => {
    const blocks = addOwnTask([planned], task, "added-1");
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toEqual(planned);
    expect(blocks[1]?.tasks).toEqual([task]);
  });

  it("leaves the added bucket untimed, including on an empty desk", () => {
    expect(addOwnTask([], task, "added-1")[0]?.minutes).toBe(0);
  });

  it("keeps subsequent own tasks in their bucket even after another timed block is added", () => {
    const first = addOwnTask([], task, "added-1");
    const second = { id: "own-2", text: "Reply to email", done: false };
    const blocks = addOwnTask([...first, planned], second, "unused");
    expect(blocks).toHaveLength(2);
    expect(blocks[0]?.tasks).toEqual([task, second]);
    expect(blocks[1]).toEqual(planned);
  });
});