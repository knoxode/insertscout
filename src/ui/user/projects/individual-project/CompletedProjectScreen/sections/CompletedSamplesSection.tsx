import { CompletedProjectDTO } from "server/queries/getCompletedProjectAggregate";
type Props = {
  data: CompletedProjectDTO;
}

export default async function CompletedSamplesSection({ data }: Props) {

  if (!data.jobs.length) {
    return <div>No completed samples.</div>;
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm">
      <table className="w-full text-sm">
        <thead className="bg-white/5 text-left text-white/80">
          <tr>
            <th className="p-3">Sample</th>
            <th className="p-3">Insertions</th>
            <th className="p-3">Top Locus</th>
            <th className="p-3">Support</th>
            <th className="p-3">Alignment</th>
          </tr>
        </thead>
        <tbody>
          {data.jobs.map((job) => {
            const topInsertion =
              job.summary.insertions
                .slice()
                .sort((a, b) => b.support - a.support)[0];

            return (
              <tr key={job.jobId} className="border-t border-white/10">
                <td className="p-3">
                  {job.sample.originalFilename ?? job.sample.id}
                </td>

                <td className="p-3">
                  {job.summary.insertionCount}
                </td>

                <td className="p-3">
                  {topInsertion
                    ? `${topInsertion.chr}:${topInsertion.position}`
                    : "—"}
                </td>

                <td className="p-3">
                  {topInsertion?.support ?? "—"}
                </td>

                <td className="p-3">
                  <a
                    href={`/api/artifacts/${job.alignment.bam.id}`}
                    className="text-blue-600 hover:underline"
                  >
                    BAM
                  </a>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
