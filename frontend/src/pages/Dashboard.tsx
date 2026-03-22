import {useState,useEffect} from 'react';
import {useNavigate,Link} from 'react-router-dom';
import {useAuth} from '../context/GlobalContext';
import {fetchWithAuth} from '../utils/fetchWithAuth';
import NotificationCenter from '../components/NotificationCenter';

export default function Dashboard() {
  const { state, dispatch } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [activeTab, setActiveTab] = useState<'active' | 'archived'>('active');
  const navigate = useNavigate();

  const isAdmin = state.user?.role === 'GLOBAL_ADMIN';
  const [hasAdminAccess, setHasAdminAccess] = useState(false);

  const activeProjects   = projects.filter(p => !p.archived);
  const archivedProjects = projects.filter(p => p.archived);

  useEffect(() => {
    fetchProjects();
  }, []);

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
      const list = Array.isArray(data) ? data : data.projects || [];
      setProjects(list);
      if (list.some((p: any) => p.archived) || state.user?.role === 'GLOBAL_ADMIN') {
        setHasAdminAccess(true);
      }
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

  const handleUnarchive = async (projectId: string) => {
    if (!window.confirm('Reactivate this project? It will become editable again.')) return;
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/unarchive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to reactivate');
      setActiveTab('active');
      fetchProjects();
    } catch (err: any) { setError(err.message); }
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
      localStorage.removeItem('user');
      dispatch({ type: 'LOGOUT' });
      navigate('/login');
    }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', minHeight: '100vh', background: '#F1E9E9' }}>
      <header style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        paddingBottom: '20px', borderBottom: '1px solid #dfdfe6',
        background: '#FDF8FB', margin: '-20px -20px 0', padding: '16px 20px',
        boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
      }}>
        <h1 style={{ margin: 0, fontSize: '20px', color: 'black' }}>Task Board</h1>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>

          {/* Notification bell */}
          <div style={{ position: 'relative' }}>
            <button
              id="notification-btn"
              onClick={() => setShowNotifications((v) => !v)}
              style={{
                background: 'none', border: '1px solid black', borderRadius: '4px',
                padding: '6px 12px', cursor: 'pointer', fontSize: '14px', color: 'black',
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
              textDecoration: 'none', color: '#982598', fontWeight: 600,
              fontSize: '14px', padding: '6px 12px', border: '1px solid #0052cc',
              borderRadius: '4px',
            }}
          >
            My Profile
          </Link>

          <button
            onClick={handleLogout}
            style={{
              background: '#c0392b', color: 'white', border: 'none',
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

        {/* Create project(global admin only) */}
        {isAdmin && (
          <section style={{
            marginBottom: '30px', padding: '20px', background: '#FDF8FB',
            borderRadius: '8px', border: '1px solid #E491C9',
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          }}>
            <h3 style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#15173D' }}>Create New Project</h3>
            <form onSubmit={handleCreateProject} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Project Name"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                required
                style={{ padding: '8px 12px', border: '2px solid #E491C9', borderRadius: '4px', flex: '1 1 180px', fontSize: '14px' }}
              />
              <input
                type="text"
                placeholder="Description (optional)"
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
                style={{ padding: '8px 12px', border: '2px solid #E491C9', borderRadius: '4px', flex: '2 1 240px', fontSize: '14px' }}
              />
              <button
                type="submit"
                style={{
                  padding: '8px 18px', background: '#982598', color: 'white',
                  border: 'none', borderRadius: '4px', cursor: 'pointer',
                  fontSize: '14px', fontWeight: 600,
                }}
              >
                + Create
              </button>
            </form>
          </section>
        )}

        {/* Projects tabs */}
        <main>
          {/* Tab bar(only for admins) */}
          {hasAdminAccess && (
            <div style={{ display: 'flex', gap: '4px', borderBottom: '2px solid #E491C9', marginBottom: '20px' }}>
              {([
                { key: 'active',   label: `Active (${activeProjects.length})`   },
                { key: 'archived', label: `Archived (${archivedProjects.length})` },
              ] as const).map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  style={{
                    padding: '8px 18px', fontSize: '13px', fontWeight: 600,
                    background: 'none', border: 'none', cursor: 'pointer',
                    borderBottom: activeTab === key ? '2px solid #982598' : '2px solid transparent',
                    color: activeTab === key ? '#982598' : '#6b5b7b',
                    marginBottom: '-2px',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* Active projects */}
          {activeTab === 'active' && (
            <>
              <h2 style={{ fontSize: '18px', color: '#15173D', marginBottom: '16px' }}>Your Projects</h2>
              {activeProjects.length === 0 ? (
                <p style={{ color: '#6b5b7b', fontSize: '14px' }}>
                  {isAdmin ? 'No active projects. Create one above.' : 'No projects available. Ask an admin to add you to a project.'}
                </p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
                  {activeProjects.map((project) => (
                    <div key={project.id} style={{
                      padding: '18px', background: '#FDF8FB', border: '1px solid #E491C9',
                      borderRadius: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                    }}>
                      <h4 style={{ margin: '0 0 8px 0', fontSize: '15px', color: '#15173D' }}>{project.name}</h4>
                      <p style={{ fontSize: '13px', color: '#6b5b7b', margin: '0 0 14px 0', minHeight: '36px', overflow: 'hidden' }}>
                        {project.description || 'No description'}
                      </p>
                      <Link to={`/project/${project.id}`} style={{ fontSize: '13px', color: '#982598', textDecoration: 'none', fontWeight: 600 }}>
                        Open Project →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Archived projects */}
          {activeTab === 'archived' && (
            <>
              <h2 style={{ fontSize: '18px', color: '#15173D', marginBottom: '16px' }}>Archived Projects</h2>
              {archivedProjects.length === 0 ? (
                <p style={{ color: '#6b5b7b', fontSize: '14px' }}>No archived projects.</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
                  {archivedProjects.map((project) => (
                    <div key={project.id} style={{
                      padding: '18px', background: '#f4f5f7',
                      border: '1px solid #dfe1e6', borderRadius: '8px',
                      boxShadow: '0 1px 4px rgba(0,0,0,0.04)', opacity: 0.85,
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                        <h4 style={{ margin: 0, fontSize: '15px', color: '#5e6c84' }}>{project.name}</h4>
                        <span style={{ fontSize: '10px', background: '#dfe1e6', color: '#5e6c84', padding: '2px 6px', borderRadius: '10px', fontWeight: 600, whiteSpace: 'nowrap' }}>
                          Archived
                        </span>
                      </div>
                      <p style={{ fontSize: '13px', color: '#97a0af', margin: '0 0 14px 0', minHeight: '36px', overflow: 'hidden' }}>
                        {project.description || 'No description'}
                      </p>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <Link to={`/project/${project.id}`} style={{ fontSize: '13px', color: '#6b778c', textDecoration: 'none', fontWeight: 600 }}>
                          View →
                        </Link>
                        {/* Global Admins and Project Admins can reactivate */}
                        <button
                          type="button"
                          onClick={() => handleUnarchive(project.id)}
                          style={{
                            fontSize: '12px', padding: '3px 10px',
                            background: '#982598', color: 'white',
                            border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 600,
                          }}
                        >
                          Reactivate
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}