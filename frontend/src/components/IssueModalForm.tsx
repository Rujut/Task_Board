import React from 'react';

export const labelStyle: React.CSSProperties = {
  display: 'block', marginBottom: '5px',
  fontWeight: 600, fontSize: '13px', color: '#172b4d',
};

export const inputStyle: React.CSSProperties = {
  width: '100%', padding: '8px', boxSizing: 'border-box',
  border: '2px solid #dfe1e6', borderRadius: '4px', fontSize: '14px',
};

//Types
export interface BoardColumn {
  id: string;
  name: string;
}

export interface Member {
  id: string;
  role: string;
  user: { id: string; name: string; email: string };
}

export interface IssueFormState {
  title: string;
  description: string;
  type: string;
  priority: string;
  assigneeId: string;
  dueDate: string;
  selectedColumnId: string;
}

interface IssueModalFormProps {
  formState: IssueFormState;
  onChange: (patch: Partial<IssueFormState>) => void;
  members: Member[];
  columns: BoardColumn[];
  isStory: boolean;
  storyStatus?: string;
  saving: boolean;
  deleting: boolean;
  isArchived?: boolean;
  onClose: () => void;
}

//Component
export default function IssueModalForm({
  formState,
  onChange,
  members,
  columns,
  isStory,
  saving,
  deleting,
  isArchived = false,
  onClose,
}: IssueModalFormProps) {
  const { title, description, type, priority, assigneeId, dueDate, selectedColumnId } = formState;
  const readOnly = isArchived;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

      {/* Title */}
      <div>
        <label style={labelStyle}>Title *</label>
        <input type="text" value={title} required
          onChange={(e) => onChange({ title: e.target.value })}
          style={inputStyle} />
      </div>

      {/* Description */}
      <div>
        <label style={labelStyle}>Description</label>
        <textarea value={description}
          onChange={(e) => onChange({ description: e.target.value })}
          style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }} />
      </div>

      {/* Type + Priority */}
      <div style={{ display: 'flex', gap: '14px' }}>
        <div style={{ flex: 1 }}>
          <label style={labelStyle}>Type</label>
          <select value={type} onChange={(e) => onChange({ type: e.target.value })} style={inputStyle}>
            <option value="TASK">Task</option>
            <option value="BUG">Bug</option>
            <option value="STORY">Story</option>
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label style={labelStyle}>Priority</label>
          <select value={priority} onChange={(e) => onChange({ priority: e.target.value })} style={inputStyle}>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="CRITICAL">Critical</option>
          </select>
        </div>
      </div>

      {/* status dropdown — disabled for Stories (status is derived) */}
      <div>
        <label style={labelStyle}>
          Status
          {isStory && (
            <span style={{ fontWeight: 400, color: '#0747a6', marginLeft: '6px', fontSize: '11px' }}>
              (auto-derived from children)
            </span>
          )}
        </label>
        <select
          value={selectedColumnId}
          onChange={(e) => onChange({ selectedColumnId: e.target.value })}
          disabled={isStory}
          style={{ ...inputStyle, background: isStory ? '#f4f5f7' : 'white', cursor: isStory ? 'not-allowed' : 'pointer' }}
        >
          {columns.map((col) => (
            <option key={col.id} value={col.id}>{col.name}</option>
          ))}
        </select>
        {isStory && (
          <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#6b778c' }}>
            Move children to update this story's status.
          </p>
        )}
      </div>

      {/* Assignee + Due date */}
      <div style={{ display: 'flex', gap: '14px' }}>
        <div style={{ flex: 1 }}>
          <label style={labelStyle}>Assignee</label>
          <select value={assigneeId} onChange={(e) => onChange({ assigneeId: e.target.value })} style={inputStyle}>
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.user.id}>
                {m.user.name || m.user.email}
              </option>
            ))}
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <label style={labelStyle}>Due Date</label>
          <input type="date" value={dueDate}
            onChange={(e) => onChange({ dueDate: e.target.value })}
            style={inputStyle} />
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
        <button type="button" onClick={onClose}
          style={{ padding: '8px 16px', cursor: 'pointer', border: '1px solid #dfe1e6', borderRadius: '4px' }}>
          Close
        </button>
        {!readOnly && (
          <button type="submit" disabled={saving || deleting}
            style={{ padding: '8px 16px', cursor: 'pointer', background: '#0052cc', color: 'white', border: 'none', borderRadius: '4px' }}>
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        )}
      </div>
    </div>
  );
}