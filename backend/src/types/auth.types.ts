// ─── Payload stored inside JWT tokens ────────────────────────────────────────
export interface JwtPayload {
  userId: string;
  email: string;
  role: GlobalRole;
}

// ─── Global roles (project-level roles live on ProjectMember) ─────────────────
export enum GlobalRole {
  GLOBAL_ADMIN = 'GLOBAL_ADMIN',
  USER = 'USER',
}

// ─── Request bodies ───────────────────────────────────────────────────────────
export interface RegisterBody {
  name: string;
  email: string;
  password: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

// ─── Safe user shape returned to clients (never includes passwordHash) ────────
export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: GlobalRole;
  avatarUrl: string | null;
  createdAt: Date;
}