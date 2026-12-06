import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { ParsedReport, RawStoreRow } from './competition';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

function sanitizeRowsForFirestore(rows: RawStoreRow[]): RawStoreRow[] {
  return rows.slice(0, 21).map((r) => ({
    mst: Math.round(Number(r.mst) || 0),
    ten: String(r.ten || 'Siêu thị').trim().slice(0, 120) || 'Siêu thị',
    c: Number.isFinite(Number(r.c)) ? Number(r.c) : 0,
    t: Number.isFinite(Number(r.t)) ? Number(r.t) : 0,
    gc: Number.isFinite(Number(r.gc)) ? Number(r.gc) : 0,
    gt: Number.isFinite(Number(r.gt)) ? Number(r.gt) : 0,
  }));
}

export async function loadStaticGitHubFallback(): Promise<ParsedReport | null> {
  try {
    const res = await fetch(`./data/latest-report.json?t=${Date.now()}`);
    if (!res.ok) return null;
    const json = (await res.json()) as { report?: ParsedReport | null };
    if (json && json.report && Array.isArray(json.report.rows) && json.report.rows.length > 0) {
      return {
        ...json.report,
        isSample: false,
        isShared: true,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function subscribeLatestReport(
  onData: (report: ParsedReport | null) => void,
  onError: (err: Error) => void
): () => void {
  const reportPath = 'reports/latest';
  const docRef = doc(db, 'reports', 'latest');

  return onSnapshot(
    docRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const data = snapshot.data();
      const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null;
      const rows = Array.isArray(data.rows) ? (data.rows as RawStoreRow[]) : [];

      onData({
        date: typeof data.date === 'string' ? data.date : '',
        fileName: typeof data.fileName === 'string' ? data.fileName : undefined,
        miss: typeof data.miss === 'number' ? data.miss : 0,
        rows,
        isSample: false,
        isShared: true,
        updatedAt: updatedTs
          ? updatedTs.toISOString()
          : snapshot.metadata.hasPendingWrites
            ? new Date().toISOString()
            : undefined,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, reportPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveSharedReport(report: ParsedReport): Promise<void> {
  const reportPath = 'reports/latest';
  const docRef = doc(db, 'reports', 'latest');

  const safeDate = (report.date || '').trim().slice(0, 40) || 'Chưa rõ ngày';
  const safeFileName = (report.fileName || 'bao-cao-ngay.xlsx').trim().slice(0, 160) || 'bao-cao-ngay.xlsx';
  const safeRows = sanitizeRowsForFirestore(report.rows);
  const safeMiss = Math.min(21, Math.max(0, Math.round(Number(report.miss) || 0)));

  try {
    const existingSnap = await getDocFromServer(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        date: safeDate,
        fileName: safeFileName,
        miss: safeMiss,
        rows: safeRows,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        date: safeDate,
        fileName: safeFileName,
        miss: safeMiss,
        rows: safeRows,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reportPath);
  }
}
