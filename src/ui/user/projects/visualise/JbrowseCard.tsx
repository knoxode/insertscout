'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { createViewState } from '@jbrowse/react-app2';
import type { Config } from './types';

const JBrowseApp = dynamic(
  () => import('@jbrowse/react-app2').then(m => m.JBrowseApp),
  { ssr: false }
);

type Props = {
  config: Config;
  height?: number;
  variant: "light" | "dark";
};

const lightTheme = {
  palette: {
    mode: 'light',
    primary: { main: '#2563eb' },
    secondary: { main: '#7c3aed' },
    background: {
      default: '#ffffff',
      paper: '#f9fafb',
    },
    text: {
      primary: '#111827',
      secondary: '#6b7280',
    },
  },
  typography: {
    fontFamily: 'Inter, sans-serif',
  },
};

const darkTheme = {
  palette: {
    mode: 'dark',
    primary: {
      main: '#8b5cf6', // your purple accent
    },
    background: {
      default: '#171717', // neutral-900
      paper: '#171717',
    },
    text: {
      primary: '#f5f5f5',
      secondary: '#a3a3a3',
    },
  },
  typography: {
    fontFamily: 'Inter, sans-serif',
  },
};

export default function JBrowseCard({
  config,
  height = 600,
  variant = 'light',
}: Props) {
  const theme = variant === 'dark' ? darkTheme : lightTheme;

  const viewState = useMemo(() => {
    if (!config) return null;

    try {
      return createViewState({
        config: {
          ...config,
          configuration: {
            ...config.configuration,
            theme,
          },
        },
      });
    } catch (err) {
      console.error('createViewState failed:', err);
      return null;
    }
  }, [config, theme]);
  return (
    <div
      style={{
        width: '100%',
        height,
        borderRadius: 12,
        overflow: 'hidden',
        border: variant === 'dark'
          ? '1px solid #334155'
          : '1px solid #e5e7eb',
        background: variant === 'dark'
          ? '#0f172a'
          : '#ffffff',
      }}
    >
      {viewState && <JBrowseApp viewState={viewState} />}
    </div>
  );
}
