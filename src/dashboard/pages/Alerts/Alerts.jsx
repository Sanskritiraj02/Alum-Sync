import { useContext } from "react";
import { UserContext } from "../../context/UserContext";

const Alerts = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead, loading } = useContext(UserContext);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="max-w-[800px] mx-auto px-3 sm:px-6 py-5 sm:py-6">
      <div className="flex items-start justify-between flex-wrap gap-2 mb-6">
        <div>
          <h1 className="font-sora text-xl sm:text-2xl font-bold text-text-main">Notifications</h1>
          <p className="text-sm text-text-muted mt-1">Stay updated on your network activity</p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="text-xs font-bold text-primary-violet hover:underline min-h-[40px] px-2"
          >
            Mark all as read ({unreadCount})
          </button>
        )}
      </div>

      {loading && (
        <div className="as-card p-10 text-center text-text-muted text-sm">Loading notifications...</div>
      )}

      {!loading && notifications?.length === 0 && (
        <div className="as-card p-10 text-center text-text-muted text-sm">
          You&apos;re all caught up — no notifications yet.
        </div>
      )}

      {!loading && notifications?.length > 0 && (
        <div className="as-card overflow-hidden">
          {notifications.map((n, i) => (
            <div
              key={n.id}
              onClick={() => markNotificationRead(n.id)}
              className={`flex items-start gap-3 px-3.5 sm:px-4 py-3.5 cursor-pointer transition-colors hover:bg-hover-bg ${
                i !== notifications.length - 1 ? "border-b border-border-subtle" : ""
              } ${!n.read ? "bg-accent" : ""}`}
            >
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-[11px] text-white flex-shrink-0"
                style={{ background: n.avatarColor }}
              >
                {n.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12.5px] sm:text-[13px] text-text-muted leading-relaxed break-words min-w-0">
                    <strong className="text-text-main">{n.name}</strong> {n.message}
                  </p>
                  {!n.read && (
                    <span className="w-2 h-2 rounded-full bg-primary-violet shrink-0 mt-1.5" aria-label="Unread" />
                  )}
                </div>
                <span className="text-[11px] text-text-muted mt-1 block">{n.time}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Alerts;
