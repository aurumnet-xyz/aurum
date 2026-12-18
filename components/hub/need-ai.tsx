'use client';
import { useAI } from '@/lib/ai';
import { AIDialogButton } from '@/components/hub/ai-dialog';

/** A note with a connect button, shown while OpenRouter is not connected. */
export function NeedAI({ what = 'get answers' }: { what?: string }) {
  const ai = useAI();
  if (ai.key) return null;
  return (
    <div className="hub-note">
      Connect your OpenRouter account to {what}. Free models need no credit.{' '}
      <AIDialogButton className="hub-link">Connect AI</AIDialogButton>
    </div>
  );
}
