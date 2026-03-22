import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/GlobalContext';

export default function ProtectedRoute() {
  const { state } = useAuth();

  // Wait for verifyUser to complete before deciding to redirect.
  // Without this, user is null on first render even when logged in → redirect loop.
  if (state.loading) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100vh', background: '#f4f5f7',
      }}>
        <div style={{ textAlign: 'center', color: '#6b778c' }}>
          <div style={{
            width: '32px', height: '32px',
            border: '3px solid #dfe1e6',
            borderTop: '3px solid #0052cc',
            borderRadius: '50%',
            animation: 'spin 0.8s linear infinite',
            margin: '0 auto 12px',
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          <p style={{ fontSize: '13px', margin: 0 }}>Loading…</p>
        </div>
      </div>
    );
  }

  if (!state.user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}