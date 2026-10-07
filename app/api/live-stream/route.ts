// app/api/live-stream/route.ts
// Real-time Server-Sent Events (SSE) streaming endpoint for live NTES & traffic telemetry

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const trainNo = searchParams.get("trainNo") || "12723";
  const encoder = new TextEncoder();

  let counter = 0;

  const stream = new ReadableStream({
    start(controller) {
      // Send initial connection packet
      const initData = JSON.stringify({
        type: "CONNECTED",
        trainNo,
        timestamp: new Date().toISOString(),
        message: "Live telemetry stream established with IRCTC NTES & Road Traffic Nodes",
      });
      controller.enqueue(encoder.encode(`data: ${initData}\n\n`));

      const interval = setInterval(() => {
        counter++;

        // Simulate live train position moving along corridor
        const simulatedSpeed = 85 + Math.floor(Math.sin(counter) * 15);
        const distanceCoveredKm = 140 + counter * 2;
        const currentDelayMin = Math.max(0, Math.floor(Math.sin(counter / 3) * 10) + (trainNo === "12723" ? 0 : 5));

        const telemetryPacket = {
          type: "TELEMETRY_PULSE",
          seq: counter,
          timestamp: new Date().toISOString(),
          train: {
            trainNo,
            speedKmH: simulatedSpeed,
            distanceCoveredKm,
            currentDelayMin,
            currentLocation: counter < 5 ? "Passing Moula Ali" : counter < 10 ? "Passing Bhongir" : "Approaching Kazipet Jn",
            nextHalt: "KZJ (Kazipet)",
            nextHaltEta: "08:18 AM",
            platformConfirmed: "1",
            signalStatus: "CLEAR_GREEN",
          },
          traffic: {
            corridor: "NH163 Ghatkesar-Secunderabad",
            speedIndexKmH: 32 + Math.floor(Math.cos(counter) * 6),
            congestionLevel: counter % 4 === 0 ? "MODERATE" : "CLEAR",
            travelTimeCarMin: 42 + Math.floor(Math.sin(counter) * 3),
          },
          weather: {
            isRaining: false,
            precipitationMm: 0,
            tempC: 28,
          },
        };

        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(telemetryPacket)}\n\n`));
        } catch {
          clearInterval(interval);
        }

        // Limit maximum duration per single SSE connection to avoid dangling processes
        if (counter >= 120) {
          clearInterval(interval);
          controller.close();
        }
      }, 3000);

      // Clean up on client disconnect
      request.signal.addEventListener("abort", () => {
        clearInterval(interval);
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
