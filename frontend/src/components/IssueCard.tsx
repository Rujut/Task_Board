import React from 'react';

export const TYPE_STYLES: Record<string, { bg: string; color: string; label: string; icon: string }> = {
  STORY: { bg: '#ede9fe', color: '#6d28d9', label: 'Story', icon: '📖' },
  TASK:  { bg: '#dcfce7', color: '#15803d', label: 'Task',  icon: '✔'  },
  BUG:   { bg: '#fee2e2', color: '#dc2626', label: 'Bug',   icon: '🐛' },
};

export const PRIORITY_STYLES: Record<string, { bg: string; color: string; dot: string }> = {
  CRITICAL: { bg: '#fee2e2', color: '#dc2626', dot: '#dc2626' },
  HIGH:     { bg: '#fef3c7', color: '#b45309', dot: '#f59e0b' },
  MEDIUM:   { bg: '#f1f5f9', color: '#475569', dot: '#94a3b8' },
  LOW:      { bg: '#f0fdf4', color: '#15803d', dot: '#86efac' },
};

export function formatDueDate(raw: string | null | undefined): { label: string; overdue: boolean } | null {
  if (!raw) return null;
  const d = new Date(raw);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const overdue = d < today;
  const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return { label, overdue };
}

interface IssueCardProps {
  issue: any;
  onDragStart: (e: React.DragEvent, issue: any) => void;
  onClick: (issue: any) => void;
}

export default function IssueCard({ issue, onDragStart, onClick }: IssueCardProps) {
  const isStory   = issue.type === 'STORY';
  const typeStyle = TYPE_STYLES[issue.type] ?? TYPE_STYLES.TASK;
  const priStyle  = PRIORITY_STYLES[issue.priority] ?? PRIORITY_STYLES.MEDIUM;
  const due       = formatDueDate(issue.dueDate);

  const doneCount = issue.children?.filter((c: any) => c.status === 'DONE').length ?? 0;
  const totalCount = issue.children?.length ?? 0;
  const progress = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div
      draggable={!isStory}
      onDragStart={(e) => onDragStart(e, issue)}
      onMouseDown={(e) => isStory && e.stopPropagation()}
      onClick={() => onClick(issue)}
      style={{
        background: 'white',
        padding: '12px 14px',
        margin: '0 0 8px 0',
        borderRadius: '8px',
        boxShadow: '0 1px 2px rgba(0,0,0,0.06), 0 2px 6px rgba(0,0,0,0.04)',
        cursor: isStory ? 'pointer' : 'grab',
        borderLeft: `3px solid ${typeStyle.color}`,
        transition: 'box-shadow 0.15s, transform 0.1s',
        userSelect: 'none',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.boxShadow = '0 1px 2px rgba(0,0,0,0.06), 0 2px 6px rgba(0,0,0,0.04)';
        (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
      }}
    >
      {/* Type chip + lock */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
        <span style={{
          fontSize: '10px', fontWeight: 600, padding: '2px 7px', borderRadius: '20px',
          background: typeStyle.bg, color: typeStyle.color, letterSpacing: '0.02em',
        }}>
          {typeStyle.icon} {typeStyle.label}
        </span>
        {isStory && (
          <span style={{ fontSize: '10px', color: '#94a3b8' }} title="Status derived from children">
            🔒
          </span>
        )}
      </div>

      {/* Title */}
      <p style={{
        margin: '0 0 8px 0', fontSize: '13px', fontWeight: 600,
        color: '#1e293b', lineHeight: '1.4',
      }}>
        {issue.title}
      </p>

      {/* Story progress bar */}
      {isStory && totalCount > 0 && (
        <div style={{ marginBottom: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
            <span style={{ fontSize: '10px', color: '#64748b' }}>Progress</span>
            <span style={{ fontSize: '10px', color: '#64748b' }}>{doneCount}/{totalCount}</span>
          </div>
          <div style={{ height: '4px', background: '#f1f5f9', borderRadius: '2px', overflow: 'hidden' }}>
            <div style={{
              height: '100%', width: `${progress}%`,
              background: progress === 100 ? '#22c55e' : '#6d28d9',
              borderRadius: '2px', transition: 'width 0.3s ease',
            }} />
          </div>
        </div>
      )}

      {/* Footer row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        {/* Priority dot */}
        <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
          <span style={{
            width: '7px', height: '7px', borderRadius: '50%',
            background: priStyle.dot, display: 'inline-block', flexShrink: 0,
          }} />
          <span style={{ fontSize: '10px', color: priStyle.color, fontWeight: 500 }}>
            {issue.priority}
          </span>
        </span>

        {/* Assignee avatar */}
        {issue.assignee && (
          <span
            title={issue.assignee.name || issue.assignee.email}
            style={{
              marginLeft: 'auto', width: '22px', height: '22px', borderRadius: '50%',
              background: '#6d28d9', color: 'white', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              fontSize: '9px', fontWeight: 700, flexShrink: 0,
            }}>
            {(issue.assignee.name || issue.assignee.email)[0].toUpperCase()}
          </span>
        )}

        {/* Due date */}
        {due && (
          <span style={{
            fontSize: '10px', fontWeight: 500,
            color: due.overdue ? '#dc2626' : '#64748b',
            marginLeft: issue.assignee ? '4px' : 'auto',
          }}>
            {due.overdue ? '⚠ ' : '📅 '}{due.label}
          </span>
        )}
      </div>
    </div>
  );
}