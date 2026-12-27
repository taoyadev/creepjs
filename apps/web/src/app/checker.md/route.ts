import { markdownResponse } from '@/lib/llms-content';

export const dynamic = 'force-static';

export function GET() {
  return markdownResponse('/checker');
}
