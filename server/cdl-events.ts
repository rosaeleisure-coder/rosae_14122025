import type { Response, Request } from "express";

// Simple in-memory SSE hub keyed by bookingId
const creditsSubscribers: Map<string, Set<Response>> = new Map();

export function subscribeBookingCredits(req: Request, res: Response, bookingId: string) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Connection', 'keep-alive');

  // Send initial comment to open stream
  res.write(`: connected\n\n`);

  const set = creditsSubscribers.get(bookingId) || new Set<Response>();
  set.add(res);
  creditsSubscribers.set(bookingId, set);

  req.on('close', () => {
    try {
      const s = creditsSubscribers.get(bookingId);
      if (s) {
        s.delete(res);
        if (s.size === 0) creditsSubscribers.delete(bookingId);
      }
    } catch {}
  });
}

export function publishBookingCredits(bookingId: string, payload: any) {
  const subs = creditsSubscribers.get(bookingId);
  if (!subs || subs.size === 0) return;
  const data = JSON.stringify({ type: 'creditsUpdated', bookingId, ...payload });
  for (const res of subs) {
    try { res.write(`event: credits\n`); res.write(`data: ${data}\n\n`); } catch {}
  }
}
