export type CommandAction = {
  id: string;
  label: string;
  shortcut: string;
  intent: "navigate" | "create" | "ai" | "automation";
};

export const commandActions: CommandAction[] = [
  { id: "new-client", label: "Create client", shortcut: "N", intent: "create" },
  { id: "risk-scan", label: "Run AI risk scan", shortcut: "R", intent: "ai" },
  { id: "quote", label: "Generate ACA quote", shortcut: "Q", intent: "automation" },
  { id: "documents", label: "Open document queue", shortcut: "D", intent: "navigate" },
];
