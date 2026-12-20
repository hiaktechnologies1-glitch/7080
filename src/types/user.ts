export type UserRole = 'owner' | 'manager' | 'cashier' | 'kitchen' | 'rider';

export interface StaffUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  quickPin?: string; // 4-digit PIN for fast counter tablet shift switching
  createdAt: string;
  lastLoginAt?: string;
}

export interface AuthSession {
  user: StaffUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
