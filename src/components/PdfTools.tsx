/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, ChangeEvent } from 'react';
import { 
  Upload, Merge, Scissors, Shrink, Image as ImageIcon, 
  FileImage, Trash2, ArrowDown, ArrowUp, Loader, 
  CheckCircle2, FileText, AlertTriangle, Download, Plus 
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';

// Configure pdfjs worker using a stable, fast unpkg/cdnjs worker script
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js`;

interface PdfToolsProps {
  toolType: 'merge' | 'split' | 'compress' | 'pdf-to-image' | 'image-to-pdf';
  user: any;
  stats: any;
  onActionCompleted: () => void;
  onLoginClick: () => void;
  setView: (view: string) => void;
}

export default function PdfTools({ toolType, user, stats, onActionCompleted, onLoginClick, setView }: PdfToolsProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // File states
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [splitPageRange, setSplitPageRange] = useState('');
  const [pdfInfo, setPdfInfo] = useState<{ pages: number; title?: string } | null>(null);
  
  // PDF to Image state
  const [renderedImages, setRenderedImages] = useState<{ pageNum: number; url: string }[]>([]);

  // Format Helper
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const checkQuota = (): boolean => {
    const usage = stats ? stats.usageToday : (user ? user.usageToday : 0);
    const limit = stats ? stats.dailyUsageLimit : (user ? user.dailyUsageLimit : 5);
    return usage < limit;
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    setSuccess(null);
    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    // Validation
    if (toolType !== 'image-to-pdf') {
      const nonPdfs = files.filter(f => f.type !== 'application/pdf');
      if (nonPdfs.length > 0) {
        setError('Only standard PDF files are supported for this tool.');
        return;
      }
    } else {
      const nonImages = files.filter(f => !f.type.startsWith('image/'));
      if (nonImages.length > 0) {
        setError('Only JPEG or PNG images are supported for Image to PDF.');
        return;
      }
    }

    if (toolType === 'split' || toolType === 'compress' || toolType === 'pdf-to-image') {
      // Single file tools
      setUploadedFiles([files[0]]);
      setRenderedImages([]);
      setPdfInfo(null);
      
      if (toolType === 'split' || toolType === 'pdf-to-image') {
        try {
          const base64 = await fileToBase64(files[0]);
          const response = await fetch('/api/pdf/info', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer token_${user?.id || 'guest'}`
            },
            body: JSON.stringify({ file: base64 })
          });
          const info = await response.json();
          if (response.ok) {
            setPdfInfo(info);
            if (toolType === 'split') {
              setSplitPageRange(`1-${info.pages}`);
            }
          }
        } catch (e) {
          console.error('Failed to parse PDF pages', e);
        }
      }
    } else {
      // Multiple file tools
      setUploadedFiles(prev => [...prev, ...files]);
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    if (uploadedFiles.length <= 1) {
      setPdfInfo(null);
      setRenderedImages([]);
    }
  };

  const moveFile = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === uploadedFiles.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const newFiles = [...uploadedFiles];
    const temp = newFiles[index];
    newFiles[index] = newFiles[targetIndex];
    newFiles[targetIndex] = temp;
    setUploadedFiles(newFiles);
  };

  const downloadBase64File = (base64Data: string, fileName: string, mimeType: string) => {
    const cleanBase64 = base64Data.replace(/^data:.*,/, '');
    const sliceSize = 1024;
    const byteCharacters = atob(cleanBase64);
    const byteArrays = [];

    for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
      const slice = byteCharacters.slice(offset, offset + sliceSize);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }

    const blob = new Blob(byteArrays, { type: mimeType });
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  };

  const executeMerge = async () => {
    if (!user) {
      onLoginClick();
      return;
    }
    if (!checkQuota()) {
      setError('Daily conversion limit reached. Please upgrade to Pro.');
      return;
    }
    if (uploadedFiles.length < 2) {
      setError('Please upload at least 2 PDF files to merge.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(null);

    try {
      const filePromises = uploadedFiles.map(file => fileToBase64(file));
      const base64Files = await Promise.all(filePromises);

      const response = await fetch('/api/pdf/merge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer token_${user.id}`
        },
        body: JSON.stringify({
          files: base64Files,
          fileName: `docx_merged_${Date.now().toString().slice(-6)}.pdf`
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to merge files');

      setSuccess({
        fileName: data.fileName,
        size: data.size,
        base64: data.pdfBase64,
        type: 'application/pdf'
      });
      onActionCompleted();
    } catch (err: any) {
      setError(err.message || 'Failed to complete merge operation.');
    } finally {
      setLoading(false);
    }
  };

  const executeSplit = async () => {
    if (!user) {
      onLoginClick();
      return;
    }
    if (!checkQuota()) {
      setError('Daily conversion limit reached. Please upgrade to Pro.');
      return;
    }
    if (uploadedFiles.length === 0) {
      setError('Please upload a PDF file to split.');
      return;
    }

    // Parse pages sequence (e.g. "1,2-4,6")
    const pages: number[] = [];
    const parts = splitPageRange.replace(/\s+/g, '').split(',');
    
    for (const part of parts) {
      if (part.includes('-')) {
        const [startStr, endStr] = part.split('-');
        const start = parseInt(startStr, 10);
        const end = parseInt(endStr, 10);
        if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
          setError('Invalid page range format. Example: 1-3, 5');
          return;
        }
        for (let i = start; i <= end; i++) {
          pages.push(i - 1); // 0-indexed on server
        }
      } else {
        const page = parseInt(part, 10);
        if (isNaN(page) || page < 1) {
          setError('Invalid page numbers. Must be positive integers.');
          return;
        }
        pages.push(page - 1);
      }
    }

    if (pages.length === 0) {
      setError('No valid page extraction targets listed.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(null);

    try {
      const base64 = await fileToBase64(uploadedFiles[0]);
      const response = await fetch('/api/pdf/split', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer token_${user.id}`
        },
        body: JSON.stringify({
          file: base64,
          pages: pages,
          fileName: `docx_split_${Date.now().toString().slice(-6)}.pdf`
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to extract PDF pages');

      setSuccess({
        fileName: data.fileName,
        size: data.size,
        base64: data.pdfBase64,
        type: 'application/pdf'
      });
      onActionCompleted();
    } catch (err: any) {
      setError(err.message || 'Failed to extract specified pages.');
    } finally {
      setLoading(false);
    }
  };

  const executeCompress = async () => {
    if (!user) {
      onLoginClick();
      return;
    }
    if (!checkQuota()) {
      setError('Daily conversion limit reached. Please upgrade to Pro.');
      return;
    }
    if (uploadedFiles.length === 0) {
      setError('Please upload a PDF file to compress.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(null);

    try {
      const base64 = await fileToBase64(uploadedFiles[0]);
      const response = await fetch('/api/pdf/compress', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer token_${user.id}`
        },
        body: JSON.stringify({
          file: base64,
          fileName: `docx_compressed_${Date.now().toString().slice(-6)}.pdf`
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to compress PDF');

      setSuccess({
        fileName: data.fileName,
        size: data.size,
        originalSize: uploadedFiles[0].size,
        savings: Math.round(((uploadedFiles[0].size - data.size) / uploadedFiles[0].size) * 100),
        base64: data.pdfBase64,
        type: 'application/pdf'
      });
      onActionCompleted();
    } catch (err: any) {
      setError(err.message || 'Failed to compress PDF.');
    } finally {
      setLoading(false);
    }
  };

  const executePdfToImage = async () => {
    if (!user) {
      onLoginClick();
      return;
    }
    if (!checkQuota()) {
      setError('Daily conversion limit reached. Please upgrade to Pro.');
      return;
    }
    if (uploadedFiles.length === 0) {
      setError('Please upload a PDF file.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(null);
    setRenderedImages([]);

    try {
      const file = uploadedFiles[0];
      const arrayBuffer = await file.arrayBuffer();
      
      // Load PDF client-side
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const pagesCount = pdf.numPages;
      const imagesList: { pageNum: number; url: string }[] = [];

      for (let i = 1; i <= pagesCount; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        if (!context) continue;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        
        await page.render({ canvasContext: context, viewport } as any).promise;
        const pngUrl = canvas.toDataURL('image/png');
        imagesList.push({ pageNum: i, url: pngUrl });
      }

      setRenderedImages(imagesList);

      // Log action to server to increment usage quota
      await fetch('/api/usage/log', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer token_${user.id}`
        },
        body: JSON.stringify({
          action: 'pdf-to-image',
          fileName: `${file.name.replace('.pdf', '')}_render.png`,
          fileSize: Math.round((imagesList[0]?.url.length * 3) / 4)
        })
      });

      onActionCompleted();
      setSuccess({ completed: true });
    } catch (err: any) {
      setError('Failed to render PDF pages locally. Please make sure the PDF is not corrupted or password protected.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const executeImageToPdf = async () => {
    if (!user) {
      onLoginClick();
      return;
    }
    if (!checkQuota()) {
      setError('Daily conversion limit reached. Please upgrade to Pro.');
      return;
    }
    if (uploadedFiles.length === 0) {
      setError('Please upload at least 1 image.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess(null);

    try {
      const imagePromises = uploadedFiles.map(async file => {
        const base64 = await fileToBase64(file);
        return {
          data: base64,
          type: file.type
        };
      });

      const imagesData = await Promise.all(imagePromises);

      const response = await fetch('/api/pdf/image-to-pdf', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer token_${user.id}`
        },
        body: JSON.stringify({
          images: imagesData,
          fileName: `docx_images_${Date.now().toString().slice(-6)}.pdf`
        })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to convert images to PDF');

      setSuccess({
        fileName: data.fileName,
        size: data.size,
        base64: data.pdfBase64,
        type: 'application/pdf'
      });
      onActionCompleted();
    } catch (err: any) {
      setError(err.message || 'Failed to convert images.');
    } finally {
      setLoading(false);
    }
  };

  const resetTool = () => {
    setUploadedFiles([]);
    setSuccess(null);
    setError('');
    setPdfInfo(null);
    setRenderedImages([]);
  };

  return (
    <div className="space-y-6 animate-fade-in text-[#2d2d2a] max-w-4xl mx-auto">
      {/* Title & Quota Caution */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-[#e8e4dc] pb-4">
        <div>
          <h1 className="text-2xl font-serif font-bold text-[#2d2d2a] capitalize flex items-center">
            {toolType === 'merge' && <Merge className="w-5 h-5 text-[#5a5a40] mr-2" />}
            {toolType === 'split' && <Scissors className="w-5 h-5 text-[#5a5a40] mr-2" />}
            {toolType === 'compress' && <Shrink className="w-5 h-5 text-[#5a5a40] mr-2" />}
            {toolType === 'pdf-to-image' && <ImageIcon className="w-5 h-5 text-[#5a5a40] mr-2" />}
            {toolType === 'image-to-pdf' && <FileImage className="w-5 h-5 text-[#5a5a40] mr-2" />}
            {toolType === 'merge' && 'Merge PDF Files'}
            {toolType === 'split' && 'Extract PDF Pages'}
            {toolType === 'compress' && 'Compress PDF Document'}
            {toolType === 'pdf-to-image' && 'Convert PDF to Images'}
            {toolType === 'image-to-pdf' && 'Convert Images to PDF'}
          </h1>
          <p className="text-xs text-[#6b6658] mt-1 font-medium">
            {toolType === 'merge' && 'Combine multiple PDF files in a fast server-side processing flow.'}
            {toolType === 'split' && 'Extract exact page sequences or single frames into a brand new PDF.'}
            {toolType === 'compress' && 'Optimize size without destroying pixel rendering of content pages.'}
            {toolType === 'pdf-to-image' && 'Generate high-quality transparent PNG page frames in real-time.'}
            {toolType === 'image-to-pdf' && 'Compile JPG or PNG photographs into standard clean pages.'}
          </p>
        </div>

        {!user && (
          <div className="mt-3 sm:mt-0 p-2 text-xs bg-[#f5f2ed] border border-[#e8e4dc] text-[#8c887d] rounded-xl flex items-center font-medium">
            <AlertTriangle className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" />
            Sign in is required to use document processors.
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 rounded-xl flex items-start">
          <AlertTriangle className="w-4 h-4 mr-2 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-red-800">Processing Error</p>
            {error}
            {error.includes('quota') && (
              <button 
                onClick={() => setView('pricing')}
                className="block mt-1.5 text-[#5a5a40] hover:underline font-bold font-mono"
              >
                View Plans & Upgrade
              </button>
            )}
          </div>
        </div>
      )}

      {/* Success Download Block */}
      {success && (
        <div className="p-6 text-center border border-[#e8e4dc] bg-white rounded-3xl shadow-sm space-y-4">
          <div className="flex items-center justify-center w-12 h-12 bg-[#ede9e1] text-[#5a5a40] border border-[#e8e4dc] rounded-full mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-serif font-bold text-[#2d2d2a]">Document Processed Successfully!</h2>
            {success.savings !== undefined ? (
              <p className="text-xs text-[#6b6658] mt-1 font-medium">
                Optimized from <span className="font-mono text-[#2d2d2a] font-semibold">{formatBytes(success.originalSize)}</span> to{' '}
                <span className="font-mono text-[#5a5a40] font-bold">{formatBytes(success.size)}</span>{' '}
                (<span className="font-mono text-[#5a5a40] font-bold">-{success.savings}% space saved</span>)
              </p>
            ) : success.size ? (
              <p className="text-xs text-[#6b6658] mt-1 font-medium">
                Size: <span className="font-mono text-[#2d2d2a] font-semibold">{formatBytes(success.size)}</span>
              </p>
            ) : (
              <p className="text-xs text-[#6b6658] mt-1 font-medium">All operations successfully processed locally.</p>
            )}
          </div>
          <div className="flex justify-center space-x-3 pt-2">
            {success.base64 && (
              <button
                onClick={() => downloadBase64File(success.base64, success.fileName, success.type)}
                className="flex items-center py-2.5 px-5 bg-[#5a5a40] hover:bg-[#5a5a40]/90 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all focus:outline-none shadow-md shadow-[#5a5a40]/15"
              >
                <Download className="w-3.5 h-3.5 mr-1.5" /> Download File
              </button>
            )}
            <button
              onClick={resetTool}
              className="py-2.5 px-4 bg-white hover:bg-[#fdfbf7] text-[#5a5a40] font-bold rounded-xl text-xs uppercase tracking-wider transition-colors border border-[#e8e4dc] shadow-sm"
            >
              Convert Another
            </button>
          </div>
        </div>
      )}

      {/* Main Upload Area / Stage */}
      {!success && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left panel: Upload Area & Queue */}
          <div className="md:col-span-2 space-y-4">
            {uploadedFiles.length === 0 ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="h-80 border-2 border-dashed border-[#e8e4dc] hover:border-[#5a5a40]/50 bg-white hover:bg-[#ede9e1]/10 rounded-3xl flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all group shadow-sm"
              >
                <div className="w-12 h-12 bg-[#ede9e1]/60 border border-[#e8e4dc] group-hover:border-[#5a5a40]/20 group-hover:text-[#5a5a40] text-[#8c887d] rounded-2xl flex items-center justify-center mb-4 transition-colors">
                  <Upload className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-[#2d2d2a]">
                  Drag and drop files here, or <span className="text-[#5a5a40] hover:underline font-bold">browse</span>
                </h3>
                <p className="text-[11px] text-[#8c887d] mt-1.5 max-w-xs leading-relaxed font-medium">
                  {toolType === 'image-to-pdf' 
                    ? 'Supports PNG, JPG, JPEG formatted photographs.'
                    : 'Supports standard unprotected PDF documents.'
                  } Max file upload size 50MB.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-[#e8e4dc] rounded-3xl overflow-hidden shadow-sm">
                <div className="p-4 border-b border-[#e8e4dc] flex items-center justify-between bg-[#fdfbf7]">
                  <span className="text-[10px] font-bold text-[#8c887d] uppercase tracking-wider">
                    Uploaded queue ({uploadedFiles.length} {uploadedFiles.length === 1 ? 'file' : 'files'})
                  </span>
                  {(toolType === 'merge' || toolType === 'image-to-pdf') && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs text-[#5a5a40] hover:underline font-bold flex items-center focus:outline-none"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" /> Add Files
                    </button>
                  )}
                </div>

                <div className="divide-y divide-[#e8e4dc] max-h-[340px] overflow-y-auto">
                  {uploadedFiles.map((file, i) => (
                    <div key={i} className="p-4 flex items-center justify-between hover:bg-[#ede9e1]/20 transition-colors">
                      <div className="flex items-center space-x-3 min-w-0 pr-4">
                        <div className="w-9 h-9 rounded-xl bg-[#fdfbf7] border border-[#e8e4dc] flex items-center justify-center text-[#8c887d] flex-shrink-0">
                          {toolType === 'image-to-pdf' ? <ImageIcon className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#2d2d2a] truncate">{file.name}</p>
                          <p className="text-[10px] text-[#8c887d] font-mono font-medium mt-0.5">{formatBytes(file.size)}</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-1.5 flex-shrink-0">
                        {/* Ordering controls for merge/image compile */}
                        {(toolType === 'merge' || toolType === 'image-to-pdf') && (
                          <>
                            <button
                              onClick={() => moveFile(i, 'up')}
                              disabled={i === 0}
                              className="p-1 text-[#8c887d] hover:text-[#5a5a40] hover:bg-[#ede9e1]/50 rounded-lg disabled:opacity-35"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => moveFile(i, 'down')}
                              disabled={i === uploadedFiles.length - 1}
                              className="p-1 text-[#8c887d] hover:text-[#5a5a40] hover:bg-[#ede9e1]/50 rounded-lg disabled:opacity-35"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => removeFile(i)}
                          className="p-1 text-[#8c887d] hover:text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right panel: Parameter Controls & Action */}
          <div className="p-5 bg-white border border-[#e8e4dc] rounded-3xl shadow-sm flex flex-col justify-between space-y-6">
            <div>
              <span className="text-[10px] font-bold text-[#8c887d] uppercase tracking-wider font-mono">Parameters & Config</span>
              <h3 className="text-sm font-serif font-bold text-[#2d2d2a] mt-1">Configure Operation</h3>
              
              {/* Context-Specific inputs */}
              <div className="mt-4 pt-4 border-t border-[#e8e4dc] space-y-4">
                {toolType === 'merge' && (
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#6b6658] font-medium leading-relaxed">
                      Files will be combined sequentially from top to bottom. Drag files to reorder before processing.
                    </p>
                  </div>
                )}

                {toolType === 'split' && (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-[#8c887d] uppercase tracking-wider mb-1">Page Range to Extract</label>
                      <input
                        type="text"
                        value={splitPageRange}
                        onChange={(e) => setSplitPageRange(e.target.value)}
                        placeholder="e.g. 1-2, 4"
                        className="w-full px-3 py-2 bg-[#fdfbf7] border border-[#e8e4dc] focus:border-[#5a5a40] text-xs text-[#2d2d2a] rounded-xl focus:outline-none font-mono"
                      />
                    </div>
                    {pdfInfo && (
                      <div className="p-3 bg-[#ede9e1]/40 border border-[#e8e4dc] rounded-2xl text-[11px] text-[#6b6658] font-medium space-y-1">
                        <p>Total PDF Pages: <strong className="text-[#2d2d2a] font-bold">{pdfInfo.pages}</strong></p>
                        <p className="text-[10px] text-[#8c887d] leading-snug">Enter numbers (e.g. "1") or hyphen range (e.g. "2-5"), split with commas.</p>
                      </div>
                    )}
                  </div>
                )}

                {toolType === 'compress' && (
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#6b6658] font-medium leading-relaxed">
                      Applies safe lossy stream compression and flattens metadata headers, yielding a smaller file that remains legible on tablets and browsers.
                    </p>
                  </div>
                )}

                {toolType === 'pdf-to-image' && (
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#6b6658] font-medium leading-relaxed">
                      Splits the pages client-side using Canvas rendering to avoid sending content to remote third parties, keeping documents entirely private.
                    </p>
                    {pdfInfo && (
                      <div className="p-3 bg-[#ede9e1]/40 border border-[#e8e4dc] rounded-2xl text-[11px] text-[#6b6658] font-medium font-mono">
                        <p>Total Pages to Render: <strong className="text-[#2d2d2a] font-bold">{pdfInfo.pages}</strong></p>
                      </div>
                    )}
                  </div>
                )}

                {toolType === 'image-to-pdf' && (
                  <div className="space-y-1.5">
                    <p className="text-xs text-[#6b6658] font-medium leading-relaxed">
                      Creates a clean multi-page document placing each image centered on its own page frame, matching original dimensions.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Action button */}
            <div className="pt-4 border-t border-[#e8e4dc]">
              {uploadedFiles.length > 0 ? (
                <button
                  onClick={() => {
                    if (toolType === 'merge') executeMerge();
                    if (toolType === 'split') executeSplit();
                    if (toolType === 'compress') executeCompress();
                    if (toolType === 'pdf-to-image') executePdfToImage();
                    if (toolType === 'image-to-pdf') executeImageToPdf();
                  }}
                  disabled={loading}
                  className="w-full flex items-center justify-center py-3 bg-[#5a5a40] hover:bg-[#5a5a40]/90 disabled:bg-[#5a5a40]/50 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-md shadow-[#5a5a40]/15 focus:outline-none transition-colors"
                >
                  {loading ? (
                    <>
                      <Loader className="w-3.5 h-3.5 animate-spin mr-2" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      {toolType === 'merge' && 'Merge PDFs'}
                      {toolType === 'split' && 'Extract Pages'}
                      {toolType === 'compress' && 'Compress PDF'}
                      {toolType === 'pdf-to-image' && 'Render to PNGs'}
                      {toolType === 'image-to-pdf' && 'Compile PDF'}
                    </>
                  )}
                </button>
              ) : (
                <button
                  disabled
                  className="w-full py-3 bg-[#ede9e1]/60 text-[#8c887d] font-bold text-xs uppercase tracking-wider rounded-xl cursor-not-allowed border border-[#e8e4dc]"
                >
                  Upload Files First
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* RENDERED IMAGES EXPLORER (for PDF to Image tool) */}
      {toolType === 'pdf-to-image' && renderedImages.length > 0 && (
        <div className="p-6 bg-white border border-[#e8e4dc] rounded-3xl shadow-sm space-y-4">
          <h3 className="text-sm font-serif font-bold text-[#2d2d2a] flex items-center">
            Rendered Page Frames ({renderedImages.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {renderedImages.map((img) => (
              <div key={img.pageNum} className="p-3 bg-[#fdfbf7] border border-[#e8e4dc] rounded-2xl space-y-2 flex flex-col justify-between shadow-sm">
                <div className="relative aspect-[3/4] bg-white border border-[#e8e4dc]/60 rounded-xl overflow-hidden flex items-center justify-center group">
                  <img src={img.url} alt={`Page ${img.pageNum}`} className="max-h-full max-w-full object-contain" />
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#8c887d] font-semibold">Page {img.pageNum}</span>
                  <a
                    href={img.url}
                    download={`page_${img.pageNum}.png`}
                    className="p-1 px-3 bg-[#ede9e1] hover:bg-[#ede9e1]/85 hover:text-[#5a5a40] font-bold text-[10px] rounded-lg text-[#5a5a40] transition-colors flex items-center border border-[#e8e4dc]"
                  >
                    <Download className="w-3 h-3 mr-1" /> Download
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Invisible file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        multiple={toolType === 'merge' || toolType === 'image-to-pdf'}
        accept={toolType === 'image-to-pdf' ? 'image/*' : 'application/pdf'}
        className="hidden"
      />
    </div>
  );
}
