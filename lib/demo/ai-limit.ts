/**
 * Caps how many AI requests demo accounts can make. Anyone can open the demo, and
 * the AI quota is shared with real patients, so a visitor must not be able to use it up.
 */

import { prisma } from '@/lib/prisma';
import { AIServiceError } from '@/lib/ai';
import { recordAudit } from '@/lib/audit';

/** Requests per 24 hours across all demo visitors. */
export const DEMO_AI_DAILY_LIMIT = 30;

/** Call before an AI request made for a demo account. Throws the same error as an exhausted quota. */
export async function consumeDemoAiRequest(actorId: string): Promise<void> {
  const used = await prisma.auditLog.count({
    where: { action: 'DEMO_AI_REQUESTED', createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });
  if (used >= DEMO_AI_DAILY_LIMIT) throw new AIServiceError('quota_exhausted');
  await recordAudit({ actorId, action: 'DEMO_AI_REQUESTED', entityType: 'User', entityId: actorId, summary: 'Used the AI assistant' });
}
