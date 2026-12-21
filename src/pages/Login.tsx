import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  KeyRound,
  Lock,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { BRAND, MOCK_STAFF } from '../lib/mockData';
import { StaffUser, UserRole } from '../types/user';

interface LoginProps {
  onLoginSuccess: (user: StaffUser) => void;
}

type AuthMode = 'signin' | 'signup';

const ROLE_ROUTE_MAP: Record<UserRole, string> = {
  owner: '/admin',
  manager: '/admin',
  cashier: '/pos',
  kitchen: '/kitchen',
  rider: '/rider',
};

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const navigate = useNavigate();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Sign In state
  const [email, setEmail] = useState(MOCK_STAFF[2].email);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  // Create Account state
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPin, setSignupPin] = useState('');
  const [requestedRole, setRequestedRole] = useState<UserRole>('cashier');
  const [signupNotice, setSignupNotice] = useState('');

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    setError('');
    setSignupNotice('');
    setIsTransitioning(true);
    window.setTimeout(() => {
      setMode(nextMode);
      setIsTransitioning(false);
    }, 140);
  };

  const handleQuickRoleLogin = (staff: StaffUser) => {
    onLoginSuccess(staff);
    navigate(ROLE_ROUTE_MAP[staff.role]);
  };

  const handleSignIn = (e: React.FormEvent) => {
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

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSignupNotice('');

    if (!fullName.trim() || !signupEmail.trim()) {
      setError('Please provide your full name and email.');
      return;
    }

    const newStaffUser: StaffUser = {
      id: `staff-${Date.now()}`,
      fullName: fullName.trim(),
      email: signupEmail.trim().toLowerCase(),
      role: requestedRole,
      quickPin: signupPin.trim() || '1111',
    };

    setSignupNotice(
      `Account created for ${newStaffUser.fullName} (${requestedRole.toUpperCase()}). Signing you in...`
    );

    window.setTimeout(() => {
      onLoginSuccess(newStaffUser);
      navigate(ROLE_ROUTE_MAP[requestedRole]);
    }, 450);
  };

  const formPanel =
    mode === 'signin' ? (
      <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B705]/50 bg-[#F2B705]/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#A61C28] dark:text-[#F2B705]">
              <Sparkles className="h-3.5 w-3.5" />
              7080 Role Gateway
            </span>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className="text-xs font-bold text-[#A61C28] hover:underline dark:text-[#F2B705]"
            >
              Need an account?
            </button>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-[#1E2528] dark:text-[#F8F5EE]">
            Sign In
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
            Sign in with your assigned {BRAND.name} staff account to go straight to
            your workspace.
          </p>

          <form onSubmit={handleSignIn} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                Username or Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. cashier@7080foods.ng"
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
              <p className="rounded-xl bg-red-100 px-3.5 py-2.5 text-xs font-semibold text-[#A61C28] dark:bg-red-950/70 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A61C28] py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#F2B705] hover:text-[#1E2528]"
            >
              <Lock className="h-4 w-4" />
              Sign In
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Role Switcher */}
          <div className="mt-6 border-t border-amber-900/10 pt-5 dark:border-white/10">
            <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Quick Role Switch
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MOCK_STAFF.map((staff) => (
                <button
                  key={staff.id}
                  type="button"
                  onClick={() => handleQuickRoleLogin(staff)}
                  className="flex items-center justify-between rounded-xl border border-amber-900/10 bg-[#FAF6EE] px-2.5 py-2 text-left transition hover:border-[#F2B705] hover:bg-[#F2B705]/15 dark:border-white/10 dark:bg-[#1B2124]"
                >
                  <span className="truncate text-[11px] font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                    {staff.role}
                  </span>
                  <span className="ml-1 text-[10px] font-extrabold text-[#A61C28] dark:text-[#F2B705]">
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    ) : (
      <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F2B705]/50 bg-[#F2B705]/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#A61C28] dark:text-[#F2B705]">
              <UserPlus className="h-3.5 w-3.5" />
              Account Registration
            </span>
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="text-xs font-bold text-[#A61C28] hover:underline dark:text-[#F2B705]"
            >
              Already have an account?
            </button>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-[#1E2528] dark:text-[#F8F5EE]">
            Create Account
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
            Register your staff credentials. Your assigned role determines your
            workspace routing.
          </p>

          <form onSubmit={handleCreateAccount} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter full name"
                className="w-full rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                  Staff Email
                </label>
                <input
                  type="email"
                  required
                  value={signupEmail}
                  onChange={(e) => setSignupEmail(e.target.value)}
                  placeholder="name@7080foods.ng"
                  className="w-full rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                  Assigned Role
                </label>
                <select
                  value={requestedRole}
                  onChange={(e) => setRequestedRole(e.target.value as UserRole)}
                  className="w-full rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE]"
                >
                  <option value="cashier">Cashier (POS)</option>
                  <option value="kitchen">Kitchen (KDS)</option>
                  <option value="rider">Rider (Dispatch)</option>
                  <option value="manager">Manager (Admin)</option>
                  <option value="owner">Owner (Admin)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#1E2528] dark:text-[#F8F5EE]">
                4-Digit Shift PIN
              </label>
              <input
                type="password"
                maxLength={4}
                value={signupPin}
                onChange={(e) => setSignupPin(e.target.value)}
                placeholder="At least 4 digits (e.g. 4444)"
                className="w-full rounded-xl border border-amber-900/15 bg-white px-3.5 py-2.5 text-sm text-[#1E2528] outline-none transition focus:border-[#F2B705] dark:border-white/15 dark:bg-[#14191C] dark:text-[#F8F5EE]"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-100 px-3.5 py-2.5 text-xs font-semibold text-[#A61C28] dark:bg-red-950/70 dark:text-red-300">
                {error}
              </p>
            )}
            {signupNotice && (
              <p className="rounded-xl bg-emerald-100 px-3.5 py-2.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                {signupNotice}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#A61C28] py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#F2B705] hover:text-[#1E2528]"
            >
              Create Account
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    );

  const brandPanel = (
    <div className="relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#A61C28] via-[#8B1520] to-[#5E0D15] p-8 text-center text-white sm:p-10 lg:p-12">
      {/* Warm gold glow accents */}
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#F2B705]/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full bg-[#F2B705]/15 blur-2xl" />

      <div className="relative z-10 flex max-w-sm flex-col items-center">
        <div className="rounded-full border-4 border-[#F2B705] bg-[#FFFDF9] p-2 shadow-xl">
          <img
            src={BRAND.logoPath}
            alt={BRAND.name}
            className="h-24 w-24 rounded-full object-contain"
          />
        </div>

        <p className="mt-5 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#F2B705]">
          {BRAND.name}
        </p>
        <h2 className="mt-1.5 text-2xl font-black tracking-tight sm:text-3xl">
          {mode === 'signin' ? 'Welcome to 7080!' : 'Join the 7080 Crew'}
        </h2>
        <p className="mt-2.5 text-xs leading-relaxed text-amber-50/90 sm:text-sm">
          {mode === 'signin'
            ? 'One central sign-in for owners, cashiers, kitchen chefs, and dispatch riders—automatically routed by role.'
            : 'Already assigned a role? Switch back to Sign In to jump straight to your counter, KDS, or rider console.'}
        </p>

        <button
          type="button"
          onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-extrabold text-[#1E2528] shadow-md transition hover:scale-[1.02] hover:bg-[#FFFDF9]"
        >
          {mode === 'signin' ? (
            <>
              <UserPlus className="h-4 w-4" />
              Create Account
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              Sign In
            </>
          )}
        </button>

        <p className="mt-6 text-[11px] text-amber-100/70">
          {BRAND.tagline} • Powered by {BRAND.poweredBy}
        </p>
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex min-h-[82vh] max-w-5xl items-center px-4 py-10 sm:px-6">
      <div
        className={`grid w-full overflow-hidden rounded-[2rem] border border-amber-900/15 bg-[#FFFDF9] shadow-2xl transition-all duration-300 dark:border-white/10 dark:bg-[#242C30] lg:grid-cols-2 ${
          isTransitioning ? 'scale-[0.99] opacity-70' : 'scale-100 opacity-100'
        }`}
      >
        {mode === 'signin' ? (
          <>
            <div className="order-1">{formPanel}</div>
            <div className="order-2">{brandPanel}</div>
          </>
        ) : (
          <>
            <div className="order-2 lg:order-1">{brandPanel}</div>
            <div className="order-1 lg:order-2">{formPanel}</div>
          </>
        )}
      </div>
    </div>
  );
};
