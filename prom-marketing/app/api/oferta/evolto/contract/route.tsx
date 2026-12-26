import { NextResponse } from "next/server";
import { renderToStream } from "@react-pdf/renderer";
import { getTeamActor } from "@/lib/team/session";
import { EvoltoContractDocument } from "@/lib/pdf/evolto-contract-document";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Само след вход (/admin или /ekip): в документа има данни на страните. */
export async function GET() {
  if (!(await getTeamActor())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const stream = await renderToStream(<EvoltoContractDocument />);
  const webStream = new ReadableStream<Uint8Array>({
    start(controller) {
      stream.on("data", (chunk: Buffer) => controller.enqueue(new Uint8Array(chunk)));
      stream.on("end", () => controller.close());
      stream.on("error", (err: Error) => controller.error(err));
    },
  });
  return new NextResponse(webStream, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="Evolto-Dogovor-ProMarketing.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
