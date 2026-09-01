import { exit } from "node:process";

const { jobQueue } = await import("@insertscout/queue");

const job = await jobQueue.getJob(
  "index-annotation-744560d1-77d1-4a84-860b-b3251b663fab",
);

console.log(await job?.getState());

await job?.remove();

exit();
