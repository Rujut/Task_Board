import {useState,useEffect} from 'react';
import {fetchWithAuth} from '../utils/fetchWithAuth';
import IssueModal from './IssueModal';

interface MyTask {
  id: string;
  title: string;
  type: string;
  priority: string;
  status: string;
  dueDate: string | null;
  columnId: string;
  parentId: string | null;
  description: string | null;
  assigneeId: string | null;
  reporter?: { id: string; name: string; email: string };
  column: { id: string; name: string };
}

const PRIORITY_DOT: Record<string, string> = {
  CRITICAL: '#dc2626',
  HIGH:     '#f59e0b',
  MEDIUM:   '#94a3b8',
  LOW:      '#86efac',
};

const TYPE_BADGE: Record<string, { bg: string; color: string; icon: string }> = {
  STORY: { bg: '#ede9fe', color: '#6d28d9', icon: '📖' },
  TASK:  { bg: '#dcfce7', color: '#15803d', icon: '✔'  },
  BUG:   { bg: '#fee2e2', color: '#dc2626', icon: '🐛' },
};

const STATUS_BADGE: Record<string, { bg: string; color: string }> = {
  OPEN:        { bg: '#f1f5f9', color: '#64748b' },
  TO_DO:       { bg: '#f1f5f9', color: '#64748b' },
  IN_PROGRESS: { bg: '#fef3c7', color: '#b45309' },
  IN_REVIEW:   { bg: '#e0f2fe', color: '#0369a1' },
  REVIEW:      { bg: '#e0f2fe', color: '#0369a1' },
  DONE:        { bg: '#dcfce7', color: '#15803d' },
};

export default function MyTasks({
  projectId,
  boardId,
}: {
  projectId: string;
  boardId: string | null;
}) {
  const [tasks, setTasks]               = useState<MyTask[]>([]);
  const [loading, setLoading]           = useState(true);
  const [selectedTask, setSelectedTask] = useState<MyTask | null>(null);
  const [activeFilter, setActiveFilter] = useState<string>('ALL');

  useEffect(() => { fetchTasks(); }, [projectId]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetchWithAuth(`/api/issues/my-tasks?projectId=${projectId}`);
      if (res.ok) setTasks(await res.json());
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const columnNames = Array.from(new Set(tasks.map((t) => t.column.name)));

  const filtered = activeFilter === 'ALL'
    ? tasks
    : tasks.filter((t) => t.column.name === activeFilter);

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8', fontSize: '14px' }}>
        Loading your tasks…
      </div>
    );
  }

  return (
    <div>
      {/* Filter tabs:all + one per board column */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {(['ALL', ...columnNames]).map((col) => {
          const count  = col === 'ALL' ? tasks.length : tasks.filter(t => t.column.name === col).length;
          const active = activeFilter === col;
          return (
            <button
              key={col}
              type="button"
              onClick={() => setActiveFilter(col)}
              style={{
                padding: '5px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: 600,
                cursor: 'pointer', border: 'none', transition: 'all 0.15s',
                background: active ? '#6d28d9' : '#f1f5f9',
                color: active ? 'white' : '#64748b',
              }}
            >
              {col}
              <span style={{
                marginLeft: '5px', fontSize: '10px',
                background: active ? 'rgba(255,255,255,0.25)' : '#e2e8f0',
                color: active ? 'white' : '#94a3b8',
                padding: '1px 5px', borderRadius: '10px',
              }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Task list */}
      {filtered.length === 0 ? (
        <div style={{
          padding: '40px', textAlign: 'center',
          background: '#f8fafc', borderRadius: '12px',
          border: '1px dashed #e2e8f0', color: '#94a3b8', fontSize: '14px',
        }}>
          {activeFilter === 'ALL'
            ? '🎉 No tasks assigned to you in this project.'
            : `No tasks in ${activeFilter}.`}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {filtered.map((task) => {
            const typeBadge   = TYPE_BADGE[task.type]     ?? TYPE_BADGE.TASK;
            const statusBadge = STATUS_BADGE[task.status] ?? STATUS_BADGE.OPEN;
            const dot         = PRIORITY_DOT[task.priority] ?? PRIORITY_DOT.MEDIUM;
            const due         = task.dueDate ? new Date(task.dueDate) : null;
            const overdue     = due ? due < new Date() && task.status !== 'DONE' : false;

            return (
              <div
                key={task.id}
                onClick={() => setSelectedTask(task)}
                style={{
                  background: 'white', borderRadius: '10px',
                  padding: '12px 16px', cursor: 'pointer',
                  border: '1px solid #f1f5f9',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                  transition: 'box-shadow 0.15s, transform 0.1s',
                  display: 'flex', alignItems: 'center', gap: '12px',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.08)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: dot, flexShrink: 0 }} />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: 0, fontSize: '13px', fontWeight: 600, color: '#1e293b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {task.title}
                  </p>
                </div>

                <span style={{ fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '20px', background: typeBadge.bg, color: typeBadge.color, whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {typeBadge.icon} {task.type}
                </span>

                <span style={{ fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '20px', background: statusBadge.bg, color: statusBadge.color, whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {task.status.replace(/_/g, ' ')}
                </span>

                {due && (
                  <span style={{ fontSize: '11px', fontWeight: 500, flexShrink: 0, color: overdue ? '#dc2626' : '#64748b' }}>
                    {overdue ? '⚠ ' : '📅 '}
                    {due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {selectedTask && boardId && (
        <IssueModal
          issue={selectedTask as any}
          projectId={projectId}
          boardId={boardId}
          onClose={() => setSelectedTask(null)}
          onUpdate={() => { setSelectedTask(null); fetchTasks(); }}
        />
      )}
    </div>
  );
}