import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/GlobalContext';

export default function Login() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);
  const { dispatch } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        // FIX: guard against undefined — log to catch shape mismatches early
        if (!data.user) {
          console.error('Login response missing user object:', data);
          setError('Login failed: unexpected server response.');
          return;
        }

        // SET_USER in the reducer already persists to localStorage — no need to do it here too
        dispatch({ type: 'SET_USER', payload: data.user });
        navigate('/dashboard');
      } else {
        setError(data.message || 'Login failed. Please check your credentials.');
      }
    } catch {
      setError('Server error. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: '#f4f5f7', fontFamily: 'sans-serif',
    }}>
      <div style={{
        width: '100%', maxWidth: '400px', padding: '40px',
        background: 'white', borderRadius: '8px',
        boxShadow: '0 2px 12px rgba(0,0,0,0.1)',
      }}>
        <h2 style={{ margin: '0 0 6px 0', fontSize: '24px', color: '#172b4d' }}>Task Board</h2>
        <p style={{ margin: '0 0 28px 0', fontSize: '14px', color: '#6b778c' }}>Log in to your account</p>

        {error && (
          <div style={{
            padding: '10px 14px', marginBottom: '20px', background: '#ffebe6',
            border: '1px solid #ffbdad', borderRadius: '4px', color: '#bf2600', fontSize: '14px',
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 600, color: '#172b4d' }}>
              Email
            </label>
            <input type="email" placeholder="you@example.com" value={email}
              onChange={(e) => setEmail(e.target.value)} required
              style={{ width: '100%', padding: '10px 12px', border: '2px solid #dfe1e6', borderRadius: '4px', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }}
              onFocus={(e) => (e.target.style.borderColor = '#0052cc')}
              onBlur={(e) => (e.target.style.borderColor = '#dfe1e6')}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '14px', fontWeight: 600, color: '#172b4d' }}>
              Password
            </label>
            <input type="password" placeholder="Your password" value={password}
              onChange={(e) => setPassword(e.target.value)} required
              style={{ width: '100%', padding: '10px 12px', border: '2px solid #dfe1e6', borderRadius: '4px', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }}
              onFocus={(e) => (e.target.style.borderColor = '#0052cc')}
              onBlur={(e) => (e.target.style.borderColor = '#dfe1e6')}
            />
          </div>

          <button type="submit" disabled={loading} style={{
            padding: '10px', background: loading ? '#0065ff99' : '#0052cc',
            color: 'white', border: 'none', borderRadius: '4px',
            fontSize: '15px', fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer', marginTop: '4px',
          }}>
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <p style={{ marginTop: '20px', fontSize: '14px', textAlign: 'center', color: '#6b778c' }}>
          Don't have an account?{' '}
          <Link to="/register" style={{ color: '#0052cc', fontWeight: 600, textDecoration: 'none' }}>
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}