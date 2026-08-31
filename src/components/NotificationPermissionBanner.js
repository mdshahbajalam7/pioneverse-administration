'use client';

import { Bell, X, BellOff } from 'lucide-react';

export default function NotificationPermissionBanner({ registering, onEnable, onDismiss }) {
  return (
    <div className="mx-4 mt-4 mb-0 flex items-center gap-3 px-4 py-3 bg-green-50 border border-green-200 rounded-xl shadow-sm">
      <div className="w-8 h-8 flex-shrink-0 bg-green-100 border border-green-200 rounded-lg flex items-center justify-center">
        <Bell className="w-4 h-4 text-green-700" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-green-900 leading-tight">
          Enable push notifications
        </p>
        <p className="text-xs text-green-700/80 mt-0.5">
          Get reminders and escalation alerts even when the tab is closed.
        </p>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <button
          onClick={onEnable}
          disabled={registering}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-lg transition-all disabled:opacity-60"
        >
          {registering ? (
            <>
              <svg className="animate-spin w-3.5 h-3.5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
              Enabling…
            </>
          ) : (
            'Enable'
          )}
        </button>

        <button
          onClick={onDismiss}
          className="p-1.5 text-green-600 hover:text-green-800 hover:bg-green-100 rounded-lg transition-all"
          title="Dismiss for 7 days"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
