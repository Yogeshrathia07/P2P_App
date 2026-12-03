import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { formatFileSize, validateFileToTransfer } from '../../services/files/fileValidation';
import {
  Upload,
  Download,
  FileText,
  FileCode,
  FileArchive,
  Image as ImageIcon,
  File,
  Loader2,
  HardDrive,
  Sparkles
} from 'lucide-react';

export default function FilesPanel() {
  const { files, activeTransfers, sendFileToPeers, connectedPeers, addToast } = useApp();
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const processSelectedFile = (file) => {
    const validation = validateFileToTransfer(file);
    if (!validation.valid) {
      addToast(validation.error, 'error');
      return;
    }
    sendFileToPeers(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleCreateSampleFile = () => {
    const sampleText = `%PDF-1.4
%PeerStudy Decentralised Collaborative Study Notes
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> /MediaBox [0 0 612 792] /Contents 5 0 R >> endobj
4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
5 0 obj << /Length 150 >> stream
BT
/F1 18 Tf
50 720 Td
(PeerStudy - P2P Lecture Notes) Tj
/F1 12 Tf
0 -30 Td
(Decentralised file transfer verified via WebRTC RTCDataChannel.) Tj
0 -20 Td
(Chunk size: 16KB. Backpressure threshold: 64KB. Zero cloud servers.) Tj
ET
endstream endobj
xref
0 6
0000000000 65535 f 
0000000067 00000 n 
0000000124 00000 n 
0000000187 00000 n 
0000000306 00000 n 
0000000373 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
575
%%EOF`;
    const file = new File([sampleText], 'Distributed_Systems_Lecture_Notes.pdf', { type: 'application/pdf' });
    processSelectedFile(file);
    addToast('Sample study notes generated and loaded into room!', 'success');
  };

  const getFileIcon = (fileType = '', fileName = '') => {
    if (fileType.startsWith('image/')) return <ImageIcon className="w-5 h-5 text-milano-600" />;
    if (fileType.includes('pdf') || fileName.endsWith('.pdf')) return <FileText className="w-5 h-5 text-rose-600" />;
    if (fileType.includes('zip') || fileType.includes('tar') || fileName.endsWith('.zip')) return <FileArchive className="w-5 h-5 text-amber-600" />;
    if (fileName.match(/\.(js|jsx|ts|tsx|py|cpp|c|java|html|css|json)$/)) return <FileCode className="w-5 h-5 text-emerald-600" />;
    return <File className="w-5 h-5 text-stone-500" />;
  };

  const handleDownload = (fileRecord) => {
    try {
      let downloadUrl = fileRecord.downloadUrl;
      if (!downloadUrl && fileRecord.blob) {
        downloadUrl = URL.createObjectURL(fileRecord.blob);
      }
      if (downloadUrl) {
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = fileRecord.fileName || 'download';
        a.click();
      } else {
        addToast('File data could not be retrieved', 'error');
      }
    } catch (err) {
      addToast('Failed to download file: ' + err.message, 'error');
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
      {/* Upload Banner / Dropzone - Compact & Flex-shrink-0 */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`flex-shrink-0 m-3 sm:m-4 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border-2 border-dashed transition flex flex-col items-center justify-center text-center cursor-pointer ${
          isDragging
            ? 'border-milano-500 bg-chiffon-100/90'
            : 'border-chiffon-300 hover:border-milano-400 bg-chiffon-50/60 hover:bg-chiffon-100/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          className="hidden"
        />
        <div className="w-10 h-10 rounded-2xl bg-milano-600 text-chiffon-200 flex items-center justify-center mb-2 shadow-milano">
          <Upload className="w-5 h-5" />
        </div>
        <div className="text-xs sm:text-sm font-bold text-stone-800">
          Click to upload or drag &amp; drop files here
        </div>
        <p className="text-[11px] text-stone-500 mt-0.5 max-w-sm">
          Stream directly through RTCDataChannel in 16KB chunks. Maximum file size: 50 MB.
        </p>
      </div>

      {/* Active Chunk Transfers */}
      {Object.keys(activeTransfers).length > 0 && (
        <div className="flex-shrink-0 px-4 sm:px-6 mb-3 space-y-2">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Active Transfers
          </h4>
          {Object.entries(activeTransfers).map(([fileId, transfer]) => (
            <div
              key={fileId}
              className="p-3 rounded-2xl bg-chiffon-50 border border-chiffon-200 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-bold text-stone-800 min-w-0">
                  <Loader2 className="w-3.5 h-3.5 text-milano-600 animate-spin flex-shrink-0" />
                  <span className="truncate max-w-[180px]">{transfer.fileName}</span>
                  <span className="text-[10px] text-milano-700 font-bold uppercase px-1.5 py-0.5 rounded bg-chiffon-200 flex-shrink-0">
                    {transfer.isOutgoing ? 'Sending' : 'Receiving'}
                  </span>
                </div>
                <span className="font-mono text-stone-600 font-bold text-[11px]">{transfer.progress}%</span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-milano-600 to-rose-600 rounded-full transition-all duration-200"
                  style={{ width: `${transfer.progress}%` }}
                />
              </div>

              <div className="flex justify-between text-[10px] text-stone-400 font-mono">
                <span>{formatFileSize(transfer.bytes || 0)}</span>
                <span>{formatFileSize(transfer.totalBytes || 0)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Shared Files List with min-h-0 and auto scroll */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 pb-4">
        <div className="flex items-center justify-between mb-2 sticky top-0 bg-white py-1 z-10">
          <h4 className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
            Available Room Files ({files.length})
          </h4>
          <button
            onClick={handleCreateSampleFile}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-milano-700 hover:text-milano-800 bg-chiffon-100 hover:bg-chiffon-200 border border-chiffon-300 px-2.5 py-1 rounded-xl transition"
            title="Create a sample study lecture PDF for immediate testing"
          >
            <Sparkles className="w-3 h-3 text-milano-600" />
            <span>Load Sample PDF</span>
          </button>
        </div>

        {files.length === 0 ? (
          <div className="text-center py-8 text-stone-400 space-y-2">
            <HardDrive className="w-8 h-8 mx-auto mb-1 text-stone-300" />
            <p className="text-xs font-medium">No files shared yet in this room.</p>
            <button
              onClick={handleCreateSampleFile}
              className="text-xs font-bold text-milano-600 hover:underline"
            >
              Click here to test sharing a sample lecture notes PDF
            </button>
          </div>
        ) : (
          <div className="divide-y divide-stone-100">
            {files.map((file) => (
              <div
                key={file.fileId}
                className="py-2.5 px-2 rounded-2xl hover:bg-stone-50 flex items-center justify-between transition gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="p-2 rounded-2xl bg-stone-100 flex-shrink-0">
                    {getFileIcon(file.fileType, file.fileName)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-stone-800 text-xs sm:text-sm truncate max-w-[180px] sm:max-w-xs">
                      {file.fileName}
                    </div>
                    <div className="text-[10px] text-stone-400 flex items-center gap-1.5 font-mono">
                      <span>{formatFileSize(file.fileSize)}</span>
                      <span>•</span>
                      <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => handleDownload(file)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-chiffon-100 hover:bg-chiffon-200 text-milano-900 border border-chiffon-300 text-xs font-bold transition shadow-xs flex-shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-milano-600" />
                  <span>Download</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
