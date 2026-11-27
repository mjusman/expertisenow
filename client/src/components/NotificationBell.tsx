import React, { useEffect, useRef, useState } from "react";
import { Bell, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const utils = trpc.useUtils();

  const { data: notifications = [] } = trpc.expertisenow.getNotifications.useQuery(undefined, {
    refetchInterval: 10000,
  });

  const markReadMutation = trpc.expertisenow.markNotificationRead.useMutation({
    onSuccess: () => {
      utils.expertisenow.getNotifications.invalidate();
    },
  });

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (!panelRef.current || !buttonRef.current) return;

      const clickedInsidePanel = panelRef.current.contains(event.target as Node);
      const clickedButton = buttonRef.current.contains(event.target as Node);

      if (!clickedInsidePanel && !clickedButton) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isOpen]);

  const unreadCount = notifications.filter((n: any) => n.isRead === 0).length;

  return (
    <div className="relative">
      <Button
        ref={buttonRef}
        variant="ghost"
        size="icon"
        aria-expanded={isOpen}
        aria-label="Notifications"
        onClick={() => setIsOpen(!isOpen)}
        className="relative rounded-xl w-10 h-10 text-slate-700 hover:bg-slate-100"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shadow-md animate-pulse">
            {unreadCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <div
          ref={panelRef}
          className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-in fade-in duration-200"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-600" />
              <span>Session Alerts & Notifications</span>
            </h4>
            <span className="text-[10px] bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded-md">
              {unreadCount} unread
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2.5">
            {notifications.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No notifications yet. You will be alerted 15 minutes before scheduled sessions.
              </div>
            ) : (
              notifications.map((n: any) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-xl border text-xs transition-all ${
                    n.isRead === 0
                      ? "bg-indigo-50/50 border-indigo-200 text-slate-900 shadow-sm"
                      : "bg-slate-50 border-slate-200/60 text-slate-600"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-bold text-slate-900">{n.title}</span>
                    {n.isRead === 0 && (
                      <button
                        type="button"
                        onClick={() => markReadMutation.mutate({ notificationId: n.id })}
                        className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                      >
                        <Check className="w-3 h-3" /> Mark read
                      </button>
                    )}
                  </div>
                  <p className="text-slate-600 leading-relaxed mb-1.5">{n.message}</p>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {new Date(n.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
