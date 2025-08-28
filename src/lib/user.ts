// src/lib/user.ts

import { db } from '@/lib/firebase';
import {
  doc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  setDoc,
  writeBatch,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { auth } from '@/lib/firebase';
import type { User as FirebaseUser } from 'firebase/auth';

// Firestoreのコレクション参照
const usersCollection = collection(db, 'users');


export type User = {
  id: string; // This will be the Firebase Auth UID
  name: string;
  email: string;
  avatarUrl: string;
  balance: number; // in cents
  stripeAccountId: string | null;
  status: 'available' | 'waiting' | 'in-task';
  taskAmount: number; // in cents
  [key: string]: any; // Allow other properties
};

function toPlainObject(docData: any): any {
    if (!docData) return null;
    const plainObject: any = {};
    for (const key in docData) {
        if (Object.prototype.hasOwnProperty.call(docData, key)) {
            const value = docData[key];
            if (value instanceof Timestamp) {
                plainObject[key] = value.toDate().toISOString();
            } else if (value !== undefined) { // Explicitly filter out undefined
                plainObject[key] = value;
            }
        }
    }
    return plainObject;
}

/**
 * Firestoreから現在のユーザー情報を取得、または新規作成する
 * @param firebaseUser - The authenticated Firebase user object. Can be null.
 */
export async function getUser(firebaseUser: FirebaseUser | null): Promise<User | null> {
  if (!firebaseUser) {
    // Return null if no Firebase user is provided.
    // This allows client-side components to handle the non-authenticated state gracefully.
    return null;
  }

  const userRef = doc(usersCollection, firebaseUser.uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    // FirestoreのドキュメントからUser型にキャストする
    const userData = userSnap.data();
    return toPlainObject(userData) as User;
  } else {
    // 新規ユーザーの場合、Firestoreにデータを追加します。
    // This might be called multiple times on first login, setDoc is idempotent.
    const newUser: User = {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || 'Guest User',
      email: firebaseUser.email || '',
      avatarUrl: firebaseUser.photoURL || `https://i.pravatar.cc/150?u=${firebaseUser.uid}`,
      balance: 50000, // 初期残高
      stripeAccountId: null,
      status: 'available',
      taskAmount: 0,
    };
    await setDoc(userRef, newUser, { merge: true });
    return newUser;
  }
}

/**
 * FirestoreからIDでユーザー情報を取得する
 */
export async function getUserById(userId: string): Promise<User> {
  if (!userId) {
    throw new Error("User ID is required.");
  }
  const userRef = doc(usersCollection, userId);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    throw new Error("User not found.");
  }
   // FirestoreのドキュメントからUser型にキャストする
  const userData = userSnap.data();
  return toPlainObject(userData) as User;
}


/**
 * Firestoreからランダムな対戦相手を取得する (This is now for practice mode)
 */
export async function getOpponent(): Promise<User | null> {
  const firebaseUser = auth.currentUser;
  // If no user, we can't get an opponent.
  if (!firebaseUser) return null;

  // 現在のユーザーIDを除外するクエリ
  const q = query(usersCollection, where('id', '!=', firebaseUser.uid));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) return null;

  // ランダムなユーザーを1人選択
  const randomIndex = Math.floor(Math.random() * querySnapshot.size);
  const opponentData = querySnapshot.docs[randomIndex].data();

  return toPlainObject(opponentData);
}

/**
 * Firestoreから他のすべてのユーザーを取得する
 */
export async function getOtherUsers(): Promise<User[]> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) return [];

  const q = query(usersCollection, where('id', '!=', firebaseUser.uid));
  const querySnapshot = await getDocs(q);

  return querySnapshot.docs.map(doc => toPlainObject(doc.data()) as User);
}


/**
 * Firestoreでユーザー情報を更新する
 */
export async function updateUser(updates: Partial<User> & { id: string }): Promise<void> {
  const userRef = doc(usersCollection, updates.id);
  // Filter out undefined values from updates
  const filteredUpdates = Object.fromEntries(Object.entries(updates).filter(([_, v]) => v !== undefined));
  await updateDoc(userRef, filteredUpdates);
}

/**
 * StripeアカウントIDでユーザーを検索する
 */
export async function findUserByStripeAccountId(stripeAccountId: string): Promise<User | null> {
  const q = query(usersCollection, where('stripeAccountId', '==', stripeAccountId));
  const querySnapshot = await getDocs(q);

  if (querySnapshot.empty) return null;

  return toPlainObject(querySnapshot.docs[0].data()) as User;
}


/**
 * 全ユーザーの残高とステータスをリセットする
 */
export async function resetUsers() {
  const batch = writeBatch(db);
  const querySnapshot = await getDocs(usersCollection);

  querySnapshot.forEach((doc) => {
    batch.update(doc.ref, { 
        balance: 50000, 
        status: 'available', 
        taskAmount: 0 
    });
  });

  await batch.commit();
}
