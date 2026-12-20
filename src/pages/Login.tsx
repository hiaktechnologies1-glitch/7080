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
      <div className="grid w-full gap-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:grid-cols-2 md:p-8">
        {/* Credentials Form */}
        <div>
          <div className="mb-6 flex items-center gap-3">
            <img
              src={BRAND.logoPath}
              alt={BRAND.name}
              className="h-11 w-11 rounded-full border border-gray-200 object-cover"
            />
            <div>
              <h1 className="text-lg font-extrabold text-[#1E2528]">Staff Portal Login</h1>
              <p className="text-xs text-gray-500">{BRAND.name}</p>
            </div>
          </div>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1E2528]">
                Staff Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#F2B705]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1E2528]">
                4-Digit Shift PIN (optional in demo)
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <input
                  type="password"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="e.g. 3333"
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#F2B705]"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-[#A61C28]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E2528] py-3 text-sm font-bold text-white hover:bg-[#A61C28]"
            >
              <Lock className="h-4 w-4 text-[#F2B705]" />
              Sign In
            </button>
          </form>
        </div>

        {/* Multi-Account Quick Switch */}
        <div className="flex flex-col justify-between rounded-2xl bg-[#F9FAFB] p-5">
          <div>
            <h2 className="text-sm font-extrabold text-[#1E2528]">
              Multi-Account Role Switcher
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Tap a role below to test each staff workspace immediately:
            </p>

            <div className="mt-4 space-y-2">
              {MOCK_STAFF.map((staff) => (
                <button
                  key={staff.id}
                  type="button"
                  onClick={() => handleQuickRoleLogin(staff)}
                  className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-left transition hover:border-[#F2B705]"
                >
                  <div>
                    <p className="text-xs font-bold text-[#1E2528]">{staff.fullName}</p>
                    <p className="text-[11px] text-gray-500">{staff.email}</p>
                  </div>
                  <span className="rounded-full bg-[#1E2528] px-2.5 py-1 text-[10px] font-bold uppercase text-[#F2B705]">
                    {staff.role}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <p className="mt-4 text-[11px] text-gray-400">
            Powered by {BRAND.poweredBy}
          </p>
        </div>
      </div>
    </div>
  );
};
