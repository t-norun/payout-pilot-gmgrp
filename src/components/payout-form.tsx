'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { requestPayout } from '@/app/actions';

interface PayoutFormProps {
  balance: number;
}

export function PayoutForm({ balance }: PayoutFormProps) {
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handlePayout = () => {
    startTransition(async () => {
      const result = await requestPayout();

      if (result?.accountLinkUrl) {
        // Open Stripe onboarding in a new tab to avoid iframe issues.
        window.open(result.accountLinkUrl, '_blank');
        return;
      }
      
      if (result?.error) {
        toast({
          variant: 'destructive',
          title: 'Payout Failed',
          description: result.error,
        });
      }

      if (result?.success) {
        toast({
          title: 'Payout Initiated!',
          description: result.success,
        });
        router.refresh();
      }
    });
  };

  return (
    <Button
      onClick={handlePayout}
      disabled={isPending || balance <= 0}
      size="lg"
      className="w-full max-w-xs bg-accent text-accent-foreground hover:bg-accent/90 shadow-lg transition-transform hover:scale-105"
    >
      {isPending ? (
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
      ) : (
        <Send className="mr-2 h-5 w-5" />
      )}
      {isPending ? 'Processing...' : 'Request Payout'}
    </Button>
  );
}
