// Both controls must span the project's accepted values. Otherwise the
// platform silently clamps a range input but the renderer uses the saved value.
export const levelRange = { min: -72, max: 24, step: 0.5 } as const
export const pitchRange = { min: -24, max: 24, step: 0.1 } as const
export const targetRange = { min: -36, max: -8, step: 0.5 } as const
export const vocalStyles = [
  ['natural', '自然'],
  ['subtle', '轻微'],
  ['smooth', '柔和'],
  ['song', '翻唱'],
] as const
