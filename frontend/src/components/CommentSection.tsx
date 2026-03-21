import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/GlobalContext';
import { fetchWithAuth } from '../utils/fetchWithAuth';
import CommentItem from './CommentItem';

// ── Types ──────────────────────────────────────────────────────────────────

interface CommentEntry {
  id: string;
  content: string;
  createdAt: string;
  user: { id: string; name: string; email: string };
}

interface Member {
  user: { id: string; name: string; email: string };
}

interface CommentSectionProps {
  issueId: string;
  projectId: string;
  isViewer: boolean;
}

// ── Section header ─────────────────────────────────────────────────────────

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '8px',
      marginBottom: '10px',
    }}>
      <h4 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#172b4d' }}>
        {title}
      </h4>
      <span style={{
        fontSize: '10px', fontWeight: 700, padding: '1px 6px',
        borderRadius: '10px', background: '#f4f5f7', color: '#5e6c84',
      }}>
        {count}
      </span>
    </div>
  );
}

// ── Component ──────────────────────────────────────────────────────────────

export default function CommentSection({ issueId, projectId, isViewer }: CommentSectionProps) {
  const { state } = useAuth();

  const [comments, setComments]                     = useState<CommentEntry[]>([]);
  const [newComment, setNewComment]                 = useState('');
  const [members, setMembers]                       = useState<Member[]>([]);
  const [mentionSuggestions, setMentionSuggestions] = useState<Member[]>([]);
  const [showSuggestions, setShowSuggestions]       = useState(false);
  const [posting, setPosting]                       = useState(false);
  const [error, setError]                           = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetchData();
    fetchMembers();
  }, [issueId]);

  // ── Data fetching ──────────────────────────────────────────────────────────

  const fetchData = async () => {
    try {
      const res = await fetchWithAuth(`/api/comments?issueId=${issueId}`);
      if (res.ok) setComments(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMembers = async () => {
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/members`);
      if (res.ok) setMembers(await res.json());
    } catch (err) { console.error(err); }
  };

  // ── @mention autocomplete ──────────────────────────────────────────────────

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setNewComment(value);

    const cursor = e.target.selectionStart;
    const textUpToCursor = value.slice(0, cursor);
    const mentionMatch = textUpToCursor.match(/@(\w*)$/);

    if (mentionMatch) {
      const query = mentionMatch[1].toLowerCase();
      const suggestions = members.filter((m) =>
        m.user.name?.toLowerCase().includes(query) ||
        m.user.email.toLowerCase().includes(query)
      );
      setMentionSuggestions(suggestions);
      setShowSuggestions(suggestions.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleMentionSelect = (member: Member) => {
    const cursor = textareaRef.current?.selectionStart ?? newComment.length;
    const before = newComment.slice(0, cursor).replace(/@\w*$/, `@${member.user.name} `);
    const after  = newComment.slice(cursor);
    setNewComment(before + after);
    setShowSuggestions(false);
    textareaRef.current?.focus();
  };

  // ── Post comment ───────────────────────────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setPosting(true);
    setError('');
    try {
      const res = await fetchWithAuth('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment, issueId, projectId }),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to post comment');
      setNewComment('');
      setShowSuggestions(false);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setPosting(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div style={{ marginTop: '24px', borderTop: '2px solid #f0f0f0', paddingTop: '16px' }}>

      {/* ── SECTION 1: Comments ─────────────────────────────────────────── */}
      <SectionHeader title="Comments" count={comments.length} />

      <div style={{ marginBottom: '20px' }}>
        {comments.length === 0 && (
          <p style={{ fontSize: '12px', color: '#6b778c', fontStyle: 'italic' }}>
            No comments yet.
          </p>
        )}
        {comments.map((comment) => (
          <CommentItem
            key={comment.id}
            comment={comment}
            currentUserId={state.user?.id}
            isViewer={isViewer}
            projectId={projectId}
            onChanged={fetchData}
          />
        ))}
      </div>

      {/* New comment form */}
      {!isViewer && (
        <form onSubmit={handleSubmit} style={{ position: 'relative', marginBottom: '28px' }}>
          <label style={{
            display: 'block', fontWeight: 600, fontSize: '13px',
            color: '#172b4d', marginBottom: '6px',
          }}>
            Add Comment{' '}
            <span style={{ fontWeight: 400, color: '#6b778c', fontSize: '11px' }}>
              Supports **bold**, *italic*, `code`, @mention
            </span>
          </label>

          <textarea
            ref={textareaRef}
            value={newComment}
            onChange={handleTextareaChange}
            placeholder="Write a comment… Use @username to mention someone"
            required
            style={{
              width: '100%', minHeight: '70px', padding: '8px',
              boxSizing: 'border-box', fontSize: '13px', resize: 'vertical',
              border: '2px solid #dfe1e6', borderRadius: '4px',
              outline: 'none', fontFamily: 'inherit',
            }}
            onFocus={(e) => (e.currentTarget.style.borderColor = '#0052cc')}
            onBlur={(e) => (e.currentTarget.style.borderColor = '#dfe1e6')}
          />

          {/* @mention dropdown */}
          {showSuggestions && (
            <div style={{
              position: 'absolute', bottom: '50px', left: 0,
              background: 'white', border: '1px solid #dfe1e6', borderRadius: '6px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.12)', zIndex: 10,
              maxHeight: '160px', overflowY: 'auto', minWidth: '220px',
            }}>
              {mentionSuggestions.map((m) => (
                <div
                  key={m.user.id}
                  onMouseDown={(e) => { e.preventDefault(); handleMentionSelect(m); }}
                  style={{ padding: '8px 12px', cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f4f5f7')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'white')}
                >
                  <div style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    background: '#0052cc', color: 'white',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '10px', fontWeight: 700, flexShrink: 0,
                  }}>
                    {(m.user.name || m.user.email)[0].toUpperCase()}
                  </div>
                  <div>
                    <strong style={{ fontSize: '12px' }}>@{m.user.name}</strong>
                    <span style={{ color: '#6b778c', marginLeft: '6px', fontSize: '11px' }}>{m.user.email}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {error && <p style={{ color: '#bf2600', fontSize: '12px', margin: '4px 0' }}>{error}</p>}

          <button
            type="submit"
            disabled={posting || !newComment.trim()}
            style={{
              marginTop: '8px', padding: '6px 16px',
              background: posting || !newComment.trim() ? '#dfe1e6' : '#0052cc',
              color: posting || !newComment.trim() ? '#6b778c' : 'white',
              border: 'none', borderRadius: '4px',
              cursor: posting || !newComment.trim() ? 'not-allowed' : 'pointer',
              fontSize: '13px', fontWeight: 600, transition: 'background 0.15s',
            }}
          >
            {posting ? 'Posting…' : 'Post Comment'}
          </button>
        </form>
      )}

      {isViewer && (
        <p style={{ fontSize: '12px', color: '#6b778c', fontStyle: 'italic', marginBottom: '28px' }}>
          You have view-only access and cannot post comments.
        </p>
      )}

    </div>
  );
}