import { NextRequest } from "next/server"
import fs from "fs"
import { stat } from "fs/promises"
import storageProvider from "@/lib/storage"
import { auth } from "@/lib/authentication/auth"
import { db } from "@/lib/db"
import { projects, jobRuns, artifacts, jobs } from "@/db"
import { eq } from "drizzle-orm"

export const dynamic = "force-dynamic"

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ key: string[] }> }
) {
  const { key } = await context.params

  console.log("---- STORAGE REQUEST ----")
  console.log("key segments:", key)

  if (!key || key.length === 0) {
    return new Response("Bad request", { status: 400 })
  }

  const storedPath = key.join("/").replace(/^\/+/, "")
  console.log("storedPath:", storedPath)

  // 🔐 Authenticate
  const session = await auth.api.getSession({
    headers: req.headers,
  })

  if (!session?.user) {
    console.log("❌ Unauthorized")
    return new Response("Unauthorized", { status: 401 })
  }

  /**
   * ARTIFACT STORAGE
   * artifacts/<project>/<run>/<entity>/<file>
   */
  if (storedPath.startsWith("artifacts/")) {
    const result = await db
      .select({
        artifactPath: artifacts.path,
        projectOwnerId: projects.userId,
      })
      .from(artifacts)
      .innerJoin(jobRuns, eq(artifacts.jobRunId, jobRuns.id))
      .innerJoin(jobs, eq(jobRuns.jobId, jobs.id))
      .innerJoin(projects, eq(jobs.projectId, projects.id))
      .where(eq(artifacts.path, storedPath))
      .limit(1)

    if (result.length === 0) {
      console.log("❌ No artifact matched path")
      return new Response("Not found", { status: 404 })
    }

    if (result[0].projectOwnerId !== session.user.id) {
      console.log("❌ Forbidden access attempt")
      return new Response("Forbidden", { status: 403 })
    }
  }

  /**
   * REFERENCE ANNOTATIONS
   * reference_annotations/<owner>/<annotationId>/<file>
   *
   * These are not artifacts so we skip the DB artifact lookup.
   */
  else if (storedPath.startsWith("reference_annotations/")) {
    console.log("📚 Serving reference annotation")
    // optionally validate owner segment if desired
  }
  else if (storedPath.startsWith("combined_references/")) {
    console.log("📚 Serving Combined Reference")
  }

  else {
    console.log("❌ Unknown storage namespace")
    return new Response("Not found", { status: 404 })
  }

  // 📁 Resolve file
  const absolute = await storageProvider.materializeToLocalPath(storedPath)
  const fileStat = await stat(absolute)
  const fileSize = fileStat.size

  const range = req.headers.get("range")

  // 📦 Full stream
  if (!range) {
    console.log("Serving full file")
    const stream = fs.createReadStream(absolute)

    return new Response(stream as any, {
      status: 200,
      headers: {
        "Content-Length": fileSize.toString(),
        "Accept-Ranges": "bytes",
      },
    })
  }

  // 📦 Range request
  const match = range.match(/bytes=(\d*)-(\d*)/)
  if (!match) {
    return new Response("Invalid Range", { status: 416 })
  }

  const start = match[1] ? parseInt(match[1], 10) : 0
  const end = match[2] ? parseInt(match[2], 10) : fileSize - 1

  if (start >= fileSize) {
    return new Response("Range Not Satisfiable", {
      status: 416,
      headers: {
        "Content-Range": `bytes */${fileSize}`,
      },
    })
  }

  const safeEnd = Math.min(end, fileSize - 1)
  const chunkSize = safeEnd - start + 1

  const stream = fs.createReadStream(absolute, { start, end: safeEnd })

  console.log(`Serving range ${start}-${safeEnd}`)

  return new Response(stream as any, {
    status: 206,
    headers: {
      "Content-Range": `bytes ${start}-${safeEnd}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize.toString(),
    },
  })
}
