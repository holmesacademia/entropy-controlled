import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';

// Import worker using Vite's ?worker syntax to bundle it correctly
// @ts-ignore - worker import
import PdfWorker from 'pdfjs-dist/build/pdf.worker.mjs?worker';

// Configure worker
GlobalWorkerOptions.workerPort = new PdfWorker();

export async function extractTextFromPdf(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  // Use standard font data to avoid font loading errors if possible, though for text extraction it might not be critical
  const pdf = await getDocument({ 
    data: arrayBuffer,
    // Use the worker port we configured
    // workerPort: new PdfWorker() // Alternatively can pass here, but GlobalWorkerOptions is standard
  }).promise;
  
  let fullText = '';

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => item.str)
      .join(' ');
    fullText += pageText + '\n\n';
  }

  return fullText.trim();
}
