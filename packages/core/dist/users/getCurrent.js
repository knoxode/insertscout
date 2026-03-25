import { getCurrentUserDB } from "@insertscout/db/operations/users";
export async function getCurrentUserCore(userId) {
    const u = await getCurrentUserDB(userId);
    return {
        ...u,
        image: u.image ?? null,
    };
}
