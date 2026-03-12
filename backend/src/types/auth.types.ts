export type GlobalRole = 'GLOBAL_ADMIN' | 'USER';

// ─── Payload stored inside JWT tokens ────────────────────────────────────────
export interface JwtPayload {
  userId: string;
  email: string;
  role: GlobalRole;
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