import { NextResponse } from "next/server";
import { listReports } from "@/lib/store";
import { scoreMatch } from "@/lib/matching";

export async function GET() {
  const lostReports = listReports({ type: "lost", status: "open" });
  const foundReports = listReports({ type: "found", status: "open" });

  const matches = [];
  for (const lost of lostReports) {
    for (const found of foundReports) {
      const { score, tier, breakdown, itemTypeConflict } = scoreMatch(lost, found);
      matches.push({ lost, found, score, tier, breakdown, itemTypeConflict });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return NextResponse.json(matches);
}
