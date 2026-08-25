import { NextResponse } from "next/server";
import { getReport, updateReportStatus, deleteReport } from "@/lib/store";

export async function PATCH(request, { params }) {
  const { id } = await params;
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (body.status !== "open" && body.status !== "resolved") {
    return NextResponse.json({ error: "status must be 'open' or 'resolved'." }, { status: 400 });
  }

  const report = updateReportStatus(id, body.status);
  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }
  return NextResponse.json(report);
}

export async function DELETE(request, { params }) {
  const { id } = await params;
  const existing = getReport(id);
  if (!existing) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }
  deleteReport(id);
  return NextResponse.json({ ok: true });
}
