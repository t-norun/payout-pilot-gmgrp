import Stripe from 'stripe';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

if (!process.env.STRIPE_SECRET_KEY) {
  // Updated error message to be more helpful.
  console.error("STRIPE_SECRET_KEY is not set. Please create a .env.local file and add your Stripe secret key.");
  throw new Error('STRIPE_SECRET_KEY is not set in the environment variables.');
}


export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-06-20',
  typescript: true,
});
