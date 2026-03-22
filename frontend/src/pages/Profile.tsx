import {useState,useEffect} from 'react';
import {Link} from 'react-router-dom';
import {useAuth} from '../context/GlobalContext';
import {fetchWithAuth} from '../utils/fetchWithAuth';

export default function Profile() {
  const { dispatch } = useAuth();
  const [user, setUser] = useState<any>(null);
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [confirmedAvatar, setConfirmedAvatar] = useState('');
  const [isPhotoOpen, setIsPhotoOpen] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetchWithAuth('/api/users/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data);
          setName(data.name || '');
          setAvatarUrl(data.avatarUrl || '');
          setConfirmedAvatar(data.avatarUrl || '');
        }
      } catch (err) {
        console.error('Failed to load profile', err);
      }
    };
    fetchProfile();
  }, []);

  const handleUpdate = async () => {
    setMessage('');
    if (!user) return;

    const oldName = user.name;
    const oldAvatar = confirmedAvatar;

    setConfirmedAvatar(avatarUrl);
    setUser((prev: any) => ({ ...prev, name }));

    try {
      const res = await fetchWithAuth('/api/users/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, avatarUrl }),
      });

      if (res.ok) {
        const updatedUser = await res.json();
        dispatch({ type: 'SET_USER', payload: updatedUser });
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setMessage('Profile updated!');
      } else {
        setConfirmedAvatar(oldAvatar);
        setUser((prev: any) => ({ ...prev, name: oldName }));
        setMessage('Failed to update.');
      }
    } catch {
      setConfirmedAvatar(oldAvatar);
      setUser((prev: any) => ({ ...prev, name: oldName }));
      setMessage('Server error.');
    }
  };

  const initials = name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U';

  if (!user) return <div style={{ padding: '20px' }}>Loading...</div>;

  return (
    <div style={{ padding: '20px', maxWidth: '500px', margin: 'auto', fontFamily: 'sans-serif', minHeight: '100vh', background: '#F1E9E9' }}>
      <header style={{ marginBottom: '20px' }}>
        <Link to="/dashboard" style={{ textDecoration: 'none', color: '#982598', fontSize: '14px', fontWeight: 600 }}>
          ← Back to Dashboard
        </Link>
      </header>

      <section style={{
        marginBottom: '30px', padding: '20px', background: '#FDF8FB',
        borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)', textAlign: 'center',
      }}>
        <div
          onClick={() => setIsPhotoOpen(true)}
          style={{
            width: '120px', height: '120px', borderRadius: '50%',
            background: '#dfe1e5', margin: '0 auto 15px',
            overflow: 'hidden', cursor: 'pointer',
            border: '4px solid #fff', boxShadow: '0 4px 10px rgba(0,0,0,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          {confirmedAvatar ? (
            <img src={confirmedAvatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span style={{ fontSize: '48px', color: '#5f6368', lineHeight: 1 }}>{initials}</span>
          )}
        </div>
        <h3 style={{ margin: '0 0 4px 0' }}>Name: {user.name}</h3>
        <p style={{ color: '#5f6368', margin: 0 }}>Email: {user.email}</p>
      </section>

      <section style={{ background: '#F1E9E9', padding: '20px', borderRadius: '12px' }}>
        {message && (
          <p style={{
            color: message.includes('error') || message.includes('Failed') ? 'red' : 'green',
            textAlign: 'center', marginBottom: '12px',
          }}>
            {message}
          </p>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <input
            placeholder="Display Name"
            style={{ padding: '10px', borderRadius: '6px', border: '1px solid #E491C9' }}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <input
            placeholder="Avatar URL"
            style={{ padding: '10px', borderRadius: '6px', border: '1px solid #E491C9' }}
            value={avatarUrl}
            onChange={(e) => setAvatarUrl(e.target.value)}
          />
          <button
            onClick={handleUpdate}
            style={{
              padding: '10px', background: '#982598', color: 'white',
              border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold',
            }}
          >
            Update Profile
          </button>
        </div>
      </section>

      {isPhotoOpen && (
        <div
          onClick={() => setIsPhotoOpen(false)}
          style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            backgroundColor: 'rgba(0,0,0,0.85)',
            display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000,
          }}
        >
          <div style={{ width: '350px', height: '350px', background: '#FDF8FB', borderRadius: '8px', overflow: 'hidden' }}>
            {confirmedAvatar
              ? <img src={confirmedAvatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Avatar large" />
              : <div style={{ fontSize: '100px', textAlign: 'center', lineHeight: '350px', color: '#5f6368' }}>{initials}</div>
            }
          </div>
        </div>
      )}
    </div>
  );
}