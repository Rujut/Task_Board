import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/GlobalContext';
import { fetchWithAuth } from '../utils/fetchWithAuth';
import NotificationCenter from '../components/NotificationCenter';

export default function Dashboard() {
  const { state, dispatch } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const navigate = useNavigate();

  const isAdmin = state.user?.role === 'GLOBAL_ADMIN';

  useEffect(() => {
    fetchProjects();
  }, []);

  // Close notification panel when clicking outside it
  useEffect(() => {
    if (!showNotifications) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('#notification-panel') && !target.closest('#notification-btn')) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showNotifications]);

  const fetchProjects = async () => {
    try {
      const response = await fetchWithAuth('/api/projects');
      if (!response.ok) throw new Error('Failed to fetch projects');
      const data = await response.json();
      setProjects(Array.isArray(data) ? data : data.projects || []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const response = await fetchWithAuth('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newProjectName, description: newProjectDesc }),
      });

      if (response.ok) {
        setNewProjectName('');
        setNewProjectDesc('');
        fetchProjects();
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to create project');
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (err) {
      console.error('Logout request failed:', err);
    } finally {
      // Always clear local session regardless of server response
      localStorage.removeItem('user');
      dispatch({ type: 'LOGOUT' });
      navigate('/login');
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', minHeight: '100vh', background: '#f4f5f7' }}>
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        paddingBottom: '20px', borderBottom: '1px solid #dfe1e6',
        background: 'white', margin: '-20px -20px 0', padding: '16px 20px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
      }}>
        <h1 style={{ margin: 0, fontSize: '20px', color: '#172b4d' }}>Task Board</h1>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>

          {/* Notification bell */}
          <div style={{ position: 'relative' }}>
            <button
              id="notification-btn"
              onClick={() => setShowNotifications((v) => !v)}
              style={{
                background: 'none', border: '1px solid #dfe1e6', borderRadius: '4px',
                padding: '6px 12px', cursor: 'pointer', fontSize: '14px', color: '#172b4d',
              }}
            >
              🔔 Notifications
            </button>
            {showNotifications && (
              <div id="notification-panel" style={{ position: 'absolute', right: 0, top: '40px', zIndex: 100 }}>
                <NotificationCenter />
              </div>
            )}
          </div>

          <Link
            to="/profile"
            style={{
              textDecoration: 'none', color: '#0052cc', fontWeight: 600,
              fontSize: '14px', padding: '6px 12px', border: '1px solid #0052cc',
              borderRadius: '4px',
            }}
          >
            My Profile
          </Link>

          <button
            onClick={handleLogout}
            style={{
              background: '#de350b', color: 'white', border: 'none',
              padding: '7px 14px', borderRadius: '4px', cursor: 'pointer',
              fontSize: '14px', fontWeight: 600,
            }}
          >
            Logout
          </button>
        </div>
      </header>

      <div style={{ marginTop: '30px' }}>
        {error && (
          <div style={{
            padding: '10px 14px', marginBottom: '20px', background: '#ffebe6',
            border: '1px solid #ffbdad', borderRadius: '4px', color: '#bf2600', fontSize: '14px',
          }}>
            {error}
          </div>
        )}

        {/* Create project — Global Admin only */}
        {isAdmin && (
          <section style={{
            marginBottom: '30px', padding: '20px', background: 'white',
            borderRadius: '8px', border: '1px solid #dfe1e6',
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#172b4d' }}>Create New Project</h3>
            <form onSubmit={handleCreateProject} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Project Name"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                required
                style={{ padding: '8px 12px', border: '2px solid #dfe1e6', borderRadius: '4px', flex: '1 1 180px', fontSize: '14px' }}
              />
              <input
                type="text"
                placeholder="Description (optional)"
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
                style={{ padding: '8px 12px', border: '2px solid #dfe1e6', borderRadius: '4px', flex: '2 1 240px', fontSize: '14px' }}
              />
              <button
                type="submit"
                style={{
                  padding: '8px 18px', background: '#0052cc', color: 'white',
                  border: 'none', borderRadius: '4px', cursor: 'pointer',
                  fontSize: '14px', fontWeight: 600,
                }}
              >
                + Create
              </button>
            </form>
          </section>
        )}

        {/* Projects grid */}
        <main>
          <h2 style={{ fontSize: '18px', color: '#172b4d', marginBottom: '16px' }}>Your Projects</h2>
          {projects.length === 0 ? (
            <p style={{ color: '#6b778c', fontSize: '14px' }}>
              {isAdmin ? 'No projects yet. Create one above.' : 'No projects available. Ask an admin to add you to a project.'}
            </p>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: '16px',
            }}>
              {projects.map((project) => (
                <div
                  key={project.id}
                  style={{
                    padding: '18px', background: 'white', border: '1px solid #dfe1e6',
                    borderRadius: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                  }}
                >
                  <h4 style={{ margin: '0 0 8px 0', fontSize: '15px', color: '#172b4d' }}>{project.name}</h4>
                  <p style={{ fontSize: '13px', color: '#6b778c', margin: '0 0 14px 0', minHeight: '36px', overflow: 'hidden' }}>
                    {project.description || 'No description'}
                  </p>
                  <Link
                    to={`/project/${project.id}`}
                    style={{
                      fontSize: '13px', color: '#0052cc', textDecoration: 'none', fontWeight: 600,
                    }}
                  >
                    Open Project →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}