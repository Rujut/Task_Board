import { useState } from 'react';
import { fetchWithAuth } from '../utils/fetchWithAuth';

interface SubtaskManagerProps {
  parentId: string;
  subtasks: any[];       // kept in props signature for compatibility — list is shown in IssueModal
  columnId: string;
  onSubtaskCreated: () => void;
}

export default function SubtaskManager({ parentId, columnId, onSubtaskCreated }: SubtaskManagerProps) {
  const [title, setTitle]   = useState('');
  const [error, setError]   = useState('');
  const [adding, setAdding] = useState(false);

  const handleCreateSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setAdding(true);
    setError('');
    try {
      const res = await fetchWithAuth(`/api/issues/${parentId}/subtask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, columnId }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to create subtask');
      }
      setTitle('');
      onSubtaskCreated();  // refreshes subtask list in IssueModal
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div style={{ marginTop: '16px', borderTop: '1px solid #f0f0f0', paddingTop: '12px' }}>
      <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', color: '#172b4d', marginBottom: '8px' }}>
        Add Child Task
      </label>

      {error && (
        <p style={{ color: '#bf2600', fontSize: '12px', margin: '0 0 6px' }}>{error}</p>
      )}

      <form onSubmit={handleCreateSubtask} style={{ display: 'flex', gap: '6px' }}>
        <input
          type="text"
          placeholder="New subtask title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          style={{
            flex: 1, padding: '6px 8px',
            border: '2px solid #dfe1e6', borderRadius: '4px',
            fontSize: '13px', fontFamily: 'inherit',
          }}
          onFocus={(e) => (e.currentTarget.style.borderColor = '#0052cc')}
          onBlur={(e) => (e.currentTarget.style.borderColor = '#dfe1e6')}
        />
        <button
          type="submit"
          disabled={adding || !title.trim()}
          style={{
            padding: '6px 14px',
            background: adding || !title.trim() ? '#dfe1e6' : '#0052cc',
            color: adding || !title.trim() ? '#6b778c' : 'white',
            border: 'none', borderRadius: '4px',
            cursor: adding || !title.trim() ? 'not-allowed' : 'pointer',
            fontSize: '13px', fontWeight: 600,
          }}
        >
          {adding ? '…' : 'Add'}
        </button>
      </form>
    </div>
  );
}