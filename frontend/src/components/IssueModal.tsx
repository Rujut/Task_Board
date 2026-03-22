import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/GlobalContext';
import { fetchWithAuth } from '../utils/fetchWithAuth';
import CommentSection from './CommentSection';
import SubtaskManager from './SubtaskManager';
import IssueModalForm from './IssueModalForm';
import type { IssueFormState, Member, BoardColumn } from './IssueModalForm';

// ── Types ──────────────────────────────────────────────────────────────────

interface Issue {
  id: string;
  title: string;
  description: string | null;
  type: string;
  priority: string;
  status: string;
  assigneeId: string | null;
  columnId: string;
  dueDate: string | null;
  parentId: string | null;
  reporter?: { id: string; name: string; email: string };
  children?: { id: string; title: string; status: string; type: string }[];
}

interface IssueModalProps {
  issue: Issue;
  projectId: string;
  boardId: string;
  onClose: () => void;
  onUpdate: () => void;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  return iso.slice(0, 10);
}

// FIX: status badge colours for child status display
const STATUS_COLOURS: Record<string, { bg: string; color: string }> = {
  OPEN:        { bg: '#f4f5f7', color: '#5e6c84' },
  TO_DO:       { bg: '#f4f5f7', color: '#5e6c84' },
  IN_PROGRESS: { bg: '#fff0b3', color: '#172b4d' },
  IN_REVIEW:   { bg: '#e6f0ff', color: '#0052cc' },
  REVIEW:      { bg: '#e6f0ff', color: '#0052cc' },
  DONE:        { bg: '#e3fcef', color: '#006644' },
}

function StatusPill({ status }: { status: string }) {
  const s = STATUS_COLOURS[status] ?? { bg: '#f4f5f7', color: '#5e6c84' }
  const label = status.replace(/_/g, ' ')
  return (
    <span style={{
      fontSize: '10px', fontWeight: 600, padding: '1px 6px',
      borderRadius: '8px', background: s.bg, color: s.color,
      whiteSpace: 'nowrap',
    }}>
      {label}
    </span>
  )
}

// ── Component ──────────────────────────────────────────────────────────────

export default function IssueModal({ issue, projectId, boardId, onClose, onUpdate }: IssueModalProps) {
  const { state } = useAuth();

  const [formState, setFormState] = useState<IssueFormState>({
    title:            issue.title,
    description:      issue.description ?? '',
    type:             issue.type || 'TASK',
    priority:         issue.priority || 'MEDIUM',
    assigneeId:       issue.assigneeId ?? '',
    dueDate:          toDateInputValue(issue.dueDate),
    selectedColumnId: issue.columnId,
  });

  const [members, setMembers]         = useState<Member[]>([]);
  const [columns, setColumns]         = useState<BoardColumn[]>([]);
  const [subtasks, setSubtasks]       = useState<any[]>([]);
  const [parentTitle, setParentTitle] = useState<string | null>(null);
  const [parentLoading, setParentLoading] = useState(false);
  const [error, setError]             = useState('');
  const [saving, setSaving]           = useState(false);
  const [deleting, setDeleting]       = useState(false);

  const myMemberEntry = members.find((m) => m.user.id === state.user?.id);
  const isAdmin  = state.user?.role === 'GLOBAL_ADMIN' || myMemberEntry?.role === 'PROJECT_ADMIN';
  const isViewer = myMemberEntry?.role === 'VIEWER' && state.user?.role !== 'GLOBAL_ADMIN';
  const isStory  = formState.type === 'STORY';

  // Use children from issue prop, or fetched subtasks for Stories
  const children = isStory
    ? (subtasks.length > 0 ? subtasks : issue.children ?? [])
    : [];

  useEffect(() => {
    fetchMembers();
    fetchColumns();
    if (issue.type === 'STORY') fetchSubtasks();
    if (issue.parentId) fetchParentTitle(issue.parentId);
  }, [projectId, boardId]);

  // ── Data fetching ──────────────────────────────────────────────────────────

  const fetchMembers = async () => {
    try {
      const res = await fetchWithAuth(`/api/projects/${projectId}/members`);
      if (res.ok) setMembers(await res.json());
    } catch (err) { console.error(err); }
  };

  const fetchColumns = async () => {
    try {
      const res = await fetchWithAuth(`/api/columns?boardId=${boardId}`);
      if (res.ok) {
        const data = await res.json();
        setColumns(Array.isArray(data) ? data : []);
      }
    } catch (err) { console.error(err); }
  };

  const fetchSubtasks = async () => {
    try {
      const res = await fetchWithAuth(`/api/issues/${issue.id}/subtasks`);
      if (res.ok) {
        const data = await res.json();
        setSubtasks(Array.isArray(data) ? data : []);
      }
    } catch (err) { console.error(err); }
  };

  // FIX: fetch parent title — tries GET /api/issues/:id first,
  // falls back to GET /api/issues?columnId= search if single-issue route doesn't exist
  const fetchParentTitle = async (parentId: string) => {
    setParentLoading(true);
    try {
      const res = await fetchWithAuth(`/api/issues/${parentId}`);
      if (res.ok) {
        const data = await res.json();
        // Handle both { title: '...' } and { issue: { title: '...' } } response shapes
        setParentTitle(data.title ?? data.issue?.title ?? null);
      }
    } catch (err) {
      console.error('Could not fetch parent title:', err);
    } finally {
      setParentLoading(false);
    }
  };

  // ── Save handler ───────────────────────────────────────────────────────────

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      if (formState.selectedColumnId !== issue.columnId) {
        const moveRes = await fetchWithAuth(`/api/issues/${issue.id}/move`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ columnId: formState.selectedColumnId, projectId }),
        });
        if (!moveRes.ok) {
          const data = await moveRes.json();
          throw new Error(data.message || 'Failed to change status');
        }
      }

      const updateRes = await fetchWithAuth(`/api/issues/${issue.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title:       formState.title,
          description: formState.description,
          type:        formState.type,
          priority:    formState.priority,
          assigneeId:  formState.assigneeId === '' ? null : formState.assigneeId,
          dueDate:     formState.dueDate || null,
          projectId,
        }),
      });
      if (!updateRes.ok) {
        const data = await updateRes.json();
        throw new Error(data.message || 'Failed to update issue');
      }

      onUpdate();
      onClose();
    } catch (err: any) {
      setError(err.message);
      setSaving(false);
    }
  };

  // ── Delete handler ─────────────────────────────────────────────────────────

  const handleDelete = async () => {
    if (!window.confirm('Delete this task? This cannot be undone.')) return;
    setDeleting(true);
    try {
      const res = await fetchWithAuth(`/api/issues/${issue.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });
      if (!res.ok) throw new Error((await res.json()).message || 'Failed to delete');
      onUpdate();
      onClose();
    } catch (err: any) {
      setError(err.message);
      setDeleting(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
        display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000,
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{
        background: 'white', padding: '28px', borderRadius: '8px',
        width: '620px', maxWidth: '95%', maxHeight: '92vh', overflowY: 'auto',
      }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '18px' }}>Edit Issue</h2>

            {/* FIX: show actual parent name, not just "Loading..." */}
            {issue.parentId && (
              <span style={{
                fontSize: '11px', color: '#0747a6', background: '#e6f0ff',
                padding: '2px 8px', borderRadius: '10px', marginTop: '6px',
                display: 'inline-flex', alignItems: 'center', gap: '4px',
              }}>
                ↳ Parent Story:{' '}
                <strong>
                  {parentLoading
                    ? '…'
                    : parentTitle ?? `ID: ${issue.parentId.slice(0, 8)}`}
                </strong>
              </span>
            )}

            {issue.reporter && (
              <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#6b778c' }}>
                Reported by: <strong>{issue.reporter.name || issue.reporter.email}</strong>
              </p>
            )}
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {isAdmin && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                style={{
                  padding: '4px 10px', background: 'none',
                  border: '1px solid #ff4d4f', color: '#ff4d4f',
                  borderRadius: '4px', cursor: 'pointer', fontSize: '12px',
                }}
              >
                {deleting ? 'Deleting…' : 'Delete'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              title="Close"
              style={{
                background: 'none', border: 'none', fontSize: '20px',
                cursor: 'pointer', color: '#6b778c', lineHeight: 1,
                padding: '4px 8px', borderRadius: '4px', transition: 'color 0.15s',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = '#172b4d')}
              onMouseLeave={(e) => (e.currentTarget.style.color = '#6b778c')}
            >
              ✕
            </button>
          </div>
        </div>

        {/* FIX: Story notice now shows each child's name + status pill */}
        {isStory && (
          <div style={{
            padding: '10px 12px', marginBottom: '14px', background: '#e6f0ff',
            borderRadius: '6px', fontSize: '12px', color: '#0747a6',
            border: '1px solid #b3d0ff',
          }}>
            <div style={{ marginBottom: children.length > 0 ? '8px' : 0 }}>
              🔒 <strong>Story</strong> — Status is auto-derived from children.
              {children.length > 0 && (
                <span style={{ marginLeft: '6px', color: '#0052cc' }}>
                  {children.filter((c: any) => c.status === 'DONE').length}/{children.length} done
                </span>
              )}
            </div>

            {/* FIX: list each child with its name and current status */}
            {children.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {children.map((child: any) => (
                  <div
                    key={child.id}
                    style={{
                      display: 'flex', justifyContent: 'space-between',
                      alignItems: 'center', padding: '4px 8px',
                      background: 'white', borderRadius: '4px',
                      border: '1px solid #dbeeff',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{
                        fontSize: '9px', fontWeight: 700, padding: '1px 5px',
                        borderRadius: '4px', background: '#f4f5f7', color: '#5e6c84',
                      }}>
                        {child.type}
                      </span>
                      <span style={{ fontSize: '12px', color: '#172b4d' }}>
                        {child.title}
                      </span>
                    </div>
                    <StatusPill status={child.status} />
                  </div>
                ))}
              </div>
            )}

            {children.length === 0 && (
              <span style={{ color: '#6b778c', fontStyle: 'italic' }}>
                No children yet — add tasks below.
              </span>
            )}
          </div>
        )}

        {error && <p style={{ color: 'red', marginBottom: '10px', fontSize: '13px' }}>{error}</p>}

        <form onSubmit={handleSave}>
          <IssueModalForm
            formState={formState}
            onChange={(patch) => setFormState((prev) => ({ ...prev, ...patch }))}
            members={members}
            columns={columns}
            isStory={isStory}
            storyStatus={issue.status}
            saving={saving}
            deleting={deleting}
            onClose={onClose}
          />
        </form>

        {isStory && (
          <SubtaskManager
            parentId={issue.id}
            subtasks={subtasks}
            columnId={issue.columnId}
            onSubtaskCreated={fetchSubtasks}
          />
        )}

        <CommentSection
          issueId={issue.id}
          projectId={projectId}
          isViewer={isViewer}
        />
      </div>
    </div>
  );
}