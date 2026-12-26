import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  db,
  OperationType,
  handleFirestoreError,
  clampString,
  HEX_COLOR_REGEX,
  makeSafeDocId,
} from './firebase';
import type {
  CalculationEntry,
  GraphFunctionItem,
  UserPreferences,
} from '../types';

function toMillis(ts: unknown, fallback = Date.now()): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts) {
    return (ts as Timestamp).toMillis();
  }
  return fallback;
}

function sanitizePreferencesPayload(uid: string, prefs: UserPreferences) {
  return {
    ownerId: uid,
    theme: prefs.theme,
    accent: prefs.accent,
    language: prefs.language,
    angleUnit: prefs.angleUnit,
    keypadMode: prefs.keypadMode,
    layoutMode: prefs.layoutMode,
    density: prefs.density,
    fontSize: prefs.fontSize,
    precision: Math.min(12, Math.max(2, Math.round(prefs.precision))),
    notation: prefs.notation,
    soundEnabled: Boolean(prefs.soundEnabled),
    livePreview: Boolean(prefs.livePreview),
  };
}

export async function ensureUserDoc(uid: string, prefs: UserPreferences): Promise<UserPreferences> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        theme: data.theme ?? prefs.theme,
        accent: data.accent ?? prefs.accent,
        language: data.language ?? prefs.language,
        angleUnit: data.angleUnit ?? prefs.angleUnit,
        keypadMode: data.keypadMode ?? prefs.keypadMode,
        layoutMode: data.layoutMode ?? prefs.layoutMode,
        density: data.density ?? prefs.density,
        fontSize: data.fontSize ?? prefs.fontSize,
        precision: typeof data.precision === 'number' ? data.precision : prefs.precision,
        notation: data.notation ?? prefs.notation,
        soundEnabled: typeof data.soundEnabled === 'boolean' ? data.soundEnabled : prefs.soundEnabled,
        livePreview: typeof data.livePreview === 'boolean' ? data.livePreview : prefs.livePreview,
      };
    }
    await setDoc(ref, {
      ...sanitizePreferencesPayload(uid, prefs),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return prefs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserPreferences(uid: string, prefs: UserPreferences): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ...sanitizePreferencesPayload(uid, prefs),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        theme: prefs.theme,
        accent: prefs.accent,
        language: prefs.language,
        angleUnit: prefs.angleUnit,
        keypadMode: prefs.keypadMode,
        layoutMode: prefs.layoutMode,
        density: prefs.density,
        fontSize: prefs.fontSize,
        precision: Math.min(12, Math.max(2, Math.round(prefs.precision))),
        notation: prefs.notation,
        soundEnabled: Boolean(prefs.soundEnabled),
        livePreview: Boolean(prefs.livePreview),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCalculations(
  uid: string,
  onData: (items: CalculationEntry[]) => void,
  onError?: (err: unknown) => void
) {
  const path = `users/${uid}/calculations`;
  const q = query(
    collection(db, 'users', uid, 'calculations'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: CalculationEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          expression: String(data.expression ?? ''),
          result: String(data.result ?? ''),
          category: data.category ?? 'scientific',
          angleUnit: data.angleUnit ?? 'DEG',
          note: String(data.note ?? ''),
          pinned: Boolean(data.pinned),
          createdAtMs: toMillis(data.createdAt),
          synced: true,
        };
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}

export async function addCalculationToCloud(
  uid: string,
  entry: Omit<CalculationEntry, 'id' | 'createdAtMs'> & { id?: string }
): Promise<string> {
  const docId = entry.id && /^[a-zA-Z0-9_-]{1,128}$/.test(entry.id) ? entry.id : makeSafeDocId('calc');
  const path = `users/${uid}/calculations/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'calculations', docId), {
      ownerId: uid,
      expression: clampString(entry.expression, 500, '0'),
      result: clampString(entry.result, 200, '0'),
      category: entry.category,
      angleUnit: entry.angleUnit,
      note: clampString(entry.note, 300, ''),
      pinned: Boolean(entry.pinned),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCalculationInCloud(
  uid: string,
  calcId: string,
  patch: { pinned?: boolean; note?: string }
): Promise<void> {
  const path = `users/${uid}/calculations/${calcId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.pinned === 'boolean') payload.pinned = patch.pinned;
  if (typeof patch.note === 'string') payload.note = clampString(patch.note, 300, '');
  try {
    await updateDoc(doc(db, 'users', uid, 'calculations', calcId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCalculationFromCloud(uid: string, calcId: string): Promise<void> {
  const path = `users/${uid}/calculations/${calcId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'calculations', calcId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeGraphs(
  uid: string,
  onData: (items: GraphFunctionItem[]) => void,
  onError?: (err: unknown) => void
) {
  const path = `users/${uid}/graphs`;
  const q = query(
    collection(db, 'users', uid, 'graphs'),
    where('ownerId', '==', uid),
    orderBy('createdAt', 'asc'),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: GraphFunctionItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          label: String(data.label ?? 'f(x)'),
          expression: String(data.expression ?? 'x'),
          color: HEX_COLOR_REGEX.test(String(data.color)) ? String(data.color) : '#2563eb',
          visible: Boolean(data.visible),
          showDerivative: Boolean(data.showDerivative),
          createdAtMs: toMillis(data.createdAt),
          synced: true,
        };
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    }
  );
}

export async function addGraphToCloud(
  uid: string,
  item: Omit<GraphFunctionItem, 'id' | 'createdAtMs'> & { id?: string }
): Promise<string> {
  const docId = item.id && /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) ? item.id : makeSafeDocId('graph');
  const path = `users/${uid}/graphs/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'graphs', docId), {
      ownerId: uid,
      label: clampString(item.label, 60, 'f(x)'),
      expression: clampString(item.expression, 300, 'x'),
      color: HEX_COLOR_REGEX.test(item.color) ? item.color : '#2563eb',
      visible: Boolean(item.visible),
      showDerivative: Boolean(item.showDerivative),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGraphInCloud(
  uid: string,
  graphId: string,
  patch: Partial<Pick<GraphFunctionItem, 'label' | 'expression' | 'color' | 'visible' | 'showDerivative'>>
): Promise<void> {
  const path = `users/${uid}/graphs/${graphId}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (typeof patch.label === 'string') payload.label = clampString(patch.label, 60, 'f(x)');
  if (typeof patch.expression === 'string') payload.expression = clampString(patch.expression, 300, 'x');
  if (typeof patch.color === 'string' && HEX_COLOR_REGEX.test(patch.color)) payload.color = patch.color;
  if (typeof patch.visible === 'boolean') payload.visible = patch.visible;
  if (typeof patch.showDerivative === 'boolean') payload.showDerivative = patch.showDerivative;
  try {
    await updateDoc(doc(db, 'users', uid, 'graphs', graphId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGraphFromCloud(uid: string, graphId: string): Promise<void> {
  const path = `users/${uid}/graphs/${graphId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'graphs', graphId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
