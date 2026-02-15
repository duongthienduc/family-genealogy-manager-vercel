export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER'
}

export enum Role {
  ADMIN = 'ADMIN',
  USER = 'USER',
  GUEST = 'GUEST'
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
  occupation?: string;
  placeOfBirth?: string;
  biography?: string;
  notes?: string;
}

export interface User {
  username: string;
  role: Role;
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