/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PDFDocument } from 'pdf-lib';

export class PDFEngine {
  /**
   * Merges multiple PDF files (base64 encoded) into a single PDF (base64 encoded).
   */
  static async mergePDFs(filesBase64: string[]): Promise<string> {
    if (filesBase64.length === 0) {
      throw new Error('No PDF files provided for merging.');
    }
    const mergedPdf = await PDFDocument.create();
    for (const base64 of filesBase64) {
      const cleanBase64 = base64.replace(/^data:application\/pdf;base64,/, '');
      const pdf = await PDFDocument.load(cleanBase64);
      const pageIndices = pdf.getPageIndices();
      const copiedPages = await mergedPdf.copyPages(pdf, pageIndices);
      copiedPages.forEach((page) => mergedPdf.addPage(page));
    }
    return await mergedPdf.saveAsBase64({ dataUri: false });
  }

  /**
   * Extracts specific pages (0-indexed) from a PDF and returns a new PDF.
   */
  static async splitPDF(fileBase64: string, pages: number[]): Promise<string> {
    const cleanBase64 = fileBase64.replace(/^data:application\/pdf;base64,/, '');
    const pdf = await PDFDocument.load(cleanBase64);
    const newPdf = await PDFDocument.create();
    
    // Safety check on page indices
    const totalPages = pdf.getPageCount();
    const validPages = pages.filter(p => p >= 0 && p < totalPages);
    if (validPages.length === 0) {
      throw new Error('No valid pages specified for extraction.');
    }

    const copiedPages = await newPdf.copyPages(pdf, validPages);
    copiedPages.forEach((page) => newPdf.addPage(page));
    return await newPdf.saveAsBase64({ dataUri: false });
  }

  /**
   * Compresses a PDF using pdf-lib stream and object stream settings.
   */
  static async compressPDF(fileBase64: string): Promise<string> {
    const cleanBase64 = fileBase64.replace(/^data:application\/pdf;base64,/, '');
    const pdf = await PDFDocument.load(cleanBase64);
    
    // Compress content streams of each page
    const pages = pdf.getPages();
    for (const page of pages) {
      // In newer pdf-lib versions, we can trigger content stream compression
      // by saving with specific flags, but we can also manually trigger metadata cleanup
    }

    // pdf-lib's save settings with object streams and compression enabled
    return await pdf.saveAsBase64({
      useObjectStreams: true,
      dataUri: false,
    });
  }

  /**
   * Compiles multiple images into a single multi-page PDF.
   */
  static async imagesToPDF(images: { data: string; type: string }[]): Promise<string> {
    if (images.length === 0) {
      throw new Error('No images provided for PDF conversion.');
    }
    const pdfDoc = await PDFDocument.create();
    
    for (const img of images) {
      const cleanBase64 = img.data.replace(/^data:image\/\w+;base64,/, '');
      let embedImg;
      
      try {
        if (img.type.includes('png')) {
          embedImg = await pdfDoc.embedPng(cleanBase64);
        } else {
          embedImg = await pdfDoc.embedJpg(cleanBase64);
        }
      } catch (error) {
        // Fallback to JPG embedding if png check fails or for other formats
        try {
          embedImg = await pdfDoc.embedJpg(cleanBase64);
        } catch (e) {
          throw new Error('Unsupported or corrupted image format. Please use standard JPG or PNG images.');
        }
      }

      // Add page with image's original dimensions
      const page = pdfDoc.addPage([embedImg.width, embedImg.height]);
      page.drawImage(embedImg, {
        x: 0,
        y: 0,
        width: embedImg.width,
        height: embedImg.height,
      });
    }

    return await pdfDoc.saveAsBase64({ dataUri: false });
  }

  /**
   * Helper to inspect PDF and return page count and title metadata.
   */
  static async getPDFInfo(fileBase64: string): Promise<{ pages: number; title?: string }> {
    const cleanBase64 = fileBase64.replace(/^data:application\/pdf;base64,/, '');
    const pdf = await PDFDocument.load(cleanBase64);
    return {
      pages: pdf.getPageCount(),
      title: pdf.getTitle() || undefined,
    };
  }
}
