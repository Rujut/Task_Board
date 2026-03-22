import React, { useState, useEffect } from 'react';
import { fetchWithAuth } from '../utils/fetchWithAuth';
import BoardColumn from './BoardColumn';

export default function KanbanBoard({
  boardId,
  projectId,
  isProjectAdmin
}: {
  boardId: string;
  projectId: string;
  isProjectAdmin: boolean;
}) {
  const [columns, setColumns] = useState<any[]>([]);
  const [newColumnName, setNewColumnName] = useState('');
  const [error, setError] = useState('');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    fetchColumns();
  }, [boardId]);

  // Auto-clear error
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(''), 4000);
    return () => clearTimeout(t);
  }, [error]);

  const fetchColumns = async () => {
    try {
      const response = await fetchWithAuth(`/api/columns?boardId=${boardId}`);
      if (!response.ok) throw new Error('Failed to fetch columns');
      const data = await response.json();
      setColumns(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleAddColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const maxPosition = columns.length > 0
        ? Math.max(...columns.map(c => c.position))
        : 0;

      const response = await fetchWithAuth('/api/columns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newColumnName,
          boardId,
          position: maxPosition + 1,
          projectId
        }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to add column');
      }

      setNewColumnName('');
      fetchColumns();
    } catch (err: any) {
      setError(err.message);
    }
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

    const isColumn = e.dataTransfer.getData('isColumn');
    if (!isColumn) return;

    const sourceIndex = parseInt(e.dataTransfer.getData('columnIndex'), 10);
    if (sourceIndex === targetIndex || isNaN(sourceIndex)) return;

    const newColumns = [...columns];
    const [movedColumn] = newColumns.splice(sourceIndex, 1);
    newColumns.splice(targetIndex, 0, movedColumn);

    const updatedColumns = newColumns.map((col, index) => ({
      ...col,
      position: index + 1
    }));

    setColumns(updatedColumns);

    try {
      const payload = updatedColumns.map(c => ({ id: c.id, position: c.position }));
      const response = await fetchWithAuth('/api/columns/reorder', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ columns: payload, projectId })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || 'Failed to reorder columns');
      }
    } catch (err: any) {
      setError(err.message);
      fetchColumns(); // Rollback on failure
    }
  };

  return (
    <div style={{ marginTop: '20px', borderTop: '2px solid #ccc', paddingTop: '10px' }}>
      <h4>Board Columns</h4>
      {error && <p style={{ color: 'red', fontSize: '13px' }}>{error}</p>}

      {/* Only admins can add columns */}
      {isProjectAdmin && (
        <form onSubmit={handleAddColumn} style={{ marginBottom: '20px' }}>
          <input
            type="text"
            placeholder="New Column Name"
            value={newColumnName}
            onChange={(e) => setNewColumnName(e.target.value)}
            required
            style={{ padding: '6px', marginRight: '8px' }}
          />
          <button type="submit">Add Column</button>
        </form>
      )}

      <div style={{ display: 'flex', gap: '20px', overflowX: 'auto', paddingBottom: '20px' }}>
        {columns.map((col, index) => (
          <div
            key={col.id}
            draggable={isProjectAdmin}
            onDragStart={(e) => isProjectAdmin && handleColumnDragStart(e, index)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => handleColumnDrop(e, index)}
            style={{ cursor: isProjectAdmin ? 'grab' : 'default' }}
          >
            <BoardColumn
              column={col}
              projectId={projectId}
              boardId={boardId}
              refreshTrigger={refreshTrigger}
              onTaskMoved={triggerTaskRefresh}
              onColumnChange={fetchColumns}
              isProjectAdmin={isProjectAdmin}
            />
          </div>
        ))}
      </div>
    </div>
  );
}