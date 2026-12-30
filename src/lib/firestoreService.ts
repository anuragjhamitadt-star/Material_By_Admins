import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { PDFDocument } from 'pdf-lib';
import {
  AdminProfile,
  AdminRoleRecord,
  PRIMARY_ADMIN_EMAIL,
  ResourceCategory,
  ResourceItem,
  ResourceKind,
  Subject,
  slugifyId,
} from '../types/archive';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

const MAX_CHUNK_RAW_BYTES = 340 * 1024; // ~454 KB base64 (< 600KB rule limit)
export const MAX_PDF_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB ceiling

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, i + step);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function checkIsAdminUser(uid: string, email: string | null, emailVerified: boolean): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAllSubjects(): Promise<Subject[]> {
  const path = 'subjects';
  try {
    const q = query(collection(db, path), orderBy('semester', 'asc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Subject, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchResourcesForSubject(subjectId: string): Promise<ResourceItem[]> {
  const path = `subjects/${subjectId}/resources`;
  try {
    const q = query(collection(db, 'subjects', subjectId, 'resources'), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ResourceItem, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminProfiles(): Promise<AdminProfile[]> {
  const path = 'adminProfiles';
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(10));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AdminProfile, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAuthorizedAdmins(): Promise<AdminRoleRecord[]> {
  const path = 'admins';
  try {
    const q = query(collection(db, path), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      uid: d.id,
      ...(d.data() as Omit<AdminRoleRecord, 'uid'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function downloadResourceChunks(subjectId: string, resourceId: string): Promise<Uint8Array> {
  const path = `subjects/${subjectId}/resources/${resourceId}/chunks`;
  try {
    const q = query(
      collection(db, 'subjects', subjectId, 'resources', resourceId, 'chunks'),
      orderBy('index', 'asc'),
      limit(60)
    );
    const snap = await getDocs(q);
    if (snap.empty) {
      throw new Error('Uploaded file chunks were not found for this resource.');
    }

    const parts: Uint8Array[] = [];
    let totalLength = 0;
    for (const d of snap.docs) {
      const data = d.data() as { data: string };
      const part = base64ToUint8(data.data);
      parts.push(part);
      totalLength += part.length;
    }

    const combined = new Uint8Array(totalLength);
    let offset = 0;
    for (const part of parts) {
      combined.set(part, offset);
      offset += part.length;
    }
    return combined;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOrUpdateSubject(input: {
  id?: string;
  name: string;
  code: string;
  credits: number;
  semester: number;
  specializations: string[];
  description: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in is required.');

  const isUpdate = Boolean(input.id);
  const subjectId = input.id || `${slugifyId(`sem${input.semester}-${input.code}`)}-${Date.now().toString(36).slice(-4)}`;
  const path = `subjects/${subjectId}`;

  const payloadBase = {
    name: input.name.trim().slice(0, 120),
    code: input.code.trim().toUpperCase().replace(/[^A-Z0-9_\- ]/g, '').slice(0, 24),
    credits: Number(input.credits),
    semester: Math.max(1, Math.min(8, Math.round(input.semester))),
    specializations: input.semester >= 4 ? input.specializations.slice(0, 5) : [],
    description: input.description.trim().slice(0, 400),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isUpdate) {
      await updateDoc(doc(db, 'subjects', subjectId), payloadBase);
    } else {
      await setDoc(doc(db, 'subjects', subjectId), {
        ...payloadBase,
        resourceCount: 0,
        createdByUid: uid,
        createdAt: serverTimestamp(),
      });
    }
    return subjectId;
  } catch (error) {
    handleFirestoreError(error, isUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteSubjectAndChildren(subjectId: string): Promise<void> {
  const path = `subjects/${subjectId}`;
  try {
    for (;;) {
      const page = await getDocs(query(collection(db, 'subjects', subjectId, 'resources'), limit(100)));
      if (page.empty) break;
      for (const r of page.docs) await deleteResourceItem(subjectId, r.id);
    }
    await deleteDoc(doc(db, 'subjects', subjectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function uploadResource(input: {
  subjectId: string;
  category: ResourceCategory;
  kind: ResourceKind;
  title: string;
  description: string;
  year?: string;
  examType?: string;
  unit?: string;
  authorLabel?: string;
  externalUrl?: string;
  youtubeId?: string;
  file?: File | null;
  onProgress?: (msg: string) => void;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in is required.');

  const resourceId = `${slugifyId(input.title).slice(0, 42)}-${Date.now().toString(36)}`;
  const resourceRef = doc(db, 'subjects', input.subjectId, 'resources', resourceId);
  const subjectRef = doc(db, 'subjects', input.subjectId);

  let fileName = '';
  let fileSizeBytes = 0;
  let pageCount = 0;
  let chunkCount = 0;
  let fileBytes: Uint8Array | null = null;

  if (input.kind === 'pdf' && input.file) {
    if (input.file.size > MAX_PDF_UPLOAD_BYTES) {
      throw new Error(`PDF exceeds the ${MAX_PDF_UPLOAD_BYTES / (1024 * 1024)} MB direct-upload limit. Use an external PDF link instead.`);
    }
    input.onProgress?.('Reading PDF file...');
    const buffer = await input.file.arrayBuffer();
    fileBytes = new Uint8Array(buffer);
    fileName = input.file.name.slice(0, 180);
    fileSizeBytes = fileBytes.byteLength;
    chunkCount = Math.ceil(fileBytes.byteLength / MAX_CHUNK_RAW_BYTES);

    try {
      const parsed = await PDFDocument.load(fileBytes, { ignoreEncryption: true });
      pageCount = parsed.getPageCount();
    } catch {
      pageCount = 1;
    }
  }

  const docData: Record<string, unknown> = {
    subjectId: input.subjectId,
    category: input.category,
    kind: input.kind,
    title: input.title.trim().slice(0, 160),
    description: (input.description || '').trim().slice(0, 500),
    uploadedByUid: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.year?.trim()) docData.year = input.year.trim().slice(0, 20);
  if (input.examType?.trim()) docData.examType = input.examType.trim().slice(0, 40);
  if (input.unit?.trim()) docData.unit = input.unit.trim().slice(0, 60);
  if (input.authorLabel?.trim()) docData.authorLabel = input.authorLabel.trim().slice(0, 100);
  if (input.externalUrl?.trim()) docData.externalUrl = input.externalUrl.trim().slice(0, 500);
  if (input.youtubeId?.trim()) docData.youtubeId = input.youtubeId.trim().slice(0, 32);
  if (fileName) docData.fileName = fileName;
  if (fileSizeBytes > 0) docData.fileSizeBytes = fileSizeBytes;
  if (pageCount > 0) docData.pageCount = pageCount;
  if (chunkCount > 0) docData.chunkCount = chunkCount;
  docData.isSample = false;

  try {
    input.onProgress?.('Saving resource record...');
    const batch = writeBatch(db);
    batch.set(resourceRef, docData);
    batch.update(subjectRef, {
      resourceCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    if (fileBytes && chunkCount > 0) {
      for (let i = 0; i < chunkCount; i++) {
        input.onProgress?.(`Uploading PDF chunk ${i + 1} of ${chunkCount}...`);
        const start = i * MAX_CHUNK_RAW_BYTES;
        const end = Math.min(start + MAX_CHUNK_RAW_BYTES, fileBytes.byteLength);
        const slice = fileBytes.subarray(start, end);
        const base64 = uint8ToBase64(slice);
        const chunkRef = doc(db, 'subjects', input.subjectId, 'resources', resourceId, 'chunks', `chunk-${String(i).padStart(3, '0')}`);
        await setDoc(chunkRef, {
          index: i,
          data: base64,
          sizeBytes: slice.byteLength,
          uploadedByUid: uid,
          createdAt: serverTimestamp(),
        });
      }
    }

    return resourceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `subjects/${input.subjectId}/resources/${resourceId}`);
  }
}

export async function deleteResourceItem(subjectId: string, resourceId: string): Promise<void> {
  const path = `subjects/${subjectId}/resources/${resourceId}`;
  try {
    const chunkSnap = await getDocs(
      query(collection(db, 'subjects', subjectId, 'resources', resourceId, 'chunks'), limit(60))
    );
    for (const cDoc of chunkSnap.docs) {
      await deleteDoc(cDoc.ref);
    }
    const batch = writeBatch(db);
    batch.delete(doc(db, 'subjects', subjectId, 'resources', resourceId));
    batch.update(doc(db, 'subjects', subjectId), {
      resourceCount: increment(-1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAdminProfile(profile: AdminProfile): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin sign-in is required.');

  const path = `adminProfiles/${profile.id}`;
  try {
    const payload: Record<string, unknown> = {
      order: Math.max(1, Math.min(5, Math.round(profile.order))),
      name: profile.name.trim().slice(0, 80),
      role: profile.role.trim().slice(0, 100),
      branch: profile.branch.trim().slice(0, 100),
      year: profile.year.trim().slice(0, 40),
      bio: profile.bio.trim().slice(0, 600),
      publicEmail: (profile.publicEmail || '').trim().slice(0, 160),
      contactHandle: (profile.contactHandle || '').trim().slice(0, 120),
      linkedinUrl: (profile.linkedinUrl || '').trim().slice(0, 240),
      githubUrl: (profile.githubUrl || '').trim().slice(0, 240),
      photoData: profile.photoData || '',
      updatedByUid: uid,
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'adminProfiles', profile.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addAuthorizedAdmin(input: {
  uid: string;
  email: string;
  displayName: string;
}): Promise<void> {
  const actorUid = auth.currentUser?.uid;
  if (!actorUid) throw new Error('Admin sign-in is required.');
  const cleanUid = input.uid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      email: input.email.trim().toLowerCase().slice(0, 160),
      displayName: input.displayName.trim().slice(0, 100),
      role: 'admin',
      addedByUid: actorUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAuthorizedAdmin(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAdminProfile(id: string): Promise<void> {
  await deleteDoc(doc(db, 'adminProfiles', id));
}
