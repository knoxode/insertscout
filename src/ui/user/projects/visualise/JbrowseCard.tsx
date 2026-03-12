'use client'

import { useEffect, useState, } from 'react'
import dynamic from 'next/dynamic'
import { createViewState } from '@jbrowse/react-app2'
import type { Config } from './types'

const JBrowseApp = dynamic(
  () => import('@jbrowse/react-app2').then(m => m.JBrowseApp),
  { ssr: false }
)

type Props = {
  config: Config
  initialLoc: string
  height?: number
  variant: 'light' | 'dark'
}

const lightTheme = {
  palette: {
    mode: 'light',
    primary: { main: '#2563eb' },
    secondary: { main: '#7c3aed' },
    background: { default: '#ffffff', paper: '#f9fafb' },
    text: { primary: '#111827', secondary: '#6b7280' },
  },
  typography: { fontFamily: 'Inter, sans-serif' },
}

const darkTheme = {
  palette: {
    mode: 'dark',
    primary: { main: '#8b5cf6' },
    background: { default: '#171717', paper: '#171717' },
    text: { primary: '#f5f5f5', secondary: '#a3a3a3' },
  },
  typography: { fontFamily: 'Inter, sans-serif' },
}

export default function JBrowseCard({
  config,
  initialLoc,
  height = 1000,
  variant = 'dark',
}: Props) {
  const theme = variant === 'dark' ? darkTheme : lightTheme

  const [viewState, setViewState] = useState<any>()
  const [error, setError] = useState<unknown>()

  const assemblyName = config?.assemblies?.[0]?.name
  const alignmentTrackId = config?.tracks?.[0]?.trackId

  useEffect(() => {
    if (!config) return

      ; (async () => {
        try {
          const state = createViewState({
            config: {
              ...config,
              configuration: {
                ...config.configuration,
                theme,
              },
            },
          })

          setViewState(state)

          const pluginManager = state.pluginManager

          await pluginManager.evaluateAsyncExtensionPoint(
            'LaunchView-LinearGenomeView',
            {
              assembly: assemblyName,
              tracks: alignmentTrackId ? [alignmentTrackId] : [],
              loc: initialLoc,
              session: state.session,
            },
          )

          const view = state.session.views[0]

          if (view?.tracks?.length) {
            view.tracks.forEach((track: any) => {
              track.displays?.forEach((display: any) => {
                if (
                  display.type === 'LinearAlignmentsDisplay' &&
                  typeof display.setShowCoveragePlot === 'function'
                ) {
                  display.setShowCoveragePlot(false)
                }
              })
            })
          }

        } catch (e) {
          console.error(e)
          setError(e)
        }
      })()
  }, [config, theme, assemblyName, alignmentTrackId])

  if (!viewState) return null

  return (
    <div
      style={{
        width: '100%',
        height,
        borderRadius: 12,
        overflow: 'hidden',
        border:
          variant === 'dark'
            ? '1px solid #334155'
            : '1px solid #e5e7eb',
        background:
          variant === 'dark'
            ? '#0f172a'
            : '#ffffff',
      }}
    >
      {error ? (
        <div style={{ color: 'red', padding: 8 }}>{`${error}`}</div>
      ) : null}
      <JBrowseApp viewState={viewState} />
    </div>
  )
}
