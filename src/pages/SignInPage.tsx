import { useState } from 'react';
import { useWardrobe } from '../context/WardrobeContext';

export function SignInPage() {
  const { navigate, theme, toggleTheme, signInWithGoogle } = useWardrobe();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(
      'Cloud sync uses Google Sign-In for this workspace. Click “Continue with Google” below, or explore in Guest Preview.'
    );
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface p-gutter-lg md:p-page-margin">
      {/* Minimal Top Bar */}
      <header className="flex items-center justify-between max-w-[1280px] w-full mx-auto">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="flex flex-col text-left"
        >
          <span className="font-headline text-headline-md tracking-tight">WARDROBE AI</span>
          <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Your Style. Your Intelligence.
          </span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container font-label text-label-sm"
        >
          <span>Appearance</span>
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
      </header>

      {/* Centered Card */}
      <main className="flex-1 flex items-center justify-center py-gutter-xl">
        <div className="w-full max-w-md p-card-padding-lg rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-1 text-center">
            <h1 className="font-headline text-display-sm">Welcome back</h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Sign in to access your private wardrobe vault across devices.
            </p>
          </div>

          {error && (
            <div className="p-gutter-sm rounded border border-light-error bg-light-error/10 text-light-error font-body text-body-md">
              {error}
            </div>
          )}

          {notice && (
            <div className="p-gutter-sm rounded border border-light-secondary/40 bg-light-secondary-container/25 font-body text-body-md">
              {notice}
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleGoogle()}
            className="inline-flex items-center justify-center gap-gutter-sm w-full px-gutter-md py-gutter-sm rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              login
            </span>
            <span>{busy ? 'Connecting…' : 'Continue with Google'}</span>
          </button>

          <div className="flex items-center gap-gutter-sm">
            <span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
            <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              or email
            </span>
            <span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
          </div>

          <form onSubmit={handleEmailSubmit} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Email Address
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Password
              </span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-gutter-md py-gutter-sm pr-10 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface font-body text-body-md"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </label>

            <button
              type="submit"
              className="w-full px-gutter-md py-gutter-sm rounded border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
            >
              Sign In
            </button>
          </form>

          <div className="flex flex-col items-center gap-gutter-xs pt-gutter-xs border-t border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md">
            <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              New to Wardrobe AI?{' '}
              <button
                type="button"
                onClick={() => navigate('register')}
                className="text-light-secondary dark:text-dark-secondary hover:underline font-label text-label-sm"
              >
                Create Account
              </button>
            </p>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:underline"
            >
              Continue in Guest Preview →
            </button>
          </div>
        </div>
      </main>

      <footer className="text-center font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
        Row-Level Security · Isolated Personal Vault
      </footer>
    </div>
  );
}
