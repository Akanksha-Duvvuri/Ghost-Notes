export type ImportResult =
  | { type: 'html'; content: string; raw: string }
  | { type: 'text'; content: string; raw: string };

export interface GhostAPI {
  importNotes: () => Promise<ImportResult | null>;
  closeApp: () => void;
  hideWindow: () => void;
  onAdvanceLine: (callback: (direction: 1 | -1) => void) => void;
}

declare global {
  interface Window {
    ghostAPI: GhostAPI;
  }
}
