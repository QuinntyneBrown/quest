/** The path of each icon, drawn on a 24 × 24 grid as in the mocks. */
export const ICON_PATHS = {
  routes: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  history: 'M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2',
  playlist: 'M12 12H3M16 6H3M12 18H3M16 12l5 3-5 3v-6Z',
  'not-found': 'M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0zM21 21l-4.35-4.35M8.5 8.5l5 5M13.5 8.5l-5 5',
  plus: 'M5 12h14M12 5v14',
  bluetooth: 'm7 7 10 10-5 5V2l5 5L7 17',
  check: 'M20 6 9 17l-5-5',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0zM12 16v-4M12 8h.01',
  warning:
    'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3ZM12 9v4M12 17h.01',
  'no-screen': 'M2 3h20v14H2zM8 21h8M12 17v4M9.5 7.5l5 5M14.5 7.5l-5 5',
  close: 'M18 6 6 18M6 6l12 12',
  'chevron-down': 'm6 9 6 6 6-6',
  storage:
    'M21 5c0 1.66-4 3-9 3S3 6.66 3 5s4-3 9-3 9 1.34 9 3zM3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5M3 12c0 1.66 4 3 9 3s9-1.34 9-3',
  retry:
    'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5',
} as const;

export type IconName = keyof typeof ICON_PATHS;
