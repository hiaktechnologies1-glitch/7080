import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, KeyRound } from 'lucide-react';
import { BRAND, MOCK_STAFF } from '../lib/mockData';
import { StaffUser, UserRole } from '../types/user';

interface LoginProps {
  onLoginSuccess: (user: StaffUser) => void;
}

const ROLE_ROUTE_MAP: Record<UserRole, string> = {
  owner: '/admin',
  manager: '/admin',
  cashier: '/pos',
  kitchen: '/kitchen',
  rider: '/rider',
};

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState(MOCK_STAFF[2].email);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleQuickRoleLogin = (staff: StaffUser) => {
    onLoginSuccess(staff);
    navigate(ROLE_ROUTE_MAP[staff.role]);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const matched = MOCK_STAFF.find(
      (s) => s.email.toLowerCase() === email.trim().toLowerCase()
    );

    if (!matched) {
      setError('No staff account found with that email.');
      return;
    }

    if (pin && matched.quickPin && pin !== matched.quickPin) {
      setError('Invalid 4-digit shift PIN.');
      return;
    }

    onLoginSuccess(matched);
    navigate(ROLE_ROUTE_MAP[matched.role]);
  };

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-4xl items-center px-4 py-10">
      <div className="card-hover grid w-full gap-6 rounded-3xl border border-amber-900/10 bg-[#FFFDF9] p-6 shadow-sm dark:border-white/10 dark:bg-[#242C30] md:grid-cols-2 md:p-8">
        {/* Credentials Form */}
        <div>
          <div className="mb-6 flex items-center gap-3">
            <img
              src={BRAND.logoPath}
              alt={BRAND.name}
              className="h-11 w-11 rounded-full border border-[#F2B705] bg-white object-cover"
            />
            <div>
              <h1 className="text-lg font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
                Staff Portal Login
              </h1>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                {BRAND.name}
              </p>
            </div>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                Staff Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                4-Digit Shift PIN (optional in demo)
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
                <input
                  type="password"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="e.g. 3333"
                  className="w-full rounded-xl border border-amber-900/15 bg-white py-2.5 pl-9 pr-3 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE] dark:placeholder:text-stone-500"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-red-100 px-3 py-2 text-xs font-semibold text-[#A61C28] dark:bg-red-950/70 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A61C28] py-3 text-sm font-bold text-white transition hover:bg-[#F2B705] hover:text-[#1E2528]"
            >
              <Lock className="h-4 w-4 text-[#F2B705] group-hover:text-[#1E2528]" />
              Sign In
            </button>
          </form>
        </div>

        {/* Multi-Account Quick Switch */}
        <div className="flex flex-col justify-between rounded-2xl border border-amber-900/10 bg-[#FAF6EE] p-5 dark:border-white/10 dark:bg-[#1B2124]">
          <div>
            <h2 className="text-sm font-extrabold text-[#1E2528] dark:text-[#F8F5EE]">
              Multi-Account Role Switcher
            </h2>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              Tap a role below to test each staff workspace immediately:
            </p>

            <div className="mt-4 space-y-2">
              {MOCK_STAFF.map((staff) => (
                <button
                  key={staff.id}
                  type="button"
                  onClick={() => handleQuickRoleLogin(staff)}
                  className="flex w-full items-center justify-between rounded-xl border border-amber-900/10 bg-[#FFFDF9] px-3.5 py-2.5 text-left transition hover:-translate-y-0.5 hover:border-[#F2B705] dark:border-white/10 dark:bg-[#242C30]"
                >
                  <div>
                    <p className="text-xs font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                      {staff.fullName}
                    </p>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      {staff.email}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#A61C28] px-2.5 py-1 text-[10px] font-bold uppercase text-white dark:bg-[#F2B705] dark:text-[#1E2528]">
                    {staff.role}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-4 text-[11px] text-stone-500 dark:text-stone-400">
            Powered by {BRAND.poweredBy}
          </p>
        </div>
      </div>
    </div>
  );
};
