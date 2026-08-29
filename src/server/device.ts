import { prisma } from "./prisma";

/** Resolve an anonymous user by device id, creating them on first sight. */
export async function getOrCreateUser(deviceId: string) {
  const normalized = deviceId.trim();
  if (!normalized) throw new Error("Missing device id");

  const existing = await prisma.anonymousUser.findUnique({
    where: { deviceId: normalized },
  });
  if (existing) return existing;

  return prisma.anonymousUser.create({ data: { deviceId: normalized } });
}