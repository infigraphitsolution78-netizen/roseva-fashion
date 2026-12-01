import { prisma } from "@/lib/prisma";
import { adminRoute } from "@/lib/admin-api";

export const GET = adminRoute("enquiries", async (req) => {
  const sp = req.nextUrl.searchParams;
  return prisma.contactEnquiry.findMany({
    where: sp.get("unread") === "1" ? { isRead: false } : {},
    orderBy: { createdAt: "desc" },
    take: 200,
  });
});
