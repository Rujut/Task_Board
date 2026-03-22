import {useState,useEffect} from 'react';
import {useAuth} from '../context/GlobalContext';
import {fetchWithAuth} from '../utils/fetchWithAuth';

const SHOW_INITIAL = 5;

const ROLE_STYLES: Record<string, { bg: string; color: string }> = {
  GLOBAL_ADMIN:  { bg: '#fef3c7', color: '#92400e' }, // amber
  PROJECT_ADMIN: { bg: '#ede9fe', color: '#6d28d9' },
  MEMBER:        { bg: '#dcfce7', color: '#15803d' },
  VIEWER:        { bg: '#f1f5f9', color: '#64748b' },
};

const AVATAR_COLORS = ['#6d28d9', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6'];

function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export default function ProjectMembers({ projectId, isArchived = false }: { projectId: string; isArchived?: boolean }) {
  const { state } = useAuth();
  const [members, setMembers]   = useState<any[]>([]);
  const [myRole, setMyRole]     = useState<string | null>(null);
  const [email, setEmail]       = useState('');
  const [role, setRole]         = useState('MEMBER');
  const [error, setError]       = useState('');
  const [expanded, setExpanded] = useState(false);

  const isGlobalAdmin  = state.user?.role === 'GLOBAL_ADMIN';
  const isProjectAdmin = myRole === 'PROJECT_ADMIN' || isGlobalAdmin;

  const ROLE_ORDER: Record<string, number> = {
    GLOBAL_ADMIN:  0,
    PROJECT_ADMIN: 1,
    MEMBER:        2,
    VIEWER:        3,
  };

  const sortedMembers = [...members].sort((a, b) => {
    const aIsGlobal = a.user?.role === 'GLOBAL_ADMIN' ? 0 : 1;
    const bIsGlobal = b.user?.role === 'GLOBAL_ADMIN' ? 0 : 1;
    if (aIsGlobal !== bIsGlobal) return aIsGlobal - bIsGlobal;

    const aOrder = ROLE_ORDER[a.role] ?? 99;
    const bOrder = ROLE_ORDER[b.role] ?? 99;
    if (aOrder !== bOrder) return aOrder - bOrder;

    const aIsSelf = a.userId === state.user?.id ? 0 : 1;
    const bIsSelf = b.userId === state.user?.id ? 0 : 1;
    return aIsSelf - bIsSelf;
  });

  const visibleMembers = expanded ? sortedMembers : sortedMembers.slice(0, SHOW_INITIAL);
  const hiddenCount    = members.length - SHOW_INITIAL;

  useEffect(() => { if (projectId) fetchMembers(); }, [projectId]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 4000);
    return () => clearTimeout(t);
  }, [error]);

  const fetchMembers = async () => {
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/members`);
      if (res.ok) {
        const data = await res.json();
        setMembers(Array.isArray(data) ? data : []);
        const me = data.find((m: any) => m.userId === state.user?.id);
        if (me) setMyRole(me.role);
      }
    } catch (err) { console.error(err); }
  };

  const handleAddMember = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, role }),
      });
      if (res.ok) { setEmail(''); setRole('MEMBER'); fetchMembers(); }
      else setError((await res.json()).message || 'Failed to add member');
    } catch (err: any) { setError(err.message); }
  };

  const handleUpdateRole = async (userId: string, newRole: string) => {
    setError('');
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/members/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      if (res.ok) fetchMembers();
      else setError((await res.json()).message || 'Failed to update role');
    } catch (err: any) { setError(err.message); }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!window.confirm('Remove this member from the project?')) return;
    setError('');
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/members/${userId}`, { method: 'DELETE' });
      if (res.ok) fetchMembers();
      else setError((await res.json()).message || 'Failed to remove member');
    } catch (err: any) { setError(err.message); }
  };

  //returns false for global admin members as they can never be managed
  const canManage = (targetRole: string, targetUserGlobalRole?: string) =>
    targetUserGlobalRole !== 'GLOBAL_ADMIN' &&
    (isGlobalAdmin || (isProjectAdmin && targetRole !== 'PROJECT_ADMIN'));

  return (
    <div style={{
      background: 'white', borderRadius: '12px',
      border: '1px solid #f1f5f9',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 18px',
        borderBottom: '1px solid #f1f5f9',
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#1e293b' }}>
            Team Members
          </h3>
          <span style={{
            fontSize: '11px', fontWeight: 700, padding: '1px 7px',
            borderRadius: '10px', background: '#ede9fe', color: '#6d28d9',
          }}>
            {members.length}
          </span>
        </div>

        {/* Stacked avatars preview */}
        <div style={{ display: 'flex' }}>
          {members.slice(0, 4).map((m, i) => {
            const name = m.user?.name || m.user?.email || '?';
            return (
              <div key={m.id} title={name} style={{
                width: '26px', height: '26px', borderRadius: '50%',
                background: getAvatarColor(name),
                color: 'white', fontSize: '10px', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid white',
                marginLeft: i === 0 ? 0 : '-8px',
                zIndex: members.length - i,
                position: 'relative',
              }}>
                {name[0].toUpperCase()}
              </div>
            );
          })}
          {members.length > 4 && (
            <div style={{
              width: '26px', height: '26px', borderRadius: '50%',
              background: '#f1f5f9', color: '#64748b',
              fontSize: '9px', fontWeight: 700,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '2px solid white', marginLeft: '-8px',
            }}>
              +{members.length - 4}
            </div>
          )}
        </div>
      </div>

      <div style={{ padding: '14px 18px' }}>
        {error && (
          <div style={{
            padding: '8px 12px', marginBottom: '12px',
            background: '#fee2e2', borderRadius: '8px',
            fontSize: '12px', color: '#dc2626', border: '1px solid #fca5a5',
          }}>
            {error}
          </div>
        )}

        {/* Add member form(hidden when archived) */}
        {isProjectAdmin && !isArchived && (
          <form onSubmit={handleAddMember} style={{ marginBottom: '14px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <input
              type="email" placeholder="Add by email…" value={email}
              onChange={(e) => setEmail(e.target.value)} required
              style={{
                flex: 1, minWidth: '160px', padding: '7px 10px',
                border: '1px solid #e2e8f0', borderRadius: '8px',
                fontSize: '12px', outline: 'none',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#6d28d9')}
              onBlur={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
            />
            <select value={role} onChange={(e) => setRole(e.target.value)}
              style={{
                padding: '7px 10px', border: '1px solid #e2e8f0',
                borderRadius: '8px', fontSize: '12px', outline: 'none',
                background: 'white', color: '#374151',
              }}>
              {isGlobalAdmin && <option value="PROJECT_ADMIN">Project Admin</option>}
              <option value="MEMBER">Member</option>
              <option value="VIEWER">Viewer</option>
            </select>
            <button type="submit"
              style={{
                padding: '7px 16px', background: '#6d28d9', color: 'white',
                border: 'none', borderRadius: '8px', cursor: 'pointer',
                fontSize: '12px', fontWeight: 600,
              }}
              onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.85')}
              onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
            >
              Add
            </button>
          </form>
        )}

        {/* Member list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {visibleMembers.map((member) => {
            const name           = member.user?.name || member.user?.email || '?';
            const isSelf         = member.userId === state.user?.id;
            const isTargetGlobal = member.user?.role === 'GLOBAL_ADMIN';
            // Global Admins display as GLOBAL_ADMIN instead of PROJECT_ADMIN
            const displayRole    = isTargetGlobal ? 'GLOBAL_ADMIN' : member.role;
            const roleStyle      = ROLE_STYLES[displayRole] ?? ROLE_STYLES.VIEWER;
            const avatarColor    = getAvatarColor(name);

            return (
              <div key={member.id} style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                padding: '10px 12px', borderRadius: '10px',
                background: isSelf ? '#faf5ff' : '#f8fafc',
                border: isSelf ? '1px solid #e9d5ff' : '1px solid transparent',
                transition: 'background 0.1s',
              }}>
                {/* Avatar */}
                <div style={{
                  width: '32px', height: '32px', borderRadius: '50%',
                  background: avatarColor, color: 'white',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '12px', fontWeight: 700, flexShrink: 0,
                }}>
                  {name[0].toUpperCase()}
                </div>

                {/* Name + role */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#1e293b' }}>
                      {name}
                    </span>
                    {isSelf && (
                      <span style={{ fontSize: '10px', color: '#94a3b8', fontStyle: 'italic' }}>you</span>
                    )}
                  </div>

                  {/* Role — dropdown if can manage and not archived, badge otherwise */}
                  {canManage(member.role, member.user?.role) && !isSelf && !isArchived ? (
                    <select
                      value={member.role}
                      onChange={(e) => handleUpdateRole(member.userId, e.target.value)}
                      style={{
                        marginTop: '2px', fontSize: '10px', padding: '1px 4px',
                        border: '1px solid #e2e8f0', borderRadius: '4px',
                        background: 'white', color: '#374151', cursor: 'pointer',
                      }}
                    >
                      {isGlobalAdmin && <option value="PROJECT_ADMIN">PROJECT_ADMIN</option>}
                      <option value="MEMBER">MEMBER</option>
                      <option value="VIEWER">VIEWER</option>
                    </select>
                  ) : (
                    <span style={{
                      marginTop: '2px', display: 'inline-block',
                      fontSize: '10px', fontWeight: 700, padding: '1px 7px',
                      borderRadius: '10px', background: roleStyle.bg, color: roleStyle.color,
                    }}>
                      {displayRole}
                    </span>
                  )}
                </div>

                {/* Remove button — hidden for global admins,when archived */}
                {canManage(member.role, member.user?.role) && !isSelf && !isArchived && (
                  <button
                    type="button"
                    onClick={() => handleRemoveMember(member.userId)}
                    style={{
                      padding: '4px 10px', background: 'none',
                      border: '1px solid #fca5a5', color: '#dc2626',
                      borderRadius: '6px', cursor: 'pointer', fontSize: '11px',
                      flexShrink: 0, transition: 'background 0.1s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#fee2e2')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                  >
                    Remove
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Show more / less */}
        {members.length > SHOW_INITIAL && (
          <button
            type="button"
            onClick={() => setExpanded(v => !v)}
            style={{
              marginTop: '10px', width: '100%', padding: '7px',
              background: 'none', border: '1px dashed #e2e8f0',
              borderRadius: '8px', cursor: 'pointer',
              fontSize: '12px', color: '#6d28d9', fontWeight: 600,
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#faf5ff')}
            onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
          >
            {expanded ? '▲ Show less' : `▼ Show ${hiddenCount} more member${hiddenCount !== 1 ? 's' : ''}`}
          </button>
        )}
      </div>
    </div>
  );
}