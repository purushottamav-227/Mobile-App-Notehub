export const roles = ['user', 'admin'] as const;
export type Role = (typeof roles)[number];

export const noteStatuses = ['pending', 'approved', 'rejected'] as const;
export type NoteStatus = (typeof noteStatuses)[number];
