import { afterEach, expect, test } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import type { ToolInvocation } from "ai";
import { getLabel, ToolInvocationBadge } from "../ToolInvocationBadge";

afterEach(() => {
  cleanup();
});

// ── getLabel unit tests ───────────────────────────────────────────────────────

test("getLabel: str_replace_editor create returns Creating filename", () => {
  expect(getLabel("str_replace_editor", { command: "create", path: "/App.jsx" })).toBe("Creating App.jsx");
});

test("getLabel: str_replace_editor str_replace returns Editing filename", () => {
  expect(getLabel("str_replace_editor", { command: "str_replace", path: "/components/Card.jsx" })).toBe("Editing Card.jsx");
});

test("getLabel: str_replace_editor view returns Viewing filename", () => {
  expect(getLabel("str_replace_editor", { command: "view", path: "/index.ts" })).toBe("Viewing index.ts");
});

test("getLabel: str_replace_editor insert returns Editing filename", () => {
  expect(getLabel("str_replace_editor", { command: "insert", path: "/utils.ts" })).toBe("Editing utils.ts");
});

test("getLabel: str_replace_editor undo_edit returns Undoing edit in filename", () => {
  expect(getLabel("str_replace_editor", { command: "undo_edit", path: "/App.jsx" })).toBe("Undoing edit in App.jsx");
});

test("getLabel: file_manager rename returns Renaming source filename", () => {
  expect(getLabel("file_manager", { command: "rename", path: "/old.tsx", new_path: "/new.tsx" })).toBe("Renaming old.tsx");
});

test("getLabel: file_manager delete returns Deleting filename", () => {
  expect(getLabel("file_manager", { command: "delete", path: "/remove-me.ts" })).toBe("Deleting remove-me.ts");
});

test("getLabel: unknown tool name returns tool name verbatim", () => {
  expect(getLabel("some_other_tool", { command: "do_thing", path: "/file.ts" })).toBe("some_other_tool");
});

test("getLabel: str_replace_editor with no path falls back to tool name in label", () => {
  expect(getLabel("str_replace_editor", { command: "create" })).toBe("Creating str_replace_editor");
});

test("getLabel: str_replace_editor with unknown command returns tool name verbatim", () => {
  expect(getLabel("str_replace_editor", { command: "unknown_cmd", path: "/App.jsx" })).toBe("str_replace_editor");
});

test("getLabel: file_manager with no path falls back to tool name in label", () => {
  expect(getLabel("file_manager", { command: "delete" })).toBe("Deleting file_manager");
});

// ── ToolInvocationBadge render tests ─────────────────────────────────────────

test("shows spinner and label when state is call", () => {
  const tool: ToolInvocation = {
    toolCallId: "1",
    toolName: "str_replace_editor",
    args: { command: "create", path: "/App.jsx" },
    state: "call",
  };

  const { container } = render(<ToolInvocationBadge tool={tool} />);

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  expect(container.querySelector("svg.animate-spin")).toBeDefined();
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("shows spinner and label when state is partial-call", () => {
  const tool: ToolInvocation = {
    toolCallId: "2",
    toolName: "str_replace_editor",
    args: { command: "view", path: "/index.ts" },
    state: "partial-call",
  };

  const { container } = render(<ToolInvocationBadge tool={tool} />);

  expect(screen.getByText("Viewing index.ts")).toBeDefined();
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("shows green dot and label when state is result with truthy result", () => {
  const tool: ToolInvocation = {
    toolCallId: "3",
    toolName: "str_replace_editor",
    args: { command: "create", path: "/App.jsx" },
    state: "result",
    result: "Success",
  };

  const { container } = render(<ToolInvocationBadge tool={tool} />);

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  expect(container.querySelector(".bg-emerald-500")).toBeDefined();
  expect(container.querySelector("svg")).toBeNull();
});

test("shows spinner when state is result but result is falsy", () => {
  const tool: ToolInvocation = {
    toolCallId: "4",
    toolName: "str_replace_editor",
    args: { command: "str_replace", path: "/Card.jsx" },
    state: "result",
    result: "",
  };

  const { container } = render(<ToolInvocationBadge tool={tool} />);

  expect(screen.getByText("Editing Card.jsx")).toBeDefined();
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("renders file_manager rename in loading state", () => {
  const tool: ToolInvocation = {
    toolCallId: "5",
    toolName: "file_manager",
    args: { command: "rename", path: "/old.tsx", new_path: "/new.tsx" },
    state: "call",
  };

  render(<ToolInvocationBadge tool={tool} />);
  expect(screen.getByText("Renaming old.tsx")).toBeDefined();
});

test("renders file_manager delete in done state", () => {
  const tool: ToolInvocation = {
    toolCallId: "6",
    toolName: "file_manager",
    args: { command: "delete", path: "/remove-me.ts" },
    state: "result",
    result: "Deleted",
  };

  const { container } = render(<ToolInvocationBadge tool={tool} />);
  expect(screen.getByText("Deleting remove-me.ts")).toBeDefined();
  expect(container.querySelector(".bg-emerald-500")).toBeDefined();
});

test("falls back to tool name for unknown tool", () => {
  const tool: ToolInvocation = {
    toolCallId: "7",
    toolName: "unknown_tool",
    args: {},
    state: "call",
  };

  render(<ToolInvocationBadge tool={tool} />);
  expect(screen.getByText("unknown_tool")).toBeDefined();
});

test("badge has expected styling classes", () => {
  const tool: ToolInvocation = {
    toolCallId: "8",
    toolName: "str_replace_editor",
    args: { command: "view", path: "/App.jsx" },
    state: "call",
  };

  const { container } = render(<ToolInvocationBadge tool={tool} />);
  const badge = container.firstChild as HTMLElement;
  expect(badge.className).toContain("inline-flex");
  expect(badge.className).toContain("bg-neutral-50");
  expect(badge.className).toContain("rounded-lg");
  expect(badge.className).toContain("font-mono");
  expect(badge.className).toContain("border-neutral-200");
});
