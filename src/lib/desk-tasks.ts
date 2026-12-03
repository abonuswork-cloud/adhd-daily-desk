export type Task = { id: string; text: string; done: boolean };
export type Block = { id: string; label: string; minutes: number; category: string; tasks: Task[]; addedTasks?: boolean };

export function addOwnTask(blocks: Block[], task: Task, blockId: string): Block[] {
  if (blocks.some((block) => block.addedTasks)) {
    return blocks.map((block) => block.addedTasks
      ? { ...block, tasks: [...block.tasks, task] }
      : block);
  }
  return [...blocks, { id: blockId, label: "Added tasks", minutes: 0, category: "", addedTasks: true, tasks: [task] }];
}