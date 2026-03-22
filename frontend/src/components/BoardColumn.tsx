import React, {useState,useEffect} from 'react';
import IssueCard from './IssueCard';
import IssueModal from './IssueModal';
import {fetchWithAuth} from '../utils/fetchWithAuth';

//Column accent colours(cycles through columns)
const COLUMN_ACCENTS = ['#6d28d9', '#0ea5e9', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6'];

export default function BoardColumn({
  column,
  projectId,
  boardId,
  refreshTrigger,
  onTaskMoved,
  onColumnChange,
  isProjectAdmin,
  columnIndex = 0,
  isArchived = false,
}: {
  column: any;
  projectId: string;
  boardId: string;
  refreshTrigger: number;
  onTaskMoved: () => void;
  onColumnChange: () => void;
  isProjectAdmin: boolean;
  columnIndex?: number;
  isArchived?: boolean;
}) {
  const accent = COLUMN_ACCENTS[columnIndex % COLUMN_ACCENTS.length];
  const [issues, setIssues]               = useState<any[]>([]);
  const [newTaskTitle, setNewTaskTitle]   = useState('');
  const [newTaskType, setNewTaskType]     = useState<'TASK' | 'BUG' | 'STORY'>('TASK');
  const [error, setError]                 = useState('');
  const [isEditing, setIsEditing]         = useState(false);
  const [editName, setEditName]           = useState(column.name);
  const [selectedIssue, setSelectedIssue] = useState<any>(null);
  const [isDragOver, setIsDragOver]       = useState(false);

  const [isEditingWip, setIsEditingWip] = useState(false);
  const [wipInput, setWipInput]         = useState<string>(
    column.wipLimit != null ? String(column.wipLimit) : ''
  );

  useEffect(() => {
    setWipInput(column.wipLimit != null ? String(column.wipLimit) : '');
  }, [column.wipLimit]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 4000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => { fetchIssues(); }, [column.id, refreshTrigger]);

  const fetchIssues = async () => {
    try {
      const res = await fetchWithAuth(`/api/issues?columnId=${column.id}`);
      if (res.ok) setIssues(await res.json());
    } catch (err) { console.error(err); }
  };

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetchWithAuth('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTaskTitle, columnId: column.id, projectId, type: newTaskType }),
      });
      if (res.ok) { setNewTaskTitle(''); setNewTaskType('TASK'); onTaskMoved(); }
      else setError((await res.json()).message || 'Failed to create task');
    } catch (err: any) { setError(err.message); }
  };

  const handleDragStart = (e: React.DragEvent, issue: any) => {
    e.stopPropagation();
    if (issue.type === 'STORY') return;
    e.dataTransfer.setData('taskId', issue.id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const handleDrop = async (e: React.DragEvent) => {
    setIsDragOver(false);
    if (e.dataTransfer.getData('isColumn')) return;
    e.preventDefault();
    e.stopPropagation();
    setError('');
    const taskId = e.dataTransfer.getData('taskId');
    if (!taskId) return;
    try {
      const res = await fetchWithAuth(`/api/issues/${taskId}/move`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columnId: column.id, projectId }),
      });
      if (res.ok) onTaskMoved();
      else setError((await res.json()).message || 'Failed to move task');
    } catch (err: any) { setError(err.message); }
  };

  const handleDeleteColumn = async () => {
    if (!window.confirm(`Delete column "${column.name}"?`)) return;
    try {
      const res = await fetchWithAuth(`/api/columns/${column.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });
      if (res.ok) onColumnChange();
      else setError((await res.json()).message || 'Failed to delete column');
    } catch (err: any) { setError(err.message); }
  };

  const handleRenameColumn = async () => {
    try {
      const res = await fetchWithAuth(`/api/columns/${column.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName, projectId }),
      });
      if (res.ok) { setIsEditing(false); onColumnChange(); }
      else setError((await res.json()).message || 'Failed to rename column');
    } catch (err: any) { setError(err.message); }
  };

  const handleRemoveWipLimit = async () => {
    try {
      const res = await fetchWithAuth(`/api/columns/${column.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wipLimit: 0, projectId }),
      });
      if (res.ok) { setWipInput(''); setIsEditingWip(false); onColumnChange(); }
      else setError((await res.json()).message || 'Failed to remove WIP limit');
    } catch (err: any) { setError(err.message); }
  };

  const handleSetWipLimit = async () => {
    const wipLimit = wipInput === '' ? 0 : parseInt(wipInput, 10);
    if (wipInput !== '' && (isNaN(wipLimit) || wipLimit < 1)) {
      setError('WIP limit must be a positive number');
      return;
    }
    try {
      const res = await fetchWithAuth(`/api/columns/${column.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wipLimit, projectId }),
      });
      if (res.ok) { setIsEditingWip(false); onColumnChange(); }
      else setError((await res.json()).message || 'Failed to set WIP limit');
    } catch (err: any) { setError(err.message); }
  };

  const atLimit   = column.wipLimit != null && issues.length >= column.wipLimit;
  const nearLimit = column.wipLimit != null && issues.length >= column.wipLimit - 1 && !atLimit;

  return (
    <>
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          width: '272px',
          flexShrink: 0,
          background: isDragOver ? '#f0f4ff' : '#f8fafc',
          borderRadius: '12px',
          border: isDragOver ? `2px dashed ${accent}` : '2px solid transparent',
          boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          transition: 'border-color 0.15s, background 0.15s',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Column top accent bar */}
        <div style={{ height: '4px', background: accent, borderRadius: '10px 10px 0 0' }} />

        <div style={{ padding: '12px 14px', flex: 1, display: 'flex', flexDirection: 'column' }}>

          {/* ── Header ── */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            {isEditing ? (
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flex: 1 }}>
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  autoFocus
                  style={{
                    flex: 1, padding: '4px 8px', fontSize: '13px',
                    border: `1px solid ${accent}`, borderRadius: '6px', outline: 'none',
                  }}
                />
                <button type="button" onClick={handleRenameColumn}
                  style={{ padding: '4px 8px', background: accent, color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>
                  Save
                </button>
                <button type="button" onClick={() => setIsEditing(false)}
                  style={{ padding: '4px 8px', background: 'none', border: '1px solid #e2e8f0', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>
                  ✕
                </button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h5 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#1e293b', letterSpacing: '0.01em' }}>
                    {column.name.toUpperCase()}
                  </h5>
                  {/* Task count badge */}
                  <span style={{
                    fontSize: '11px', fontWeight: 700, minWidth: '20px', height: '20px',
                    borderRadius: '10px', background: atLimit ? '#fee2e2' : '#f1f5f9',
                    color: atLimit ? '#dc2626' : '#64748b',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    padding: '0 6px',
                  }}>
                    {issues.length}{column.wipLimit ? `/${column.wipLimit}` : ''}
                  </span>
                  {atLimit && (
                    <span style={{ fontSize: '10px', color: '#dc2626', fontWeight: 600 }}>WIP!</span>
                  )}
                </div>

                {isProjectAdmin && (
                  <div style={{ display: 'flex', gap: '2px' }}>
                    <button type="button" onClick={() => setIsEditing(true)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', borderRadius: '4px', color: '#94a3b8', fontSize: '13px' }}
                      title="Rename column">
                      ✎
                    </button>
                    <button type="button" onClick={handleDeleteColumn}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px', borderRadius: '4px', color: '#94a3b8', fontSize: '13px' }}
                      title="Delete column">
                      🗑
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* WIP limit row */}
          {isProjectAdmin && (
            <div style={{ marginBottom: '10px' }}>
              {isEditingWip ? (
                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                  <input
                    type="number" min="1" placeholder="e.g. 5" value={wipInput}
                    onChange={(e) => setWipInput(e.target.value)}
                    style={{ width: '60px', padding: '3px 6px', fontSize: '11px', border: '1px solid #e2e8f0', borderRadius: '6px', outline: 'none' }}
                  />
                  <button type="button" onClick={handleSetWipLimit}
                    style={{ padding: '3px 8px', background: accent, color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '11px' }}>
                    Set
                  </button>
                  <button type="button" onClick={handleRemoveWipLimit}
                    style={{ padding: '3px 8px', background: 'none', border: '1px solid #fca5a5', color: '#dc2626', borderRadius: '6px', cursor: 'pointer', fontSize: '11px' }}>
                    No limit
                  </button>
                  <button type="button" onClick={() => setIsEditingWip(false)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', fontSize: '12px' }}>
                    ✕
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setIsEditingWip(true)}
                  style={{
                    background: 'none', border: '1px dashed #cbd5e1', borderRadius: '6px',
                    cursor: 'pointer', fontSize: '11px', color: '#94a3b8',
                    padding: '3px 8px', width: '100%', textAlign: 'left',
                  }}>
                  {column.wipLimit ? `⚡ WIP limit: ${column.wipLimit}` : '+ Set WIP limit'}
                </button>
              )}
            </div>
          )}

          {/* Non-admin WIP display */}
          {!isProjectAdmin && column.wipLimit && (
            <div style={{ marginBottom: '8px' }}>
              <span style={{
                fontSize: '11px', color: nearLimit ? '#b45309' : '#64748b',
                background: nearLimit ? '#fef3c7' : '#f1f5f9',
                padding: '2px 8px', borderRadius: '6px',
              }}>
                ⚡ WIP {issues.length}/{column.wipLimit}
                {nearLimit && ' — nearly full'}
              </span>
            </div>
          )}

          {error && (
            <div style={{
              padding: '6px 10px', marginBottom: '8px',
              background: '#fee2e2', borderRadius: '6px',
              fontSize: '12px', color: '#dc2626',
              border: '1px solid #fca5a5',
            }}>
              {error}
            </div>
          )}

          {/* Issue cards */}
          <div style={{ flex: 1, minHeight: '60px' }}>
            {issues.length === 0 && !isDragOver && (
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                height: '60px', borderRadius: '8px',
                border: '1px dashed #e2e8f0', color: '#cbd5e1',
                fontSize: '12px',
              }}>
                No tasks
              </div>
            )}
            {issues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                onDragStart={handleDragStart}
                onClick={setSelectedIssue}
              />
            ))}
          </div>

          {/* Quick-add form */}
          <form onSubmit={handleCreateIssue}
            style={{ marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <input
              type="text"
              placeholder="+ Add a task..."
              value={newTaskTitle}
              required
              onChange={(e) => setNewTaskTitle(e.target.value)}
              style={{
                width: '100%', padding: '7px 10px', boxSizing: 'border-box',
                border: '1px solid #e2e8f0', borderRadius: '8px',
                fontSize: '12px', outline: 'none', color: '#374151',
                background: 'white',
                transition: 'border-color 0.15s',
              }}
              onFocus={(e) => (e.currentTarget.style.borderColor = accent)}
              onBlur={(e) => (e.currentTarget.style.borderColor = '#e2e8f0')}
            />
            <div style={{ display: 'flex', gap: '6px' }}>
              <select
                value={newTaskType}
                onChange={(e) => setNewTaskType(e.target.value as any)}
                style={{
                  flex: 1, padding: '6px 8px', fontSize: '11px',
                  border: '1px solid #e2e8f0', borderRadius: '8px',
                  background: 'white', color: '#374151', outline: 'none',
                }}
              >
                <option value="TASK">✔ Task</option>
                <option value="BUG">🐛 Bug</option>
                <option value="STORY">📖 Story</option>
              </select>
              <button
                type="submit"
                style={{
                  flex: 1, padding: '6px', fontSize: '12px', fontWeight: 600,
                  background: accent, color: 'white',
                  border: 'none', borderRadius: '8px', cursor: 'pointer',
                  transition: 'opacity 0.15s',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.85')}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
              >
                Add
              </button>
            </div>
          </form>
        </div>
      </div>

      {selectedIssue && (
        <IssueModal
          issue={selectedIssue}
          projectId={projectId}
          boardId={boardId}
          isArchived={isArchived}
          onClose={() => setSelectedIssue(null)}
          onUpdate={() => { setSelectedIssue(null); onTaskMoved(); }}
        />
      )}
    </>
  );
}