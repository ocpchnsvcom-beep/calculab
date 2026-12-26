/**
 * Payload-First Security TDD specification for CalcuLab Firestore rules.
 * Verifies all 12 adversarial payloads ("Dirty Dozen") evaluate to PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-user read on calculation history',
    path: '/users/userA/calculations/calc_1',
    operation: 'get',
    auth: { uid: 'userB', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Identity spoofing via ownerId mismatch',
    path: '/users/userA/calculations/calc_2',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userB', expression: '2+2', result: '4' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email write rejected',
    path: '/users/userA',
    operation: 'create',
    auth: { uid: 'userA', email_verified: false },
    payload: { ownerId: 'userA', theme: 'dark' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow field injection on create',
    path: '/users/userA',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', theme: 'dark', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection on update',
    path: '/users/userA/calculations/calc_1',
    operation: 'update',
    auth: { uid: 'userA', email_verified: true },
    payload: { pinned: true, ghostField: 'inject' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'ID poisoning with invalid characters',
    path: '/users/userA/calculations/bad!id$inject',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', expression: '1+1', result: '2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned subcollection write without parent user doc',
    path: '/users/userNoParent/graphs/graph_1',
    operation: 'create',
    auth: { uid: 'userNoParent', email_verified: true },
    payload: { ownerId: 'userNoParent', label: 'f(x)', expression: 'sin(x)' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdAt tampering on update',
    path: '/users/userA/calculations/calc_1',
    operation: 'update',
    auth: { uid: 'userA', email_verified: true },
    payload: { createdAt: '1999-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Forged client timestamp on create',
    path: '/users/userA/calculations/calc_3',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', expression: '3*3', result: '9', createdAt: 1000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Value poisoning with oversized note string',
    path: '/users/userA/calculations/calc_1',
    operation: 'update',
    auth: { uid: 'userA', email_verified: true },
    payload: { note: 'A'.repeat(2000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Array exhaustion on AI solution steps',
    path: '/users/userA/aiSolutions/sol_1',
    operation: 'create',
    auth: { uid: 'userA', email_verified: true },
    payload: { ownerId: 'userA', steps: Array(45).fill({ title: 's', formula: 'x', explanation: 'e' }) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Cross-user list query scraping',
    path: '/users/userA/calculations',
    operation: 'list',
    auth: { uid: 'userB', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
