import { useState } from 'react';
import { fetchWithAuth } from '../utils/fetchWithAuth';
import { renderRichText } from '../utils/renderRichText';

interface CommentItemProps {
  comment: {
    id: string;
    content: string;
    createdAt: string;
    user: { id: string; name: string; email: string };
  };
  currentUserId: string | undefined;
  isViewer: boolean;
  projectId: string;
  onChanged: () => void;
}

export default function CommentItem({ comment, currentUserId, isViewer, projectId, onChanged }: CommentItemProps) {
  const [isEditing, setIsEditing]   = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState('');

  const isOwn = currentUserId === comment.user.id;

  const handleSave = async () => {
    if (!editContent.trim()) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetchWithAuth(`/api/comments/${comment.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editContent, projectId }),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to update');
      setIsEditing(false);
      onChanged();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      const res = await fetchWithAuth(`/api/comments/${comment.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to delete');
      onChanged();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div style={{ borderBottom: '1px solid #f0f0f0', padding: '10px 0' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
        <span style={{ fontWeight: 600, fontSize: '13px', color: '#172b4d' }}>
          {comment.user.name || comment.user.email}
        </span>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '11px', color: '#6b778c' }}>
            {new Date(comment.createdAt).toLocaleString()}
          </span>
          {/* Edit / Delete — own comments only */}
          {isOwn && !isViewer && !isEditing && (
            <>
              <button onClick={() => setIsEditing(true)}
                style={{ fontSize: '11px', background: 'none', border: 'none', cursor: 'pointer', color: '#0052cc', padding: 0 }}>
                Edit
              </button>
              <button onClick={handleDelete}
                style={{ fontSize: '11px', background: 'none', border: 'none', cursor: 'pointer', color: '#bf2600', padding: 0 }}>
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {/* Body */}
      {isEditing ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <textarea
            value={editContent}
            onChange={(e) => setEditContent(e.target.value)}
            style={{ width: '100%', minHeight: '60px', padding: '6px', boxSizing: 'border-box', fontSize: '13px', resize: 'vertical' }}
          />
          {error && <p style={{ color: 'red', fontSize: '12px', margin: 0 }}>{error}</p>}
          <div style={{ display: 'flex', gap: '6px' }}>
            <button onClick={handleSave} disabled={saving}
              style={{ padding: '4px 10px', background: '#0052cc', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button onClick={() => { setIsEditing(false); setEditContent(comment.content); }}
              style={{ padding: '4px 10px', background: 'none', border: '1px solid #dfe1e6', borderRadius: '4px', cursor: 'pointer', fontSize: '12px' }}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p style={{ margin: 0, fontSize: '13px', color: '#172b4d', lineHeight: '1.5', whiteSpace: 'pre-wrap' }}>
          {renderRichText(comment.content)}
        </p>
      )}
    </div>
  );
}