import { prisma } from "@/lib/prisma";
import { adminRoute, ok, fail, logActivity, readJson } from "@/lib/admin-api";
const ALLOWED = ["theme", "site", "shipping", "payment", "seo"];
export const GET = adminRoute("settings", async (_req, _s, ctx) => {
  const { group } = await ctx.params;
  if (!ALLOWED.includes(group)) return fail("Unknown settings group");
  const rows = await prisma.setting.findMany({ where: { group } });
  const out: Record<string, unknown> = {};
  for (const r of rows) out[r.key.replace(`${group}.`, "")] = r.value;
  return { group, values: out };
});

export const PUT = adminRoute("settings", async (req, session, ctx) => {
  const { group } = await ctx.params;
  if (!ALLOWED.includes(group)) return fail("Unknown settings group");
  const b = await readJson(req);
  const values = (b.values ?? b) as Record<string, unknown>;
  const ops = Object.entries(values).map(([key, value]) =>
    prisma.setting.upsert({
      where: { key: `${group}.${key}` },
      update: { value: value as object, group },
      create: { key: `${group}.${key}`, value: value as object, group },
    })
  );
  await prisma.$transaction(ops);
  void logActivity(session.adminId, "update", "settings", group);
  return ok({ saved: ops.length });
});
