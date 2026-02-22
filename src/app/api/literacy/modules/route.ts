import { NextResponse } from "next/server";
import { loadLiteracyModules, syncLiteracyModulesToDb } from "@/server/markdown";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const modules = await loadLiteracyModules();
  await syncLiteracyModulesToDb(modules);

  const resources = await prisma.resourceLink.findMany({
    orderBy: { title: "asc" }
  });

  return NextResponse.json({ modules, resources });
}
