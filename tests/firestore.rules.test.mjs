import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

let env;
const google = (email, verified = true, provider = 'google.com') => ({
  email, email_verified: verified, firebase: { sign_in_provider: provider },
});
const as = (uid, token) => env.authenticatedContext(uid, token).firestore();
const anon = () => env.unauthenticatedContext().firestore();
const owner = () => as('owner1', google('anuragkumarmit@gmail.com'));
const admin = () => as('admin1', google('admin1@gmail.com'));
const student = () => as('student1', google('student1@gmail.com'));

const record = (by, extra = {}) => ({
  email: 'x@gmail.com', displayName: 'X', role: 'admin', addedByUid: by,
  createdAt: serverTimestamp(), ...extra,
});
const subject = (by, extra = {}) => ({
  name: 'Operating Systems', code: 'CS202', credits: 4, semester: 4,
  specializations: ['CSE - Core'], description: '', resourceCount: 0,
  createdByUid: by, createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...extra,
});
const link = (by, externalUrl) => ({
  subjectId: 's1', category: 'notes', kind: 'link', title: 'Notes', description: '',
  externalUrl, uploadedByUid: by, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-mba',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    await setDoc(doc(c.firestore(), 'admins/admin1'), record('owner1'));
    await setDoc(doc(c.firestore(), 'subjects/s1'), subject('owner1'));
  });
});
after(async () => env?.cleanup());

test('unauthenticated: public read only', async () => {
  await assertSucceeds(getDoc(doc(anon(), 'subjects/s1')));
  await assertFails(getDoc(doc(anon(), 'admins/admin1')));
  await assertFails(setDoc(doc(anon(), 'admins/evil'), record('evil')));
  await assertFails(setDoc(doc(anon(), 'subjects/s2'), subject('evil')));
  await assertFails(deleteDoc(doc(anon(), 'subjects/s1')));
});

test('non-admin cannot self-promote or read other admins', async () => {
  await assertFails(setDoc(doc(student(), 'admins/student1'), record('student1')));
  await assertFails(setDoc(doc(student(), 'admins/student1'), record('owner1', { role: 'owner' })));
  await assertFails(getDoc(doc(student(), 'admins/admin1')));
  await assertFails(updateDoc(doc(student(), 'admins/admin1'), { displayName: 'Pwned' }));
  await assertFails(deleteDoc(doc(student(), 'admins/admin1')));
  await assertFails(setDoc(doc(student(), 'subjects/s2'), subject('student1')));
});

test('spoofed owner email is rejected', async () => {
  const unverified = as('e1', google('anuragkumarmit@gmail.com', false));
  const password = as('e2', google('anuragkumarmit@gmail.com', true, 'password'));
  await assertFails(setDoc(doc(unverified, 'admins/e1'), record('e1')));
  await assertFails(setDoc(doc(password, 'admins/e2'), record('e2')));
});

test('verified admin manages content but not the allowlist', async () => {
  await assertSucceeds(setDoc(doc(admin(), 'subjects/s2'), subject('admin1')));
  await assertFails(setDoc(doc(admin(), 'admins/friend'), record('admin1')));
  await assertFails(updateDoc(doc(admin(), 'admins/admin1'), { role: 'owner' }));
  await assertFails(deleteDoc(doc(admin(), 'admins/admin1')));
});

test('owner adds and removes admins; records cannot be abused', async () => {
  const ref = doc(owner(), 'admins/new1');
  await assertFails(setDoc(ref, record('owner1', { role: 'owner' })));
  await assertFails(setDoc(ref, record('owner1', { isSuper: true })));
  await assertFails(setDoc(ref, record('someoneElse')));
  await assertSucceeds(setDoc(ref, record('owner1')));
  await assertFails(setDoc(ref, record('owner1', { email: 'other@gmail.com' })));
  await assertSucceeds(deleteDoc(ref));
});

test('field validation', async () => {
  const res = doc(admin(), 'subjects/s1/resources/r1');
  await assertFails(setDoc(res, link('admin1', 'javascript:alert(1)')));
  await assertFails(setDoc(res, link('admin1', 'data:text/html,x')));
  await assertSucceeds(setDoc(res, link('admin1', 'https://example.com/a.pdf')));
  await assertFails(setDoc(doc(admin(), 'subjects/s3'),
    subject('admin1', { specializations: ['CSE - Core', 42] })));
});
