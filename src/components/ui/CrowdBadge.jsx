import React from 'react';
import { CROWD_COLORS } from '@/data/mockOffices';
import { useLanguage } from '@/context/LanguageContext';

export default function CrowdBadge({ level, size = 'sm', pulse = false }) {
  const config = CROWD_COLORS[level] || CROWD_COLORS.low;
  const sizes = {
    xs: 'px-2 py-0.5 text-xs',
    sm: 'px-2.5 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  const dotColors = {
    low: 'bg-emerald-500',
    moderate: 'bg-amber-500',
    heavy: 'bg-red-500',
    offline: 'bg-gray-400',
  };

  const { t } = useLanguage();

  if (!level || level === 'null' || level === 'offline') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-inter font-medium border ${sizes[size]}`}
        style={{ backgroundColor: '#f3f4f6', color: '#6b7280', borderColor: '#d1d5db' }}
        role="status"
        aria-label="Crowd level: Offline"
      >
        <span className={`w-1.5 h-1.5 rounded-full ${dotColors.offline}`} />
        N/A
      </span>
    );
  }

  const translated = t(`crowd.${level}`);
  const displayLabel = translated !== `crowd.${level}` ? translated : (level ? level.charAt(0).toUpperCase() + level.slice(1) : '');

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-inter font-medium border ${sizes[size]}`}
      style={{ backgroundColor: config.light, color: config.text, borderColor: config.bg + '40' }}
      role="status"
      aria-label={`Crowd level: ${displayLabel}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dotColors[level]} ${pulse ? (level === 'heavy' ? 'pulse-red' : level === 'low' ? 'pulse-green' : '') : ''}`}
      />
      {displayLabel}
    </span>
  );
}