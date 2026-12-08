# Background effects

The public, auth and onboarding shells use two decorative backgrounds. They are
visual only and must not carry information.

## Constellation

- Component: `apps/web/src/components/ui/constellation.tsx`.
- Source: a community shadcn.io-style `ConstellationBackground` snippet that
  appears verbatim in several public repositories (for example
  `silensses-maker/front_BES` and `xMargi/Simulador-De-Emprestimos`). It is not
  the current shadcn.io Pro WebGL2 constellation.
- The project decision is to keep the existing look; see the closed review in
  #30.
- The upstream author/licence is not recorded in the snippet, so do not assume
  a licence for redistribution. Re-check the upstream source before publishing
  the component as a standalone package.

## Aurora

- Component: `apps/web/src/components/Aurora.tsx`.
- Source: React Bits, <https://reactbits.dev/backgrounds/aurora> (OGL shader).
- Check the upstream React Bits licence before redistributing the component as a
  standalone package.

## Reduced motion

Both components honour `prefers-reduced-motion: reduce`:

- the constellation draws one still frame and stops the animation loop;
- Aurora renders one still shader frame and stops the loop;
- both pause on `visibilitychange` and restart when the page is visible again;
- changing the OS preference at runtime starts or stops the loop.

The still frames keep the same colours and composition, so turning motion off
does not change the visual identity.

## Adding a background

Keep decorative motion in a client component, make it `pointer-events-none`,
and do not put interactive content above the canvas unless the z-index and
focus order are deliberate. Prefer CSS transitions for small effects; reserve a
canvas/WebGL background for the public shell.
