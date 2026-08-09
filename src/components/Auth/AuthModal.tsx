import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { LockKeyhole, Mail, User, X } from 'lucide-react';
import {
  logIn,
  requestPasswordRecovery,
  signUp,
  updatePassword,
  type LocalUser,
} from '../../auth/localAuth';
import './AuthModal.css';

export type AuthMode = 'login' | 'signup' | 'reset' | 'update-password';

interface AuthModalProps {
  mode: AuthMode | null;
  initialEmail?: string;
  onClose: () => void;
  onAuthenticated: (user: LocalUser) => void;
  onModeChange: (mode: AuthMode, email?: string) => void;
}

export function AuthModal({
  mode,
  initialEmail = '',
  onClose,
  onAuthenticated,
  onModeChange,
}: AuthModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!mode) return null;

  const isSignup = mode === 'signup';
  const isReset = mode === 'reset';
  const isUpdatePassword = mode === 'update-password';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (isSignup && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!isUpdatePassword && !email.trim()) {
      setError('Please enter your email.');
      return;
    }
    if (!isReset && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (isReset) {
      setSubmitting(true);
      try {
        await requestPasswordRecovery(email);
        setNotice('If an account exists for this email, a verified recovery link has been sent.');
      } catch (authError) {
        setError(authError instanceof Error ? authError.message : 'Unable to request a recovery link.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      if (isUpdatePassword) {
        onAuthenticated(await updatePassword(password));
      } else if (isSignup) {
        const result = await signUp(name, email, password);
        if (result.user) onAuthenticated(result.user);
        else if (result.requiresEmailConfirmation) {
          setNotice('Check your email and open the verification link to finish creating your account.');
        }
      } else {
        onAuthenticated(await logIn(email, password));
      }
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : 'Unable to continue.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="auth-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          role="dialog"
          aria-modal="true"
          aria-label={isSignup ? 'Create account' : isReset ? 'Reset password' : isUpdatePassword ? 'Choose new password' : 'Log in'}
        >
          <button className="auth-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>

          <div className="auth-icon"><LockKeyhole size={22} /></div>
          <h2>{isSignup ? 'Create your account' : isReset ? 'Reset your password' : isUpdatePassword ? 'Choose a new password' : 'Welcome back'}</h2>
          <p className="auth-subtitle">
            {isSignup
              ? 'Set up your personal homework planner.'
              : isReset
                ? 'Request a verified recovery link for your account.'
                : isUpdatePassword
                  ? 'Your recovery link is verified. Set a new password to continue.'
                  : 'Log in to continue to your planner.'}
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isSignup && (
              <label className="auth-field">
                <span>Name</span>
                <div className="auth-input-wrap">
                  <User size={16} />
                  <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                    autoFocus
                  />
                </div>
              </label>
            )}

            {!isUpdatePassword && (
              <label className="auth-field">
                <span>Email</span>
                <div className="auth-input-wrap">
                  <Mail size={16} />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    autoFocus={!isSignup}
                  />
                </div>
              </label>
            )}

            {!isReset && (
              <label className="auth-field">
                <span>Password</span>
                <div className="auth-input-wrap">
                  <LockKeyhole size={16} />
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete={isSignup || isUpdatePassword ? 'new-password' : 'current-password'}
                    autoFocus={isUpdatePassword}
                  />
                </div>
              </label>
            )}

            {error && <p className="auth-error">{error}</p>}
            {notice && <p className="auth-notice">{notice}</p>}

            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Please wait...' : isSignup ? 'Create account' : isReset ? 'Request recovery link' : isUpdatePassword ? 'Save new password' : 'Log in'}
            </button>
          </form>

          {!isSignup && !isReset && !isUpdatePassword && (
            <button className="auth-forgot" onClick={() => onModeChange('reset', email)}>
              Forgot password?
            </button>
          )}

          {isReset || isUpdatePassword ? (
            <p className="auth-switch">
              {isReset ? 'Remembered it?' : 'Return to sign in?'}
              <button onClick={() => onModeChange('login', email)}>Log in</button>
            </p>
          ) : (
            <p className="auth-switch">
              {isSignup ? 'Already have an account?' : 'New here?'}
              <button onClick={() => onModeChange(isSignup ? 'login' : 'signup')}>
                {isSignup ? 'Log in' : 'Create an account'}
              </button>
            </p>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
