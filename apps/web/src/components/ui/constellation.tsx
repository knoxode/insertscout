"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

/**
 * Constellation background.
 *
 * Based on a community shadcn.io-style `ConstellationBackground` snippet that
 * appears verbatim in several public repositories (for example
 * silensses-maker/front_BES and xMargi/Simulador-De-Emprestimos). This is not
 * the current shadcn.io Pro WebGL2 constellation. Keep the existing look; see
 * `docs/backgrounds.md` for source, attribution and motion notes.
 */

export interface ConstellationBackgroundProps {
  className?: string
  children?: React.ReactNode
  /** Number of nodes */
  count?: number
  /** Maximum distance for connections */
  connectionDistance?: number
  /** Node color */
  nodeColor?: string
  /** Line color */
  lineColor?: string
  /** Node size */
  nodeSize?: number
  /** Mouse repulsion radius */
  mouseRadius?: number
  /** Enable glow effect */
  glow?: boolean
}

interface Node {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
}

export function ConstellationBackground({
  className,
  children,
  count = 80,
  connectionDistance = 150,
  nodeColor = "rgba(136, 196, 255, 1)",
  lineColor = "rgba(136, 196, 255, 0.15)",
  nodeSize = 2,
  mouseRadius = 100,
  glow = true,
}: ConstellationBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const rect = container.getBoundingClientRect()
    let width = rect.width || window.innerWidth
    let height = rect.height || window.innerHeight
    canvas.width = width
    canvas.height = height

    let animationId = 0
    let running = false
    let mouseX = -1000
    let mouseY = -1000

    // Create nodes
    const createNode = (): Node => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      radius: Math.random() * nodeSize + nodeSize * 0.5,
    })

    const nodes: Node[] = Array.from({ length: count }, createNode)

    // Mouse handlers
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect()
      mouseX = e.clientX - rect.left
      mouseY = e.clientY - rect.top
    }

    const handleMouseLeave = () => {
      mouseX = -1000
      mouseY = -1000
    }

    container.addEventListener("mousemove", handleMouseMove)
    container.addEventListener("mouseleave", handleMouseLeave)

    // Resize handler. Hyprland workspace switches can fire ResizeObserver with
    // the same size (or with 0 while the window is unmapped). Setting
    // canvas.width/height clears the canvas, so only do it on a real change.
    const handleResize = () => {
      const rect = container.getBoundingClientRect()
      const nextWidth = rect.width
      const nextHeight = rect.height

      if (nextWidth <= 0 || nextHeight <= 0) return
      if (nextWidth === width && nextHeight === height) return

      width = nextWidth
      height = nextHeight
      canvas.width = width
      canvas.height = height

      // Resizing clears the canvas. In reduced-motion mode there is no next
      // animation frame to repaint it, so draw the still frame again.
      if (!running) redraw()
    }

    const ro = new ResizeObserver(handleResize)
    ro.observe(container)

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    )
    let reducedMotion = reducedMotionQuery.matches
    let redraw = () => {}

    // Draw the current node positions. Kept separate so reduced-motion users
    // get one still frame instead of a running animation loop.
    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      // Draw connections
      ctx.strokeStyle = lineColor
      ctx.lineWidth = 1
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i]!.x - nodes[j]!.x
          const dy = nodes[i]!.y - nodes[j]!.y
          const dist = Math.sqrt(dx * dx + dy * dy)

          if (dist < connectionDistance) {
            const opacity = 1 - dist / connectionDistance
            ctx.globalAlpha = opacity * 0.5
            ctx.beginPath()
            ctx.moveTo(nodes[i]!.x, nodes[i]!.y)
            ctx.lineTo(nodes[j]!.x, nodes[j]!.y)
            ctx.stroke()
          }
        }
      }

      // Draw nodes
      ctx.globalAlpha = 1
      for (const node of nodes) {
        // Glow
        if (glow) {
          const gradient = ctx.createRadialGradient(
            node.x,
            node.y,
            0,
            node.x,
            node.y,
            node.radius * 4,
          )
          gradient.addColorStop(0, nodeColor.replace("1)", "0.3)"))
          gradient.addColorStop(1, "transparent")
          ctx.fillStyle = gradient
          ctx.beginPath()
          ctx.arc(node.x, node.y, node.radius * 4, 0, Math.PI * 2)
          ctx.fill()
        }

        // Core
        ctx.fillStyle = nodeColor
        ctx.beginPath()
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    redraw = draw

    const updateNodes = () => {
      for (const node of nodes) {
        // Mouse repulsion
        if (mouseRadius > 0) {
          const dx = node.x - mouseX
          const dy = node.y - mouseY
          const dist = Math.sqrt(dx * dx + dy * dy)
          if (dist < mouseRadius && dist > 0) {
            const force = ((mouseRadius - dist) / mouseRadius) * 0.02
            node.vx += (dx / dist) * force
            node.vy += (dy / dist) * force
          }
        }

        // Apply velocity with damping
        node.x += node.vx
        node.y += node.vy
        node.vx *= 0.99
        node.vy *= 0.99

        // Add slight random movement
        node.vx += (Math.random() - 0.5) * 0.01
        node.vy += (Math.random() - 0.5) * 0.01

        // Bounce off edges
        if (node.x < 0 || node.x > width) {
          node.vx *= -1
          node.x = Math.max(0, Math.min(width, node.x))
        }
        if (node.y < 0 || node.y > height) {
          node.vy *= -1
          node.y = Math.max(0, Math.min(height, node.y))
        }
      }
    }

    const animate = () => {
      if (!running) return
      animationId = requestAnimationFrame(animate)
      updateNodes()
      draw()
    }

    const start = () => {
      if (reducedMotion) {
        draw()
        return
      }

      if (running) return
      running = true
      animationId = requestAnimationFrame(animate)
    }

    const stop = () => {
      running = false
      cancelAnimationFrame(animationId)
    }

    const handleVisibility = () => {
      if (document.hidden) stop()
      else start()
    }

    const handleReducedMotion = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches

      if (reducedMotion) {
        stop()
        draw()
        return
      }

      start()
    }

    // A Hyprland workspace switch can blur/occlude the window without resizing
    // it. Pause instead of letting the animation run unseen and then catch up.
    document.addEventListener("visibilitychange", handleVisibility)
    window.addEventListener("blur", stop)
    window.addEventListener("focus", start)
    reducedMotionQuery.addEventListener("change", handleReducedMotion)

    start()

    return () => {
      stop()
      document.removeEventListener("visibilitychange", handleVisibility)
      window.removeEventListener("blur", stop)
      window.removeEventListener("focus", start)
      reducedMotionQuery.removeEventListener("change", handleReducedMotion)
      container.removeEventListener("mousemove", handleMouseMove)
      container.removeEventListener("mouseleave", handleMouseLeave)
      ro.disconnect()
    }
  }, [count, connectionDistance, nodeColor, lineColor, nodeSize, mouseRadius, glow])

  return (
    <div
      ref={containerRef}
      className={cn("fixed inset-0 overflow-hidden bg-neutral-950", className)}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle radial gradient overlay */}
      <div className="constellation-glow pointer-events-none absolute inset-0 opacity-40" />

      {/* Vignette */}
      <div className="constellation-vignette pointer-events-none absolute inset-0" />

      {/* Content layer */}
      {children && <div className="relative z-10 h-full w-full">{children}</div>}
    </div>
  )
}

export default function ConstellationBackgroundDemo() {
  return <ConstellationBackground />
}
