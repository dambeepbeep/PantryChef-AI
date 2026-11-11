// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';

const firebase = vi.hoisted(() => ({
  applicationDefault: vi.fn(() => ({ kind: 'default' })),
  cert: vi.fn(value => ({ kind: 'cert', value })),
  initializeApp: vi.fn(),
  getApps: vi.fn(() => [])
}));

vi.mock('firebase-admin/app', () => firebase);
vi.mock('firebase-admin/auth', () => ({ getAuth: vi.fn(() => ({ verifyIdToken: vi.fn() })) }));
vi.mock('firebase-admin/firestore', () => ({ getFirestore: vi.fn(() => ({ doc: vi.fn() })) }));
import { adminServices } from '@/lib/firebase/admin';

afterEach(() => {
  delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  delete process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  vi.clearAllMocks();
});

it('uses Vercel service-account JSON when it is configured', () => {
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = 'pantrychef-test';
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({ project_id: 'pantrychef-test', client_email: 'server@example.com', private_key: 'private' });

  adminServices();

  expect(firebase.cert).toHaveBeenCalledWith(expect.objectContaining({ project_id: 'pantrychef-test' }));
  expect(firebase.applicationDefault).not.toHaveBeenCalled();
});

it('keeps local application-default credentials when Vercel JSON is absent', () => {
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = 'pantrychef-test';

  adminServices();

  expect(firebase.applicationDefault).toHaveBeenCalledOnce();
  expect(firebase.cert).not.toHaveBeenCalled();
});

it('rejects malformed Vercel service-account JSON without echoing it', () => {
  const secret = 'not-valid-json-and-never-log-this';
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = 'pantrychef-test';
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON = secret;

  expect(() => adminServices()).toThrow('Firebase server credentials are invalid.');
  expect(() => adminServices()).not.toThrow(secret);
});
