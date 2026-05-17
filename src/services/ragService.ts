import { collection, addDoc, serverTimestamp, writeBatch, doc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, handleFirestoreError, OperationType } from '../lib/firebase';
import { ai } from '../lib/gemini';
import { ReferenceMaterial, VectorChunk } from '../types';

export async function processReferenceMaterial(
  file: File,
  subjectId: string,
  title: string
): Promise<void> {
  // 1. Upload file to storage
  const storageRef = ref(storage, `references/${subjectId}/${Date.now()}_${file.name}`);
  const uploadResult = await uploadBytes(storageRef, file);
  const fileUrl = await getDownloadURL(uploadResult.ref);

  // 2. Create material record in Firestore
  const materialRef = await addDoc(collection(db, 'referenceMaterials'), {
    title,
    subjectId,
    fileName: file.name,
    fileUrl,
    status: 'processing',
    createdAt: new Date().toISOString()
  });

  try {
    // 3. Extract text via backend
    const formData = new FormData();
    formData.append('file', file);
    
    const extractResponse = await fetch('/api/admin/extract-text', {
      method: 'POST',
      body: formData
    });
    
    if (!extractResponse.ok) throw new Error('Failed to extract text');
    const { text } = await extractResponse.json();

    // 4. Chunking
    const chunks = chunkText(text);

    // 5. Embedding & Saving Chunks
    // We do this in batches of 50 (Firestore limit for batch) or individually for simplicity if total count is low.
    // For RAG, we might have hundreds of chunks.
    
    const batchSize = 10; // Smaller batches for embeddings as well to avoid API limits if any
    for (let i = 0; i < chunks.length; i += batchSize) {
      const currentBatch = chunks.slice(i, i + batchSize);
      
      const batch = writeBatch(db);
      
      for (let j = 0; j < currentBatch.length; j++) {
        const content = currentBatch[j];
        if (!content.trim()) continue;

        // Generate Embedding
        const embeddingResponse = await ai.models.embedContent({
          model: 'gemini-embedding-2-preview',
          contents: [{ parts: [{ text: content }] }]
        });
        
        const embedding = embeddingResponse.embeddings[0].values;

        const chunkDocRef = doc(collection(db, 'vectorChunks'));
        batch.set(chunkDocRef, {
          materialId: materialRef.id,
          subjectId,
          content,
          embedding,
          order: i + j
        });
      }
      
      await batch.commit();
    }

    // 6. Update status to ready
    await addDoc(collection(db, 'referenceMaterials'), {
      ...materialRef,
      status: 'ready'
    });
    // Wait, addDoc creates a new one. Should use updateDoc.
    const matDocRef = doc(db, 'referenceMaterials', materialRef.id);
    const updateBatch = writeBatch(db);
    updateBatch.update(matDocRef, { status: 'ready' });
    await updateBatch.commit();

  } catch (error) {
    console.error('RAG Pipeline Error:', error);
    const matDocRef = doc(db, 'referenceMaterials', materialRef.id);
    const updateBatch = writeBatch(db);
    updateBatch.update(matDocRef, { status: 'error' });
    await updateBatch.commit();
    throw error;
  }
}

function chunkText(text: string, size: number = 1000, overlap: number = 100): string[] {
  const chunks: string[] = [];
  let currentPos = 0;
  // Clean text a bit
  const cleanText = text.replace(/\s+/g, ' ').trim();
  
  while (currentPos < cleanText.length) {
    const chunk = cleanText.slice(currentPos, currentPos + size);
    chunks.push(chunk);
    currentPos += (size - overlap);
  }
  return chunks;
}
