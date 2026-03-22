import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchWithAuth } from '../utils/fetchWithAuth';

// ── Types ──────────────────────────────────────────────────────────────────

interface Notification {
  id: string;
  message: string;
  read: boolean;
  createdAt: string;
}

// ── Constants ──────────────────────────────────────────────────────────────

const POLL_INTERVAL_MS = 15_000;

// ── Helpers ────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff  = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 1)   return 'just now';
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

function notifIcon(message: string): string {
  if (message.toLowerCase().includes('assigned'))  return '👤';
  if (message.toLowerCase().includes('comment'))   return '💬';
  if (message.toLowerCase().includes('mentioned')) return '@';
  if (message.toLowerCase().includes('status'))    return '🔄';
  return '🔔';
}

// ── Component ──────────────────────────────────────────────────────────────

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen]                   = useState(false);
  const [loading, setLoading]             = useState(false);
  const panelRef  = useRef<HTMLDivElement>(null);
  const pollTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  // ── Fetch ──────────────────────────────────────────────────────────────────

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetchWithAuth('/api/notifications');
      if (res.ok) {
        const data: Notification[] = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Notification fetch error:', err);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    pollTimer.current = setInterval(fetchNotifications, POLL_INTERVAL_MS);
    return () => {
      if (pollTimer.current) clearInterval(pollTimer.current);
    };
  }, [fetchNotifications]);

  // Close on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  // ── Actions ────────────────────────────────────────────────────────────────

  const markAsRead = async (id: string) => {
    // Optimistic update — UI responds immediately, no waiting for server
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    try {
      await fetchWithAuth(`/api/notifications/${id}/read`, { method: 'PATCH' });
    } catch (err) {
      console.error(err);
      // Revert on failure
      fetchNotifications();
    }
  };

  const markAllAsRead = async () => {
    setLoading(true);
    // Optimistic update
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await fetchWithAuth('/api/notifications/read-all', { method: 'PATCH' });
    } catch (err) {
      console.error(err);
      fetchNotifications();
    } finally {
      setLoading(false);
    }
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div ref={panelRef} style={{ position: 'relative', display: 'inline-block' }}>

      {/* Bell button */}
      <button
        onClick={() => setOpen((v) => !v)}
        title="Notifications"
        style={{
          position: 'relative',
          background: open ? '#e6f0ff' : 'none',
          border: 'none',
          borderRadius: '50%',
          width: '36px',
          height: '36px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '18px',
          transition: 'background 0.15s',
        }}
        onMouseEnter={(e) => { if (!open) e.currentTarget.style.background = '#f4f5f7'; }}
        onMouseLeave={(e) => { if (!open) e.currentTarget.style.background = 'none'; }}
      >
        🔔
        {/* Unread badge */}
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '2px',
            right: '2px',
            background: '#ff4d4f',
            color: 'white',
            fontSize: '9px',
            fontWeight: 700,
            borderRadius: '10px',
            minWidth: '16px',
            height: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 3px',
            lineHeight: 1,
            border: '1.5px solid white',
          }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <div style={{
          position: 'absolute',
          top: '44px',
          right: 0,
          width: '360px',
          maxHeight: '480px',
          background: 'white',
          borderRadius: '8px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
          border: '1px solid #dfe1e6',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 2000,
          overflow: 'hidden',
          animation: 'notifSlideIn 0.15s ease',
        }}>
          <style>{`
            @keyframes notifSlideIn {
              from { opacity: 0; transform: translateY(-6px); }
              to   { opacity: 1; transform: translateY(0); }
            }
          `}</style>

          {/* Panel header */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '14px 16px',
            borderBottom: '1px solid #f0f0f0',
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontWeight: 700, fontSize: '14px', color: '#172b4d' }}>
                Notifications
              </span>
              {unreadCount > 0 && (
                <span style={{
                  background: '#ff4d4f', color: 'white',
                  fontSize: '10px', fontWeight: 700,
                  borderRadius: '10px', padding: '1px 6px',
                }}>
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                disabled={loading}
                style={{
                  fontSize: '11px', color: '#0052cc',
                  background: 'none', border: 'none',
                  cursor: 'pointer', fontWeight: 600,
                  padding: '2px 6px', borderRadius: '4px',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#e6f0ff')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
              >
                {loading ? 'Marking…' : 'Mark all read'}
              </button>
            )}
          </div>

          {/* Notification list */}
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {notifications.length === 0 ? (
              <div style={{
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                padding: '40px 16px', gap: '8px',
              }}>
                <span style={{ fontSize: '32px' }}>🎉</span>
                <p style={{ fontSize: '13px', color: '#6b778c', margin: 0 }}>
                  You're all caught up!
                </p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => { if (!notif.read) markAsRead(notif.id); }}
                  style={{
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'flex-start',
                    padding: '12px 16px',
                    background: notif.read ? 'white' : '#f0f7ff',
                    borderBottom: '1px solid #f0f0f0',
                    cursor: notif.read ? 'default' : 'pointer',
                    transition: 'background 0.1s',
                  }}
                  onMouseEnter={(e) => {
                    if (!notif.read) e.currentTarget.style.background = '#dbeeff';
                  }}
                  onMouseLeave={(e) => {
                    if (!notif.read) e.currentTarget.style.background = '#f0f7ff';
                  }}
                >
                  {/* Icon circle */}
                  <div style={{
                    width: '32px', height: '32px',
                    borderRadius: '50%',
                    background: notif.read ? '#f4f5f7' : '#e6f0ff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: notif.message.toLowerCase().includes('mentioned') ? '12px' : '15px',
                    fontWeight: 700,
                    flexShrink: 0,
                    color: '#0052cc',
                  }}>
                    {notifIcon(notif.message)}
                  </div>

                  {/* Text */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{
                      margin: '0 0 3px',
                      fontSize: '12px',
                      color: notif.read ? '#5e6c84' : '#172b4d',
                      lineHeight: '1.4',
                      fontWeight: notif.read ? 400 : 500,
                      wordBreak: 'break-word',
                    }}>
                      {notif.message}
                    </p>
                    <span style={{ fontSize: '10px', color: '#97a0af' }}>
                      {timeAgo(notif.createdAt)}
                    </span>
                  </div>

                  {/* Unread blue dot */}
                  {!notif.read && (
                    <div style={{
                      width: '8px', height: '8px',
                      borderRadius: '50%', background: '#0052cc',
                      flexShrink: 0, marginTop: '4px',
                    }} />
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div style={{
              padding: '8px 16px',
              borderTop: '1px solid #f0f0f0',
              flexShrink: 0,
              textAlign: 'center',
            }}>
              <span style={{ fontSize: '11px', color: '#97a0af' }}>
                {notifications.length} notification{notifications.length !== 1 ? 's' : ''} total
                {' · '}refreshes every 15s
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}