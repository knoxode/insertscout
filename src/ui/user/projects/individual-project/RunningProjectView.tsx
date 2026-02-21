import Link from "next/link";
import type { Project, User } from "@/src/ui/user/projects/individual-project/types";
import getSamplesForProject from "@/src/server-actions/queries/samples/getSamplesForProject";

type Props = {
  project: Project;
  user: User;
};

export default async function RunningProjectView({ project, user }: Props) {
  const samples = await getSamplesForProject(project.id, user.id);
  return (
    <section className="mt-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-white">Samples</h2>

        <Link
          href={`/projects/${project.id}/upload`}
          className="text-sm text-indigo-400 hover:text-indigo-300"
        >
          Upload sample
        </Link>
      </div>

      {samples.length === 0 ? (
        <div className="rounded-lg border border-neutral-800 bg-neutral-900/50 p-6 text-sm text-neutral-400">
          No samples uploaded yet.
        </div>
      ) : (
        <div className="rounded-lg border border-neutral-800">
          <table className="min-w-full text-sm">
            <thead className="bg-neutral-900">
              <tr className="text-left text-neutral-400">
                <th className="px-4 py-3 font-medium">Filename</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Size</th>
                <th className="px-4 py-3 font-medium">Uploaded</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-800">
              {samples.map((sample) => (
                <tr key={sample.id} className="hover:bg-neutral-900/40">
                  <td className="px-4 py-3 text-white">
                    {sample.originalFilename}
                  </td>

                  <td className="px-4 py-3 text-neutral-400">
                    {sample.status}
                  </td>

                  <td className="px-4 py-3 text-neutral-400">
                    {(sample.fileSizeBytes / 1024 / 1024).toFixed(2)} MB
                  </td>

                  <td className="px-4 py-3 text-neutral-500">
                    {new Date(sample.createdAt).toLocaleDateString()}
                  </td>

                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/projects/${project.id}/samples/${sample.id}`}
                      className="text-indigo-400 hover:text-indigo-300"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

