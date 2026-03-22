export type GlobalRole = 'GLOBAL_ADMIN' | 'USER';

export interface JwtPayload {
  userId: string;
  email: string;
  role: GlobalRole;
}

export interface RegisterBody {
  name: string;
  email: string;
  password: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: GlobalRole;
  avatarUrl: string | null;
  createdAt: Date;
}