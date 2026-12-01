import { connection } from "next/server";
import { getDb } from "@/db/client";
import { verifierSante } from "@/db/sante";

export async function GET() {
  await connection();
  const etat = await verifierSante(getDb());
  return Response.json(etat, { status: etat.statut === "ok" ? 200 : 503 });
}
