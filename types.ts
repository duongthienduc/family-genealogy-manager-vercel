export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER'
}

export enum Role {
  ADMIN = 'ADMIN',
  EDITOR = 'EDITOR',
  READ_ONLY = 'READ_ONLY'
}

export interface FamilyMember {
  id: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  birthDate?: string; // ISO string YYYY-MM-DD
  deathDate?: string; // ISO string YYYY-MM-DD
  isAlive: boolean;
  photoUrl?: string;
  
  // Relationships
  fatherId?: string;
  motherId?: string;
  spouseIds: string[]; // IDs of spouses
  childrenIds: string[]; // IDs of children

  // Extended Info
  biography?: string;
  notes?: string;
}

export interface User {
  id: string;
  username: string;
  email?: string;
  emailVerified?: boolean;
  role: Role;
  createdAt: string;
}

export interface CeremonialEvent {
  id: string;
  title: string;
  lunarDay: number;
  lunarMonth: number;
  lunarYear?: number; // Optional. If null/undefined, it repeats every year.
  description?: string;
  type: 'ANNIVERSARY' | 'FESTIVAL' | 'OTHER';
}

export interface TreeStats {
  totalMembers: number;
  livingMembers: number;
  deceasedMembers: number;
  generations: number;
  averageLifespan: number;
}

export interface AuditLog {
  id: number;
  action: string;
  details: string;
  actor: string;
  createdAt: string;
}