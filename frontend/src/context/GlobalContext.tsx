import { createContext, useReducer, useContext, useEffect, type ReactNode } from 'react';


// ── Types ──────────────────────────────────────────────────────────────────

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  createdAt: string;
}

interface State {
  user: User | null;
  loading: boolean;
}

type AuthAction =
  | { type: 'SET_USER'; payload: User }
  | { type: 'LOGOUT' }
  | { type: 'SET_LOADING'; payload: boolean };

// ── Initial state ──────────────────────────────────────────────────────────
// loading starts TRUE — ProtectedRoute must wait before deciding to redirect.

const initialState: State = {
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  loading: true,
};

// ── Context ────────────────────────────────────────────────────────────────

const AuthContext = createContext<{
  state: State;
  dispatch: React.Dispatch<AuthAction>;
} | undefined>(undefined);

// ── Reducer ────────────────────────────────────────────────────────────────

function authReducer(state: State, action: AuthAction): State {
  switch (action.type) {
    case 'SET_USER':
      localStorage.setItem('user', JSON.stringify(action.payload));
      return { ...state, user: action.payload, loading: false };
    case 'LOGOUT':
      localStorage.removeItem('user');
      return { ...state, user: null, loading: false };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    default:
      return state;
  }
}

// ── Provider ───────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const verifyUser = async () => {
      try {
        // FIX: use plain fetch here — NOT fetchWithAuth.
        // fetchWithAuth retries on 401 and does window.location.href = '/login'
        // on refresh failure, which causes an infinite reload loop in incognito
        // (no cookies → 401 → refresh fails → redirect to /login → reload → repeat).
        // Plain fetch simply returns the 401 and we handle it gracefully below.
        const res = await fetch('/api/auth/me', {
          credentials: 'include', // still need this to send cookies when they exist
        });

        if (res.ok) {
          const user: User = await res.json();
          if (!user?.id) {
            dispatch({ type: 'LOGOUT' });
            return;
          }
          dispatch({ type: 'SET_USER', payload: user });
        } else {
          // Not logged in — quietly set user to null, let ProtectedRoute redirect
          dispatch({ type: 'LOGOUT' });
        }
      } catch (err) {
        console.error('Auth verification failed:', err);
        dispatch({ type: 'LOGOUT' });
      }
    };
    verifyUser();
  }, []);

  return (
    <AuthContext.Provider value={{ state, dispatch }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook ───────────────────────────────────────────────────────────────────

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};