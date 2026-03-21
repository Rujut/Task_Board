import React, { useState, useEffect } from 'react';
import IssueCard from './IssueCard';
import IssueModal from './IssueModal';
import { fetchWithAuth } from '../utils/fetchWithAuth';

export default function BoardColumn({
  column,
  projectId,
  boardId,
  refreshTrigger,
  onTaskMoved,
  onColumnChange,
  isProjectAdmin,
}: {
  column: any;
  projectId: string;
  boardId: string;
  refreshTrigger: number;
  onTaskMoved: () => void;
  onColumnChange: () => void;
  isProjectAdmin: boolean;
}) {
  const [issues, setIssues]             = useState<any[]>([]);
  const [newTaskTitle, setNewTaskTitle]  = useState('');
  const [newTaskType, setNewTaskType]   = useState<'TASK' | 'BUG' | 'STORY'>('TASK');
  const [error, setError]               = useState('');
  const [isEditing, setIsEditing]       = useState(false);
  const [editName, setEditName]         = useState(column.name);
  const [selectedIssue, setSelectedIssue] = useState<any>(null);

  // WIP limit editing
  const [isEditingWip, setIsEditingWip] = useState(false);
  const [wipInput, setWipInput] = useState<string>(
    column.wipLimit != null ? String(column.wipLimit) : ''
  );

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 4000);
    return () => clearTimeout(t);
  }, [error]);

  useEffect(() => { fetchIssues(); }, [column.id, refreshTrigger]);

  // ── Data fetching ──────────────────────────────────────────────────────────

  const fetchIssues = async () => {
    try {
      const res = await fetchWithAuth(`/api/issues?columnId=${column.id}`);
      if (res.ok) setIssues(await res.json());
    } catch (err) { console.error(err); }
  };

  // ── Issue creation ─────────────────────────────────────────────────────────

  const handleCreateIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const res = await fetchWithAuth('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTaskTitle,
          columnId: column.id,
          projectId,
          type: newTaskType,
        }),
      });
      if (res.ok) { setNewTaskTitle(''); setNewTaskType('TASK'); onTaskMoved(); }
      else setError((await res.json()).message || 'Failed to create task');
    } catch (err: any) { setError(err.message); }
  };

  // ── Drag and drop ──────────────────────────────────────────────────────────

  const handleDragStart = (e: React.DragEvent, issue: any) => {
    if (issue.type === 'STORY') return;  // Stories are never draggable
    e.stopPropagation();
    e.dataTransfer.setData('taskId', issue.id);
  };

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); };

  const handleDrop = async (e: React.DragEvent) => {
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

  // ── Column admin actions ───────────────────────────────────────────────────

  const handleDeleteColumn = async () => {
    if (!window.confirm('Delete this column?')) return;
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

  // ── WIP indicator helpers ──────────────────────────────────────────────────

  const atLimit   = column.wipLimit != null && issues.length >= column.wipLimit;
  const nearLimit = column.wipLimit != null && issues.length >= column.wipLimit - 1 && !atLimit;

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <>
      <div onDragOver={handleDragOver} onDrop={handleDrop}
        style={{ minWidth: '260px', background: '#e3e4e6', padding: '10px', borderRadius: '6px' }}>

        {/* Column header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          {isEditing ? (
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
              <input value={editName} onChange={(e) => setEditName(e.target.value)} style={{ width: '120px' }} />
              <button onClick={handleRenameColumn} style={{ fontSize: '12px' }}>Save</button>
              <button onClick={() => setIsEditing(false)} style={{ fontSize: '12px' }}>Cancel</button>
            </div>
          ) : (
            <h5 style={{ margin: 0 }}>{column.name}</h5>
          )}
          {!isEditing && isProjectAdmin && (
            <div>
              <button onClick={() => setIsEditing(true)} style={{ fontSize: '10px', marginRight: '4px' }}>✎</button>
              <button onClick={handleDeleteColumn} style={{ fontSize: '10px', color: 'red' }}>✖</button>
            </div>
          )}
        </div>

        {/* WIP badge */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
          <span style={{
            fontSize: '11px', padding: '1px 6px', borderRadius: '10px',
            background: atLimit ? '#ffebe6' : nearLimit ? '#fffae6' : '#e3e4e6',
            color:      atLimit ? '#bf2600' : nearLimit ? '#974F0C' : '#5f6368',
            border:     atLimit ? '1px solid #ffbdad' : nearLimit ? '1px solid #ffe380' : 'none',
          }}>
            {issues.length}{column.wipLimit ? `/${column.wipLimit}` : ''} tasks
            {atLimit && ' — WIP limit reached'}
          </span>
          {isProjectAdmin && (isEditingWip ? (
            <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
              <input type="number" min="1" placeholder="Limit" value={wipInput}
                onChange={(e) => setWipInput(e.target.value)}
                style={{ width: '52px', fontSize: '11px', padding: '2px 4px' }} />
              <button onClick={handleSetWipLimit} style={{ fontSize: '10px' }}>✓</button>
              <button onClick={() => setIsEditingWip(false)} style={{ fontSize: '10px' }}>✕</button>
            </div>
          ) : (
            <button onClick={() => setIsEditingWip(true)} title="Set WIP limit"
              style={{ fontSize: '10px', background: 'none', border: 'none', cursor: 'pointer', color: '#5f6368' }}>
              WIP
            </button>
          ))}
        </div>

        {error && <p style={{ color: 'red', fontSize: '12px', margin: '4px 0' }}>{error}</p>}

        {/* Issue cards */}
        <div style={{ minHeight: '50px' }}>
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
            type="text" placeholder="New task title..." value={newTaskTitle} required
            onChange={(e) => setNewTaskTitle(e.target.value)}
            style={{ width: '100%', padding: '5px', boxSizing: 'border-box' }} />
          <div style={{ display: 'flex', gap: '6px' }}>
            <select value={newTaskType} onChange={(e) => setNewTaskType(e.target.value as any)}
              style={{ flex: 1, padding: '4px', fontSize: '12px' }}>
              <option value="TASK">Task</option>
              <option value="BUG">Bug</option>
              <option value="STORY">Story</option>
            </select>
            <button type="submit" style={{ flex: 1, padding: '4px' }}>+ Add</button>
          </div>
        </form>
      </div>

      {/* Pass boardId so IssueModal can populate the status dropdown */}
      {selectedIssue && (
        <IssueModal
          issue={selectedIssue}
          projectId={projectId}
          boardId={boardId}
          onClose={() => setSelectedIssue(null)}
          onUpdate={() => { setSelectedIssue(null); onTaskMoved(); }}
        />
      )}
    </>
  );
}