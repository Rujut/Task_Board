import React from 'react';

// ── Style maps ─────────────────────────────────────────────────────────────

export const TYPE_STYLES: Record<string, { bg: string; color: string; label: string }> = {
  STORY: { bg: '#e6f0ff', color: '#0747a6', label: '📖 Story' },
  TASK:  { bg: '#e3f9e5', color: '#1e7e34', label: '✔ Task'  },
  BUG:   { bg: '#ffebe6', color: '#bf2600', label: '🐛 Bug'  },
};

export const PRIORITY_STYLES: Record<string, { bg: string; color: string }> = {
  CRITICAL: { bg: '#ffebe6', color: '#bf2600' },
  HIGH:     { bg: '#fff0cc', color: '#974f0c' },
  MEDIUM:   { bg: '#e3e4e6', color: '#172b4d' },
  LOW:      { bg: '#e3f9e5', color: '#1e7e34' },
};

// ── Helpers ────────────────────────────────────────────────────────────────

export function formatDueDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const d = new Date(raw);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdue = d < today;
  const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return overdue ? `⚠ ${label}` : `📅 ${label}`;
}

// ── Component ──────────────────────────────────────────────────────────────

interface IssueCardProps {
  issue: any;
  onDragStart: (e: React.DragEvent, issue: any) => void;
  onClick: (issue: any) => void;
}

export default function IssueCard({ issue, onDragStart, onClick }: IssueCardProps) {
  const isStory   = issue.type === 'STORY';
  const typeStyle = TYPE_STYLES[issue.type]     ?? TYPE_STYLES.TASK;
  const priStyle  = PRIORITY_STYLES[issue.priority] ?? PRIORITY_STYLES.MEDIUM;
  const dueLabel  = formatDueDate(issue.dueDate);
  const isOverdue = dueLabel?.startsWith('⚠');

  return (
    <div
      draggable={!isStory}
      onDragStart={(e) => onDragStart(e, issue)}
      onClick={() => onClick(issue)}
      style={{
        background: 'white',
        padding: '10px',
        margin: '8px 0',
        borderRadius: '4px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.15)',
        cursor: isStory ? 'pointer' : 'grab',
        borderLeft: `4px solid ${typeStyle.color}`,
      }}
    >
      {/* Title row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
        <strong style={{ fontSize: '13px', flex: 1, lineHeight: '1.3' }}>{issue.title}</strong>
        {isStory && (
          <span title="Stories cannot be dragged — status is derived from children"
            style={{ fontSize: '10px', color: '#0747a6', whiteSpace: 'nowrap' }}>
            🔒 story
          </span>
        )}
      </div>

      {/* Child progress for stories */}
      {isStory && issue.children && issue.children.length > 0 && (
        <div style={{ fontSize: '11px', color: '#6b778c', marginTop: '4px' }}>
          {issue.children.filter((c: any) => c.status === 'DONE').length}
          /{issue.children.length} children done
        </div>
      )}

      {/* Badges row */}
      <div style={{ display: 'flex', gap: '5px', marginTop: '7px', flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: '10px', padding: '1px 5px', borderRadius: '3px', background: typeStyle.bg, color: typeStyle.color }}>
          {typeStyle.label}
        </span>
        <span style={{ fontSize: '10px', padding: '1px 5px', borderRadius: '3px', background: priStyle.bg, color: priStyle.color }}>
          {issue.priority}
        </span>
        {issue.assignee && (
          <span style={{ fontSize: '10px', color: '#6b778c' }}>
            👤 {issue.assignee.name || issue.assignee.email}
          </span>
        )}
        {dueLabel && (
          <span style={{ fontSize: '10px', color: isOverdue ? '#bf2600' : '#6b778c', marginLeft: 'auto' }}>
            {dueLabel}
          </span>
        )}
      </div>
    </div>
  );
}