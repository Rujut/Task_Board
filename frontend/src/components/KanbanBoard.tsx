import React, {useState,useEffect} from 'react';
import {fetchWithAuth} from '../utils/fetchWithAuth';
import BoardColumn from './BoardColumn';

export default function KanbanBoard({
  boardId,
  projectId,
  isProjectAdmin,
  isArchived = false,
}: {
  boardId: string;
  projectId: string;
  isProjectAdmin: boolean;
  isArchived?: boolean;
}) {
  const [columns, setColumns]           = useState<any[]>([]);
  const [newColumnName, setNewColumnName] = useState('');
  const [showAddCol, setShowAddCol]     = useState(false);
  const [error, setError]               = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => { fetchColumns(); }, [boardId]);

  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 4000);
    return () => clearTimeout(t);
  }, [error]);

  const fetchColumns = async () => {
    try {
      const res = await fetchWithAuth(`/api/columns?boardId=${boardId}`);
      if (!res.ok) throw new Error('Failed to fetch columns');
      const data = await res.json();
      setColumns(Array.isArray(data) ? data : []);
    } catch (err: any) { setError(err.message); }
  };

  const handleAddColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const maxPosition = columns.length > 0 ? Math.max(...columns.map(c => c.position)) : 0;
      const res = await fetchWithAuth('/api/columns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newColumnName, boardId, position: maxPosition + 1, projectId }),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to add column');
      setNewColumnName('');
      setShowAddCol(false);
      fetchColumns();
    } catch (err: any) { setError(err.message); }
  };

  const triggerTaskRefresh = () => setRefreshTrigger(prev => prev + 1);

  const handleColumnDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData('columnIndex', index.toString());
    e.dataTransfer.setData('isColumn', 'true');
  };

  const handleColumnDrop = async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    setError('');
    if (!e.dataTransfer.getData('isColumn')) return;
    const sourceIndex = parseInt(e.dataTransfer.getData('columnIndex'), 10);
    if (sourceIndex === targetIndex || isNaN(sourceIndex)) return;

    const newColumns = [...columns];
    const [moved] = newColumns.splice(sourceIndex, 1);
    newColumns.splice(targetIndex, 0, moved);
    const updated = newColumns.map((col, i) => ({ ...col, position: i + 1 }));
    setColumns(updated);

    try {
      const res = await fetchWithAuth('/api/columns/reorder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columns: updated.map(c => ({ id: c.id, position: c.position })), projectId }),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to reorder');
    } catch (err: any) {
      setError(err.message);
      fetchColumns();
    }
  };

  return (
    <div style={{ marginTop: '16px' }}>

      {error && (
        <div style={{
          padding: '8px 14px', marginBottom: '12px',
          background: '#fee2e2', border: '1px solid #fca5a5',
          borderRadius: '8px', color: '#dc2626', fontSize: '13px',
        }}>
          {error}
        </div>
      )}

      {/* Columns + Add column button */}
      <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '16px', alignItems: 'flex-start' }}>

        {columns.map((col, index) => (
          <div
            key={col.id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleColumnDrop(e, index)}
            style={{ flexShrink: 0 }}
          >
            {isProjectAdmin && (
              <div
                draggable
                onDragStart={(e) => handleColumnDragStart(e, index)}
                style={{
                  textAlign: 'center', cursor: 'grab', color: '#94a3b8',
                  fontSize: '12px', padding: '2px 0 4px', userSelect: 'none',
                }}
                title="Drag to reorder column"
              >
                ⠿
              </div>
            )}
            <BoardColumn
              column={col}
              projectId={projectId}
              boardId={boardId}
              refreshTrigger={refreshTrigger}
              onTaskMoved={triggerTaskRefresh}
              onColumnChange={fetchColumns}
              isProjectAdmin={isProjectAdmin}
              columnIndex={index}
              isArchived={isArchived}
            />
          </div>
        ))}

        {/* Inline add column */}
        {isProjectAdmin && (
          <div style={{ flexShrink: 0, width: '200px' }}>
            {showAddCol ? (
              <form onSubmit={handleAddColumn}
                style={{
                  background: '#f8fafc', borderRadius: '12px',
                  border: '2px dashed #cbd5e1', padding: '12px',
                  display: 'flex', flexDirection: 'column', gap: '8px',
                }}>
                <input
                  type="text"
                  placeholder="Column name..."
                  value={newColumnName}
                  onChange={(e) => setNewColumnName(e.target.value)}
                  required
                  autoFocus
                  style={{
                    padding: '7px 10px', fontSize: '13px',
                    border: '1px solid #e2e8f0', borderRadius: '8px',
                    outline: 'none', width: '100%', boxSizing: 'border-box',
                  }}
                />
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button type="submit"
                    style={{
                      flex: 1, padding: '6px', fontSize: '12px', fontWeight: 600,
                      background: '#6d28d9', color: 'white',
                      border: 'none', borderRadius: '8px', cursor: 'pointer',
                    }}>
                    Add
                  </button>
                  <button type="button" onClick={() => { setShowAddCol(false); setNewColumnName(''); }}
                    style={{
                      flex: 1, padding: '6px', fontSize: '12px',
                      background: 'none', border: '1px solid #e2e8f0',
                      borderRadius: '8px', cursor: 'pointer', color: '#64748b',
                    }}>
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setShowAddCol(true)}
                style={{
                  width: '100%', padding: '14px',
                  background: 'none', border: '2px dashed #cbd5e1',
                  borderRadius: '12px', cursor: 'pointer',
                  color: '#94a3b8', fontSize: '13px', fontWeight: 600,
                  transition: 'border-color 0.15s, color 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#6d28d9';
                  e.currentTarget.style.color = '#6d28d9';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#cbd5e1';
                  e.currentTarget.style.color = '#94a3b8';
                }}
              >
                + Add Column
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}