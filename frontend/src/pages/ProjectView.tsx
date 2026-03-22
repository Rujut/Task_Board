import {useState,useEffect} from 'react';
import {useParams,Link,useNavigate} from 'react-router-dom';
import { fetchWithAuth} from '../utils/fetchWithAuth';
import { useAuth} from '../context/GlobalContext';
import KanbanBoard from '../components/KanbanBoard';
import ProjectMembers from '../components/ProjectMembers';
import ProjectEditForm from '../components/ProjectEditForm';
import MyTasks from '../components/MyTasks';

export default function ProjectView() {
  const { id: projectId }=useParams();
  const navigate=useNavigate();
  const {state}=useAuth();

  const [project, setProject] = useState<any>(null);
  const [boards, setBoards] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [newBoardName, setNewBoardName] = useState('');
  const [showBoardForm, setShowBoardForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'boards' | 'mytasks'>('boards');
  const [error, setError] = useState('');

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const isGlobalAdmin = state.user?.role === 'GLOBAL_ADMIN';
  const myMembership = members.find((m) => m.user?.id === state.user?.id);
  const isProjectAdmin = isGlobalAdmin || myMembership?.role === 'PROJECT_ADMIN';
  const isArchived = project?.archived === true;

  useEffect(() => {
    if (!projectId) return;
    fetchProject();
    fetchBoards();
    fetchMembers();
  }, [projectId]);

  const fetchProject = async () => {
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}`);
      if (res.ok) {
        const data = await res.json();
        setProject(data);
        setEditName(data.name);
        setEditDesc(data.description || '');
      }
    } catch (err: any) { setError(err.message); }
  };

  const fetchBoards = async () => {
    try {
      const res = await fetchWithAuth(`/api/boards/${projectId}`);
      if (!res.ok) throw new Error('Failed to fetch boards');
      const data = await res.json();
      setBoards(Array.isArray(data) ? data : []);
    } catch (err: any) { setError(err.message); }
  };

  const fetchMembers = async () => {
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/members`);
      if (res.ok) {
        const data = await res.json();
        setMembers(Array.isArray(data) ? data : []);
      }
    } catch (err: any) { console.error(err); }
  };

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetchWithAuth('/api/boards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId, name: newBoardName }),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to create board');
      setNewBoardName('');
      setShowBoardForm(false);
      fetchBoards();
    } catch (err: any) { setError(err.message); }
  };

  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');
    setEditSaving(true);
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, description: editDesc }),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to update project');
      const updated = await res.json();
      setProject(updated);
      setIsEditing(false);
    } catch (err: any) {
      setEditError(err.message);
    } finally {
      setEditSaving(false);
    }
  };

  const handleUnarchive = async () => {
    if (!window.confirm('Reactivate this project? It will become editable again.')) return;
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/unarchive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to reactivate');
      fetchProject();
    } catch (err: any) { setError(err.message); }
  };

  const handleArchive = async () => {
    if (!window.confirm('Archive this project? It will no longer appear in the dashboard.')) return;
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/archive`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to archive project');
      navigate('/dashboard');
    } catch (err: any) { setError(err.message); }
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif', minHeight: '100vh', background: '#f4f5f7' }}>

      {/* Header — unchanged */}
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <Link to="/dashboard" style={{ color: '#0052cc', fontSize: '13px', textDecoration: 'none' }}>
            ← Back to Dashboard
          </Link>
          <h1 style={{ margin: '4px 0 0', fontSize: '22px', color: '#172b4d' }}>
            {project?.name || 'Loading...'}
          </h1>
          {project?.description && (
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b778c' }}>{project.description}</p>
          )}
        </div>

        {/* Edit + Archive(only when project is active and user is admin) */}
        {project && isProjectAdmin && !isArchived && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button onClick={() => setIsEditing((v) => !v)}
              style={{ padding: '6px 14px', background: 'none', border: '1px solid #dfe1e6', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', color: '#172b4d' }}>
              ✎ Edit Project
            </button>
            <button onClick={handleArchive}
              style={{ padding: '6px 14px', background: 'none', border: '1px solid #ff5630', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', color: '#ff5630' }}>
              Archive
            </button>
          </div>
        )}
        {/* Reactivate(Project Admins and Global Admins when archived) */}
        {project && isProjectAdmin && isArchived && (
          <button onClick={handleUnarchive}
            style={{ padding: '6px 14px', background: '#982598', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
            ⚡ Reactivate Project
          </button>
        )}
      </header>

      {isEditing && isProjectAdmin && !isArchived && (
        <ProjectEditForm
          name={editName} description={editDesc}
          saving={editSaving} error={editError}
          onNameChange={setEditName} onDescChange={setEditDesc}
          onSubmit={handleUpdateProject}
          onCancel={() => { setIsEditing(false); setEditError(''); }}
        />
      )}

      {/* Archived banner */}
      {isArchived && (
        <div style={{
          padding: '12px 16px', marginBottom: '20px',
          background: '#fef3c7', border: '1px solid #fcd34d',
          borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            <strong style={{ fontSize: '14px', color: '#92400e' }}>📦 This project is archived</strong>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#b45309' }}>
              {isProjectAdmin
                ? 'All editing is disabled. Click "Reactivate Project" to make changes.'
                : 'You have read-only access to this archived project.'}
            </p>
          </div>
        </div>
      )}

      {error && (
        <div style={{ padding: '10px 14px', marginBottom: '20px', background: '#ffebe6', border: '1px solid #ffbdad', borderRadius: '4px', color: '#bf2600', fontSize: '14px' }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <section style={{ flex: '1 1 280px' }}>
          <ProjectMembers projectId={projectId as string} isArchived={isArchived} />
        </section>
      </div>

      {/* Tab bar */}
      <main style={{ marginTop: '24px' }}>
        <div style={{ display: 'flex', gap: '4px', borderBottom: '2px solid #e2e8f0', marginBottom: '20px' }}>
          {([
            { key: 'boards',  label: '📋 Boards'   },
            { key: 'mytasks', label: '👤 My Tasks'  },
          ] as const).map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              style={{
                padding: '8px 18px', fontSize: '13px', fontWeight: 600,
                background: 'none', border: 'none', cursor: 'pointer',
                borderBottom: activeTab === key ? '2px solid #6d28d9' : '2px solid transparent',
                color: activeTab === key ? '#6d28d9' : '#64748b',
                marginBottom: '-2px', transition: 'color 0.15s',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Boards tab */}
        {activeTab === 'boards' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '17px', color: '#172b4d', margin: 0 }}>Boards</h2>
              {isProjectAdmin && !isArchived && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {showBoardForm ? (
                    <form onSubmit={handleCreateBoard} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="text" placeholder="Board name" value={newBoardName} required autoFocus
                        onChange={(e) => setNewBoardName(e.target.value)}
                        style={{ padding: '6px 10px', border: '2px solid #6d28d9', borderRadius: '4px', fontSize: '13px', outline: 'none', width: '160px' }}
                      />
                      <button type="submit"
                        style={{ padding: '6px 14px', background: '#6d28d9', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
                        Create
                      </button>
                      <button type="button" onClick={() => { setShowBoardForm(false); setNewBoardName(''); }}
                        style={{ padding: '6px 10px', background: 'none', border: '1px solid #dfe1e6', borderRadius: '4px', cursor: 'pointer', fontSize: '13px', color: '#6b778c' }}>
                        Cancel
                      </button>
                    </form>
                  ) : (
                    <button onClick={() => setShowBoardForm(true)}
                      style={{ padding: '6px 14px', background: '#6d28d9', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
                      + New Board
                    </button>
                  )}
                </div>
              )}
            </div>

            {boards.length === 0 ? (
              <p style={{ color: '#6b778c', fontSize: '14px' }}>
                No boards yet.{isProjectAdmin && !isArchived ? ' Click "+ New Board" to create one.' : ''}
              </p>
            ) : (
              <ul style={{ listStyleType: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {boards.map((board) => (
                  <li key={board.id} style={{ padding: '20px', background: 'white', border: '1px solid #dfe1e6', borderRadius: '8px' }}>
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '15px', color: '#172b4d' }}>{board.name}</h3>
                    <KanbanBoard
                      boardId={board.id}
                      projectId={projectId as string}
                      isProjectAdmin={isProjectAdmin && !isArchived}
                      isArchived={isArchived}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {/* My Tasks tab */}
        {activeTab === 'mytasks' && (
          <MyTasks
            projectId={projectId as string}
            boardId={boards[0]?.id ?? null}
          />
        )}
      </main>
    </div>
  );
}