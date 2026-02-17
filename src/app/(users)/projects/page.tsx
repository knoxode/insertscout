async function ProjectOverview() {
  return (
    <>
      Overview
    </>
  )
}

export default function Page() {
  return (
    <section className="flex flex-1 flex-col overflow-y-auto p-4 text-white">
      <div className="border-b border-neutral-600 p-4 text-6xl">
        Welcome To Your Projects
      </div>

      <div className="flex p-4">
        <ProjectOverview />
      </div>
    </section>
  )
}
