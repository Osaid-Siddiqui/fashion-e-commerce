import { Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';

export function AdminAuthGate({ onSuccess }: { onSuccess: () => void }) {
  const { setAdminToken } = useAuth();
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [statusError, setStatusError] = useState<string | null>(null);

  const checkStatus = () => {
    setNeedsSetup(null);
    setStatusError(null);
    fetch('/api/admin/auth/status', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => setNeedsSetup(Boolean(json.needsSetup)))
      .catch(() => {
        setStatusError('Unable to reach the admin authentication API. Please check your deployment routes and retry.');
      });
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (needsSetup && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const endpoint = needsSetup
        ? '/api/admin/auth/setup'
        : '/api/admin/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setNeedsSetup(false);
          setConfirmPassword('');
        }
        setError(json.error || 'Authentication failed.');
        return;
      }
      setAdminToken(json.token);
      onSuccess();
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  if (needsSetup === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4">
        <div className="w-full max-w-md border border-[#E8E5E0] bg-white p-8 text-center">
          {statusError ? (
            <>
              <p className="text-sm font-medium text-red-600">{statusError}</p>
              <button
                type="button"
                onClick={checkStatus}
                className="mt-4 bg-[#171717] px-5 py-2.5 text-xs font-semibold text-white"
              >
                Retry Connection
              </button>
            </>
          ) : (
            <p className="text-sm text-[#777777]">Checking administrator access...</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] px-4">
      <div className="w-full max-w-md border border-[#E8E5E0] bg-white p-8">
        <div className="flex items-center gap-2.5 text-[#171717]">
          {needsSetup ? (
            <ShieldCheck className="h-5 w-5 text-[#B69A75]" />
          ) : (
            <Lock className="h-5 w-5 text-[#171717]" />
          )}
          <span className="text-xs font-semibold uppercase tracking-wider text-[#777777]">
            Maison Qamar Console
          </span>
        </div>

        <h1 className="mt-3 font-editorial text-3xl font-medium text-[#171717]">
          {needsSetup ? 'Claim Administrator Access' : 'Administrator Sign In'}
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#666666]">
          {needsSetup
            ? 'Set the initial administrator passcode for this boutique (minimum 4 characters). You can also override it via the ADMIN_PASSCODE environment secret.'
            : 'Enter your administrator passcode to access products, orders, shipping zones, and analytics.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#444444] mb-1">
              {needsSetup ? 'Create Passcode (min 4 chars)' : 'Administrator Passcode'}
            </label>
            <input
              type="password"
              required
              minLength={needsSetup ? 4 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
            />
          </div>

          {needsSetup && (
            <div>
              <label className="block text-xs font-medium text-[#444444] mb-1">
                Confirm Passcode
              </label>
              <input
                type="password"
                required
                minLength={4}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full border border-[#E8E5E0] px-3.5 py-2.5 text-sm focus:border-[#171717] focus:outline-none"
              />
            </div>
          )}

          {error && <p className="text-xs text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#171717] py-3 text-xs font-semibold text-white hover:bg-[#2a2a2a] disabled:opacity-50"
          >
            {submitting
              ? 'Verifying...'
              : needsSetup
                ? 'Set Admin Passcode & Enter'
                : 'Sign In to Admin'}
          </button>
        </form>

        <div className="mt-6 border-t border-[#E8E5E0] pt-4 text-center">
          <Link to="/" className="text-xs text-[#777777] hover:text-[#171717]">
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
