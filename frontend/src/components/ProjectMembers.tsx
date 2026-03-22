import { useState, useEffect } from 'react';
import { useAuth } from '../context/GlobalContext';
import { fetchWithAuth } from '../utils/fetchWithAuth';

const SHOW_INITIAL = 5;

export default function ProjectMembers({ projectId }: { projectId: string }) {
  const { state } = useAuth();
  const [members, setMembers] = useState<any[]>([]);
  const [myRole, setMyRole]   = useState<string | null>(null);
  const [email, setEmail]     = useState('');
  const [role, setRole]       = useState('MEMBER');
  const [error, setError]     = useState('');
  const [expanded, setExpanded] = useState(false); // FIX: collapse state

  const isGlobalAdmin  = state.user?.role === 'GLOBAL_ADMIN';
  const isProjectAdmin = myRole === 'PROJECT_ADMIN' || isGlobalAdmin;

  // FIX: only show first N members unless expanded
  const visibleMembers = expanded ? members : members.slice(0, SHOW_INITIAL);
  const hiddenCount    = members.length - SHOW_INITIAL;

  useEffect(() => {
    if (projectId) fetchMembers();
  }, [projectId]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 4000);
    return () => clearTimeout(t);
  }, [error]);

  const fetchMembers = async () => {
    try {
      const response = await fetchWithAuth(`/api/projects/${projectId}/members`);
      if (response.ok) {
        const data = await response.json();
        setMembers(Array.isArray(data) ? data : []);
        const currentMember = data.find((m: any) => m.userId === state.user?.id);
        if (currentMember) setMyRole(currentMember.role);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    try {
      const response = await fetchWithAuth(`/api/projects/${projectId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role }),
      });
      if (response.ok) {
        setEmail('');
        setRole('MEMBER');
        fetchMembers();
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to add member');
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    setError('');
    try {
      const response = await fetchWithAuth(`/api/projects/${projectId}/members/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (response.ok) fetchMembers();
      else { const data = await response.json(); setError(data.message || 'Failed to update role'); }
    } catch (err: any) { setError(err.message); }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!window.confirm('Are you sure you want to remove this member?')) return;
    setError('');
    try {
      const response = await fetchWithAuth(`/api/projects/${projectId}/members/${userId}`, {
        method: 'DELETE',
      });
      if (response.ok) fetchMembers();
      else { const data = await response.json(); setError(data.message || 'Failed to remove member'); }
    } catch (err: any) { setError(err.message); }
  };

  const canManage = (targetRole: string): boolean => {
    if (isGlobalAdmin) return true;
    if (isProjectAdmin && targetRole !== 'PROJECT_ADMIN') return true;
    return false;
  };

  return (
    <div style={{ margin: '20px 0', padding: '20px', border: '1px solid #dfe1e6', borderRadius: '8px', background: 'white' }}>
      {/* Header with member count */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
        <h3 style={{ margin: 0, fontSize: '15px', color: '#172b4d' }}>
          Project Members
          <span style={{ marginLeft: '8px', fontSize: '12px', fontWeight: 400, color: '#6b778c' }}>
            ({members.length})
          </span>
        </h3>
      </div>

      {error && (
        <p style={{ color: '#bf2600', fontSize: '12px', margin: '0 0 10px', padding: '6px 10px', background: '#ffebe6', borderRadius: '4px' }}>
          {error}
        </p>
      )}

      {/* Add member form — admins only */}
      {isProjectAdmin && (
        <form onSubmit={handleAddMember} style={{ marginBottom: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input
            type="email" placeholder="User Email" value={email}
            onChange={(e) => setEmail(e.target.value)} required
            style={{ flex: 1, minWidth: '160px', padding: '6px 8px', border: '2px solid #dfe1e6', borderRadius: '4px', fontSize: '13px' }}
          />
          <select value={role} onChange={(e) => setRole(e.target.value)}
            style={{ padding: '6px 8px', border: '2px solid #dfe1e6', borderRadius: '4px', fontSize: '13px' }}
          >
            {isGlobalAdmin && <option value="PROJECT_ADMIN">Project Admin</option>}
            <option value="MEMBER">Member</option>
            <option value="VIEWER">Viewer</option>
          </select>
          <button type="submit"
            style={{ padding: '6px 14px', background: '#0052cc', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '13px' }}>
            Add
          </button>
        </form>
      )}

      {/* Member list — collapsed to SHOW_INITIAL, expandable */}
      <ul style={{ padding: 0, listStyle: 'none', margin: 0 }}>
        {visibleMembers.map((member) => {
          const targetIsProjectAdmin = member.role === 'PROJECT_ADMIN';
          const isSelf = member.userId === state.user?.id;

          return (
            <li key={member.id} style={{
              marginBottom: '8px', display: 'flex', justifyContent: 'space-between',
              alignItems: 'center', padding: '10px 12px',
              background: '#f4f5f7', borderRadius: '6px',
              border: targetIsProjectAdmin ? '1px solid #b3d0ff' : '1px solid transparent',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {/* Avatar circle */}
                <div style={{
                  width: '28px', height: '28px', borderRadius: '50%',
                  background: targetIsProjectAdmin ? '#0052cc' : '#6b778c',
                  color: 'white', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: '11px', fontWeight: 700, flexShrink: 0,
                }}>
                  {(member.user?.name || member.user?.email || '?')[0].toUpperCase()}
                </div>

                <div>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#172b4d' }}>
                    {member.user?.name || member.user?.email}
                    {isSelf && <span style={{ fontSize: '10px', color: '#6b778c', marginLeft: '6px' }}>(you)</span>}
                  </span>

                  {canManage(member.role) && !isSelf ? (
                    <div>
                      <select value={member.role}
                        onChange={(e) => handleUpdateRole(member.userId, e.target.value)}
                        style={{ fontSize: '11px', padding: '2px 4px', marginTop: '2px', border: '1px solid #dfe1e6', borderRadius: '3px' }}
                      >
                        {isGlobalAdmin && <option value="PROJECT_ADMIN">PROJECT_ADMIN</option>}
                        <option value="MEMBER">MEMBER</option>
                        <option value="VIEWER">VIEWER</option>
                      </select>
                    </div>
                  ) : (
                    <span style={{
                      fontSize: '10px', padding: '1px 6px', borderRadius: '10px', marginTop: '2px',
                      display: 'inline-block',
                      background: targetIsProjectAdmin ? '#e6f0ff' : '#f4f5f7',
                      color: targetIsProjectAdmin ? '#0052cc' : '#5e6c84',
                      fontWeight: 600,
                    }}>
                      {member.role}
                    </span>
                  )}
                </div>
              </div>

              {canManage(member.role) && !isSelf && (
                <button onClick={() => handleRemoveMember(member.userId)}
                  style={{ color: '#bf2600', cursor: 'pointer', border: '1px solid #ffbdad', background: 'none', fontSize: '11px', borderRadius: '4px', padding: '3px 8px' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#ffebe6')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                >
                  Remove
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {/* FIX: show more / less toggle — only appears when there are more than SHOW_INITIAL members */}
      {members.length > SHOW_INITIAL && (
        <button
          onClick={() => setExpanded(v => !v)}
          style={{
            marginTop: '6px', width: '100%', padding: '6px',
            background: 'none', border: '1px dashed #dfe1e6',
            borderRadius: '4px', cursor: 'pointer',
            fontSize: '12px', color: '#0052cc',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = '#f4f5f7')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
        >
          {expanded
            ? '▲ Show less'
            : `▼ Show ${hiddenCount} more member${hiddenCount !== 1 ? 's' : ''}`}
        </button>
      )}
    </div>
  );
}