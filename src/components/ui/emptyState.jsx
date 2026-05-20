import React from 'react';
import { motion } from 'framer-motion';

export default function EmptyState({
  icon = '🔍',
  title = 'Nothing here yet',
  description = 'No data available at the moment.',
  action,
  actionLabel = 'Try Again',
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
      role="status"
      aria-label={title}
    >
      <div className="text-5xl mb-4 float-animation" aria-hidden="true">{icon}</div>
      <h3 className="font-poppins font-semibold text-lg text-foreground mb-2">{title}</h3>
      <p className="font-inter text-sm text-muted-foreground max-w-xs mb-6">{description}</p>
      {action && (
        <button
          onClick={action}
          className="px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-inter font-medium text-sm hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {actionLabel}
        </button>
      )}
    </motion.div>
  );
}

export function ErrorState({ onRetry }) {
  return (
    <EmptyState
      icon="⚠️"
      title="Something went wrong"
      description="We couldn't load the data. Please check your connection and try again."
      action={onRetry}
      actionLabel="Retry"
    />
  );
}

export function OfflineState({ onRetry }) {
  return (
    <EmptyState
      icon="📡"
      title="You're offline"
      description="Queue-less BHARAT needs an internet connection to show real-time data."
      action={onRetry}
      actionLabel="Reconnect"
    />
  );
}