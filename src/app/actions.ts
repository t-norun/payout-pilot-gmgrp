'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { stripe } from '@/lib/stripe';
import { getUser, updateUser, getOpponent, resetUsers, type User } from '@/lib/user';

const FEE_PERCENTAGE = 0.50; // 50%
const PLATFORM_FEE_PERCENTAGE = 0.10; // 10% of total fees

async function createStripeAccount(user: User, appUrl: string) {
  const account = await stripe.accounts.create({
    type: 'express',
    country: 'US',
    email: user.email,
    capabilities: {
      card_payments: { requested: true },
      transfers: { requested: true },
    },
  });
  await updateUser({ id: user.id, stripeAccountId: account.id });
  
  const accountLink = await stripe.accountLinks.create({
    account: account.id,
    refresh_url: `${appUrl}/`,
    return_url: `${appUrl}/`,
    type: 'account_onboarding',
  });
  
  return accountLink.url;
}

export async function createChallenge(formData: FormData) {
  const user = await getUser();
  const opponent = await getOpponent();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const rewardAmount = parseInt(formData.get('amount') as string, 10);

  if (isNaN(rewardAmount) || rewardAmount <= 0) {
    return { error: 'Invalid challenge amount.' };
  }

  // 1. Ensure both users have Stripe accounts for payouts
  let userAccountLinkUrl, opponentAccountLinkUrl;

  if (!user.stripeAccountId) {
    userAccountLinkUrl = await createStripeAccount(user, appUrl);
  }
  if (!opponent.stripeAccountId) {
    opponentAccountLinkUrl = await createStripeAccount(opponent, appUrl);
  }

  if (userAccountLinkUrl) {
    return { accountLinkUrl: userAccountLinkUrl };
  }
  if (opponentAccountLinkUrl) {
    return { accountLinkUrl: opponentAccountLinkUrl };
  }
  
  // Both users have Stripe accounts, proceed to create payment intents
  const feeAmount = rewardAmount * FEE_PERCENTAGE;
  const totalAmount = rewardAmount + feeAmount;

  try {
    const userPaymentIntent = await stripe.paymentIntents.create({
      amount: totalAmount,
      currency: 'usd',
      metadata: { userId: user.id },
    });
    
    const opponentPaymentIntent = await stripe.paymentIntents.create({
      amount: totalAmount,
      currency: 'usd',
      metadata: { userId: opponent.id },
    });
    
    return { 
      userClientSecret: userPaymentIntent.client_secret,
      opponentClientSecret: opponentPaymentIntent.client_secret
    };

  } catch (error) {
    console.error('Stripe error:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return { error: `Challenge creation failed: ${errorMessage}` };
  }
}

export async function completeChallenge(formData: FormData) {
    const winnerId = formData.get('winnerId') as string;
    const rewardAmountParam = formData.get('rewardAmount') as string;


    if (!winnerId) {
        return { error: 'Winner ID is missing.' };
    }
     const rewardAmount = parseInt(rewardAmountParam, 10);
    if (isNaN(rewardAmount) || rewardAmount <= 0) {
        return { error: 'Invalid reward amount.'};
    }

    const user = await getUser();
    const opponent = await getOpponent();
    const winner = winnerId === user.id ? user : opponent;
    const loser = winnerId === user.id ? opponent : user;

    const feeAmount = rewardAmount * FEE_PERCENTAGE;
    const totalFees = feeAmount * 2;
    const winnerBonus = totalFees * (1 - PLATFORM_FEE_PERCENTAGE);

    try {
        await stripe.transfers.create({
            amount: rewardAmount,
            currency: 'usd',
            destination: loser.stripeAccountId!,
        });

        await stripe.transfers.create({
            amount: rewardAmount + winnerBonus,
            currency: 'usd',
            destination: winner.stripeAccountId!,
        });
        
        await updateUser({ id: winner.id, balance: winner.balance + rewardAmount + winnerBonus });
        await updateUser({ id: loser.id, balance: loser.balance + rewardAmount });

    } catch (error) {
        console.error('Payout error:', error);
        const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
        return { error: `Payout failed: ${errorMessage}` };
    }
    
    revalidatePath('/');
    revalidatePath('/challenge');
    return { success: `${winner.name} won and was paid out ${formatCurrency(rewardAmount + winnerBonus)}!` };
}


export async function resetDemo() {
  await resetUsers();
  revalidatePath('/');
  revalidatePath('/challenge');
}


function formatCurrency(amount: number) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(amount / 100);
}
