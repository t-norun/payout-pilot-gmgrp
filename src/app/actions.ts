'use server';

import { revalidatePath } from 'next/cache';
import { stripe } from '@/lib/stripe';
import { getUser, updateUser, resetUser as resetUserDb } from '@/lib/user';

export async function requestPayout() {
  const user = await getUser();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!appUrl) {
    throw new Error('NEXT_PUBLIC_APP_URL is not set in environment variables.');
  }

  if (user.balance <= 0) {
    return { error: 'Your balance is zero.' };
  }

  try {
    let stripeAccountId = user.stripeAccountId;
    
    // 1. Create an account if it doesn't exist
    if (!stripeAccountId) {
      const account = await stripe.accounts.create({
        type: 'express',
        country: 'JP',
        email: user.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
      });
      stripeAccountId = account.id;
      await updateUser({ stripeAccountId: stripeAccountId });
    }

    // 2. Check if onboarding is complete
    const account = await stripe.accounts.retrieve(stripeAccountId);
    if (!account.details_submitted) {
      // Create an account link and return it to the client to open in a new tab.
      const accountLink = await stripe.accountLinks.create({
        account: stripeAccountId,
        refresh_url: `${appUrl}/refresh`,
        return_url: `${appUrl}/return`,
        type: 'account_onboarding',
      });
      return { accountLinkUrl: accountLink.url };
    }
    
    // 3. If onboarding is complete, process the payout
    await stripe.transfers.create({
      amount: user.balance,
      currency: 'jpy',
      destination: stripeAccountId,
    });

    await updateUser({ balance: 0 });
    
    revalidatePath('/');
    return { success: 'Payout successful! Your balance has been transferred.' };

  } catch (error) {
    console.error('Payout error:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { error: `Payout failed: ${errorMessage}` };
  }
}

export async function resetUser() {
  await resetUserDb();
  revalidatePath('/');
}
