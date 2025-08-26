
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
import { User as FirebaseUser } from 'firebase/auth';
import { cookies } from 'next/headers';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { adminApp } from './firebase-admin';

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

async function getFirebaseUser(): Promise<FirebaseUser | null> {
    // Try to get user from client-side auth object (for client components)
    if (auth.currentUser) {
        return auth.currentUser;
    }
    
    // If on server, try to get user from session cookie
    try {
        const cookieStore = cookies();
        const sessionCookie = cookieStore.get('__session')?.value;
        if (!sessionCookie) return null;

        const adminAuth = getAdminAuth(adminApp);
        const decodedToken = await adminAuth.verifySessionCookie(sessionCookie, true);
        
        // This is a bit of a hack since we don't have the full FirebaseUser object here
        // But for getUser, we only need the UID.
        return { uid: decodedToken.uid } as FirebaseUser;

    } catch (error) {
        console.error("Failed to verify session cookie:", error);
        return null;
    }
}


/**
 * Firestoreから現在のユーザー情報を取得、または新規作成する
 */
export async function getUser(): Promise<User> {
  const firebaseUser = auth.currentUser;
  if (!firebaseUser) {
    throw new Error("User not authenticated.");
  }

  const userRef = doc(usersCollection, firebaseUser.uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    // FirestoreのドキュメントからUser型にキャストする
    const userData = userSnap.data();
    return toPlainObject(userData) as User;
  } else {
    // 新規ユーザーの場合、Firestoreにデータを追加します。
    const newUser: User = {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || 'Guest User',
      email: firebaseUser.email || '',
      avatarUrl: firebaseUser.photoURL || '',
      balance: 50000, // 初期残高
      stripeAccountId: null,
      status: 'available',
      taskAmount: 0,
    };
    await setDoc(userRef, newUser);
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
  const firebaseUser = await getFirebaseUser();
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
  const firebaseUser = await getFirebaseUser();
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
