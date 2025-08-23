// This is a mock in-memory "database" for demonstration purposes.
// In a real application, you would use a proper database like Firestore, PostgreSQL, etc.

type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  balance: number; // in JPY
  stripeAccountId: string | null;
};

// Initialize with a single mock user.
let mockUser: User = {
  id: 'user_123',
  name: 'Satoshi Nakamoto',
  email: 'satoshi@payout.pilot',
  avatarUrl: 'https://placehold.co/100x100.png',
  balance: 50000,
  stripeAccountId: null,
};

export async function getUser(): Promise<User> {
  // Simulate async database call
  return Promise.resolve(mockUser);
}

export async function updateUser(updates: Partial<User>): Promise<User> {
  mockUser = { ...mockUser, ...updates };
  // Simulate async database call
  return Promise.resolve(mockUser);
}

export async function resetUser(): Promise<User> {
    mockUser = {
        id: 'user_123',
        name: 'Satoshi Nakamoto',
        email: 'satoshi@payout.pilot',
        avatarUrl: 'https://placehold.co/100x100.png',
        balance: 50000,
        stripeAccountId: null,
    };
    return Promise.resolve(mockUser);
}
