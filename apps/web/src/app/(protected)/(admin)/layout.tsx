import { requireAdmin } from "@/lib/admin/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  // The shell's `main` is a flex column with a definite height. Making the
  // wrapper a flex item lets screens that fill the viewport (the log table)
  // size their scroll area; other admin pages simply overflow into `main`'s
  // scroll, as before.
  return <div className="flex min-h-0 flex-1 flex-col font-sans">{children}</div>;
}
