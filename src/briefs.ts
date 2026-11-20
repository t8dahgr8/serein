import type { Season } from './seasonalData';

export type Brief = {
  id: string;
  created: string;
  kind: 'commission' | 'contact';
  name: string;
  email: string;
  message: string;
  configuration: {
    collection?: Season;
    object: string;
    material: string;
    color: string;
    quantity: number;
    size: number;
  };
  fileName?: string;
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('serein.print-briefs', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('briefs', { keyPath: 'id' });
      request.result.createObjectStore('models');
    };
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => reject(request.error);
  });
}

export async function saveBrief(brief: Brief, model: File | null): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(['briefs', 'models'], 'readwrite');
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new Error('Unable to save this brief.'));
      transaction.objectStore('briefs').add(brief);
      if (model) transaction.objectStore('models').add(model, brief.id);
    });
  } finally {
    database.close();
  }
}

async function read<T>(store: string, requestFor: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = requestFor(database.transaction(store).objectStore(store));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

export async function listBriefs(): Promise<Brief[]> {
  const briefs = await read<Brief[]>('briefs', store => store.getAll());
  return briefs.sort((a, b) => b.created.localeCompare(a.created));
}

export async function downloadModel(brief: Brief): Promise<void> {
  const file = await read<File | undefined>('models', store => store.get(brief.id));
  if (!file) throw new Error('The model could not be found in this browser.');
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = brief.fileName || file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
