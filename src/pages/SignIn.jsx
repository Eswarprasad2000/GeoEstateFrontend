import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useLoginMutation } from '../store/authApiSlice';
import './SignIn.css';

const SignIn = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [loginApi, { isLoading }] = useLoginMutation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const data = await loginApi({ email, password }).unwrap();
      const { accessToken, refreshToken, ...userData } = data;
      login({ user: userData, accessToken, refreshToken });
      navigate('/dashboard');
    } catch (err) {
      setError(err.data?.message || 'Invalid credentials. Please try again.');
    }
  };

  return (
    <div className="signin-container">
      {/* Left Panel - Hero Visual */}
      <div className="signin-hero">
        <div className="hero-overlay">
          <div className="hero-content">
            <div className="hero-logo">
              <div className="logo-icon">
                <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20 2L4 12V38H16V26H24V38H36V12L20 2Z" fill="white" opacity="0.9"/>
                  <path d="M20 2L4 12L20 8L36 12L20 2Z" fill="white"/>
                </svg>
              </div>
              <span className="logo-text">GeoEstate</span>
            </div>
            <h1 className="hero-title">Find Your Perfect<br />Plot of Land</h1>
            <p className="hero-subtitle">
              Discover premium plots in prime locations. Your dream property is just a click away.
            </p>
            <div className="hero-stats">
              <div className="stat-item">
                <span className="stat-number">2,500+</span>
                <span className="stat-label">Premium Plots</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">150+</span>
                <span className="stat-label">Locations</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">10K+</span>
                <span className="stat-label">Happy Owners</span>
              </div>
            </div>
          </div>
          <div className="hero-shapes">
            <div className="shape shape-1"></div>
            <div className="shape shape-2"></div>
            <div className="shape shape-3"></div>
          </div>
        </div>
      </div>

      {/* Right Panel - Sign In Form */}
      <div className="signin-form-panel">
        <div className="form-wrapper">
          {/* Mobile Logo */}
          <div className="mobile-logo">
            <div className="logo-icon">
              <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 2L4 12V38H16V26H24V38H36V12L20 2Z" fill="#0F6B42" opacity="0.9"/>
                <path d="M20 2L4 12L20 8L36 12L20 2Z" fill="#0F6B42"/>
              </svg>
            </div>
            <span className="logo-text">GeoEstate</span>
          </div>

          <div className="form-header">
            <h2>Welcome Back</h2>
            <p>Sign in to continue to your account</p>
          </div>

          {/* Sign In Form */}
          <form onSubmit={handleSubmit} className="signin-form">
            {error && <div className="signin-error">{error}</div>}

            <div className="input-group">
              <label htmlFor="email">Email Address</label>
              <div className="input-wrapper">
                <FiMail className="input-icon" />
                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="input-group">
              <label htmlFor="password">Password</label>
              <div className="input-wrapper">
                <FiLock className="input-icon" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            <div className="form-options">
              <label className="checkbox-wrapper">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span className="checkmark"></span>
                <span>Remember me</span>
              </label>
              <a href="#" className="forgot-link">Forgot Password?</a>
            </div>

            <button type="submit" className="signin-btn" disabled={isLoading}>
              {isLoading ? <span className="signin-spinner"></span> : 'Sign In'}
            </button>
          </form>

          <p className="signup-prompt">
            Don't have an account? <a href="#">Create Account</a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default SignIn;
