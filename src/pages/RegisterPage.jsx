import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../contexts/useAuth.js';

const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY?.trim() || '';

function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const captchaContainer = useRef(null);
  const captchaWidget = useRef(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [captchaError, setCaptchaError] = useState('');
  const [authError, setAuthError] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    if (!recaptchaSiteKey) return undefined;

    let active = true;
    let script = document.querySelector('script[data-recaptcha-script="true"]');

    const renderCaptcha = () => {
      const recaptcha = window.grecaptcha;
      if (!recaptcha || !captchaContainer.current || captchaWidget.current !== null) return;

      recaptcha.ready(() => {
        if (!active || !captchaContainer.current || captchaWidget.current !== null) return;
        captchaWidget.current = recaptcha.render(captchaContainer.current, {
          sitekey: recaptchaSiteKey,
          callback: (token) => {
            setCaptchaToken(token);
            setCaptchaError('');
          },
          'expired-callback': () => setCaptchaToken(''),
          'error-callback': () => {
            setCaptchaToken('');
            setCaptchaError('Verification failed to load. Please try again.');
          },
        });
      });
    };

    const handleScriptError = () => {
      setCaptchaError('Unable to load reCAPTCHA. Check your connection and try again.');
    };

    if (window.grecaptcha) {
      renderCaptcha();
    } else {
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.dataset.recaptchaScript = 'true';
      }
      script.addEventListener('load', renderCaptcha);
      script.addEventListener('error', handleScriptError);
      if (!script.isConnected) document.head.appendChild(script);
    }

    return () => {
      active = false;
      script?.removeEventListener('load', renderCaptcha);
      script?.removeEventListener('error', handleScriptError);
      if (captchaWidget.current !== null && window.grecaptcha) {
        window.grecaptcha.reset(captchaWidget.current);
      }
      captchaWidget.current = null;
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated) navigate('/todos', { replace: true });
  }, [isAuthenticated, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();
    setIsRegistering(true);
    setAuthError('');

    const result = await register(name, email, password, captchaToken);
    if (result.success) {
      navigate('/todos', { replace: true });
    } else {
      setAuthError(result.error || 'Registration failed.');
      setCaptchaToken('');
      if (captchaWidget.current !== null && window.grecaptcha) {
        window.grecaptcha.reset(captchaWidget.current);
      }
    }

    setIsRegistering(false);
  }

  return (
    <main className="page-container flex justify-center">
      <form onSubmit={handleSubmit} className="surface-card w-full max-w-md space-y-6 p-6 sm:p-9">
        <header className="text-center">
          <h1 className="page-title text-3xl">Create Account</h1>
        </header>

        {(authError || captchaError || !recaptchaSiteKey) && (
          <div className="status-message text-sm" role="alert">
            {authError || captchaError || 'Registration verification is not configured.'}
          </div>
        )}

        <div className="space-y-2">
          <label htmlFor="name" className="field-label">Name</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={3}
            maxLength={30}
            autoComplete="name"
            required
            className="field-control"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="register-email" className="field-label">Email</label>
          <input
            id="register-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
            className="field-control"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="register-password" className="field-label">Password</label>
          <input
            id="register-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            maxLength={30}
            pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,30}"
            title="Use 8-30 characters with a lowercase letter, uppercase letter, number, and symbol."
            autoComplete="new-password"
            required
            className="field-control"
          />
          <p className="text-xs text-[#82757c]">Use 8-30 characters, including lowercase, uppercase, a number, and a symbol.</p>
        </div>

        <div className="min-h-[78px]" ref={captchaContainer} />

        <button
          type="submit"
          disabled={isRegistering || !captchaToken || !recaptchaSiteKey}
          className="primary-button w-full"
        >
          {isRegistering ? 'Creating account...' : 'Create account'}
        </button>

        <p className="text-center text-sm text-[#62555c]">
          Already registered? <Link className="font-bold text-[#9b3d64] underline" to="/login">Log in</Link>
        </p>
      </form>
    </main>
  );
}

export default RegisterPage;