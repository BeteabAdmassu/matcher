import { NextResponse } from "next/server";
import { listReports, createReport } from "@/lib/store";
import { validateReportInput } from "@/lib/validation";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || undefined;
  const status = searchParams.get("status") || undefined;
  return NextResponse.json(listReports({ type, status }));
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { data, errors } = validateReportInput(body);
  if (errors) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const report = createReport(data);
  return NextResponse.json(report, { status: 201 });
}
