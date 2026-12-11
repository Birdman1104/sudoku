export const THEME = {
  // Backgrounds
  bgApp: 0xf8fafc,
  bgBoard: 0xffffff,
  bgCard: 0xffffff,
  bgSubtle: 0xf1f5f9,

  // Board grid lines
  gridThin: 0xcbd5e1,
  gridThick: 0x334155,
  boardBorder: 0x334155,

  // Cell highlights (matching clean Sudoku style)
  cellDefault: 0xffffff,
  cellPeer: 0xeef4fb,
  cellSameValue: 0xc6dcf8,
  cellSelected: 0xbad6f9,
  cellErrorBg: 0xfee2e2,
  cellHintTarget: 0xfef08a,
  cellHintUnit: 0xfef9c3,

  // Text colors
  textPrimary: 0x1e293b,
  textSecondary: 0x64748b,
  textMuted: 0x94a3b8,
  textUser: 0x2563eb,
  textError: 0xdc2626,
  textNote: 0x64748b,
  textNoteHighlight: 0x1d4ed8,

  // Brand & Interactive
  primary: 0x2563eb,
  primaryHover: 0x1d4ed8,
  primaryLight: 0xdbeafe,
  disabled: 0xcbd5e1,

  // Action buttons
  btnCircleBg: 0xffffff,
  btnCircleBorder: 0xe2e8f0,
  btnCircleActiveBg: 0xdbeafe,
  btnCircleActiveBorder: 0x2563eb,
  btnIcon: 0x2563eb,
  btnLabel: 0x64748b,
  badgeOffBg: 0xe2e8f0,
  badgeOffText: 0x64748b,
  badgeOnBg: 0x2563eb,
  badgeOnText: 0xffffff,

  // Win & Lose modal palettes
  winAccent: 0x16a34a,
  winBgLight: 0xdcfce7,
  loseAccent: 0x64748b,
  loseBgLight: 0xe2e8f0,
  loseDanger: 0xdc2626,

  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
} as const;
