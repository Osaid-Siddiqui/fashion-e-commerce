import type { IncomingMessage, ServerResponse } from 'http';
import { createApiApp } from '../src/server/app.ts';

const app = createApiApp();

export default function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.url) {
    try {
      const parsed = new URL(req.url, 'http://localhost');
      const targetPath = parsed.searchParams.get('__path');
      if (targetPath) {
        parsed.searchParams.delete('__path');
        const qs = parsed.searchParams.toString();
        req.url = qs ? `${targetPath}?${qs}` : targetPath;
      }
    } catch {
      // Preserve original req.url if URL parsing fails
    }
  }
  return app(req as unknown as Parameters<typeof app>[0], res as unknown as Parameters<typeof app>[1]);
}
