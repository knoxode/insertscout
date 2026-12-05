'use client'

import { useEffect, useState, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { createViewState } from '@jbrowse/react-app2'
import type { Config } from './types'
import type { InsertionLocus as CollapsedBreakpoint } from '@insertscout/core/analysis/insertion'

const JBrowseApp = dynamic(
  () => import('@jbrowse/react-app2').then(m => m.JBrowseApp),
  { ssr: false }
)

type Props = {
  config: Config
  allLoci?: CollapsedBreakpoint[]
  initialLoc: string
  height?: number
  variant: 'light' | 'dark'
}

const lightTheme = {
  palette: { mode: 'light' },
}

const darkTheme = {
  palette: {
    mode: 'dark',
    text: {
      primary: "#ffffff",
      secondary: "#ffffff",
    },
  },
}

export default function JBrowseCard({
  config,
  allLoci,
  initialLoc,
  height = 1000,
  variant = 'dark',
}: Props) {



  const theme = useMemo(
    () => (variant === 'dark' ? darkTheme : lightTheme),
    [variant]
  )

  const assemblyName = config?.assemblies?.[0]?.name

  // enforce track ordering
  const trackIds = useMemo(() => {
    const ids = config?.tracks?.map(t => t.trackId) ?? []
    const ordered: string[] = []

    if (ids.includes('annotation')) ordered.push('annotation')
    if (ids.includes('alignment')) ordered.push('alignment')

    return ordered
  }, [config])

  const [viewState, setViewState] = useState<any>()

  useEffect(() => {
    if (!config || !assemblyName) return

      ; (async () => {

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

        await state.pluginManager.evaluateAsyncExtensionPoint(
          'LaunchView-LinearGenomeView',
          {
            assembly: assemblyName,
            tracks: trackIds,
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

      })()

  }, [config, theme, assemblyName, trackIds, initialLoc])

  if (!viewState) return null

  return (
    <div
      style={{
        width: '100%',
        height,
        borderRadius: 12,
        overflow: 'hidden',
        border: variant === 'dark' ? '1px solid #334155' : '1px solid #e5e7eb',
        background: variant === 'dark' ? '#0f172a' : '#ffffff',
      }}
    >

      <div className="mb-4 rounded-lg border border-slate-700 bg-slate-900/60 p-4">

        <h3 className="text-xl font-semibold tracking-wide text-slate-200 mb-2">
          Detected insertion loci
        </h3>

        {allLoci && allLoci.length > 0 ? (
          <ul className="space-y-1 mb-3">
            {allLoci.map((locus) => (
              <li
                key={`${locus.chr}-${locus.position}-${locus.kind ?? "cassette"}`}
                className={
                  locus.kind === "backbone"
                    ? "font-mono text-amber-300"
                    : "font-mono text-green-400"
                }
              >
                {locus.chr}:{locus.position}{" "}
                <span className="text-slate-400">
                  ({locus.support} read{locus.support === 1 ? "" : "s"})
                </span>
                {locus.kind === "backbone" && (
                  <span className="ml-2 text-xs uppercase tracking-wide">
                    backbone
                  </span>
                )}
                {locus.confidence === "low" && (
                  <span className="ml-2 text-xs uppercase tracking-wide text-slate-500">
                    low-confidence
                  </span>
                )}
                {locus.rescued && (
                  <span
                    className="ml-2 text-xs uppercase tracking-wide text-sky-400"
                    title="Recovered by realigning a soft-clipped read flank"
                  >
                    recovered
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-amber-300 mb-3">
            No insertion loci were detected. The viewer is opening at the start
            of the reference.
          </p>
        )}

        {allLoci && allLoci.length > 0 ? (
          <p className="text-bs text-slate-400">
            Paste these coordinates into the search bar below to examine the
            detected insertions.
          </p>
        ) : null}

      </div>
      <JBrowseApp viewState={viewState} />
    </div>
  )
}
