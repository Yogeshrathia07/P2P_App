import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X, Upload, AlertCircle, Sparkles } from 'lucide-react';

export default function QRScannerModal({ isOpen, onClose, onScanSuccess }) {
  const [errorMsg, setErrorMsg] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef(null);
  const qrRegionId = 'qr-reader-region';

  useEffect(() => {
    if (!isOpen) return;

    let html5QrCode = null;

    const startCamera = async () => {
      try {
        setErrorMsg('');
        setIsScanning(true);
        html5QrCode = new Html5Qrcode(qrRegionId);
        scannerRef.current = html5QrCode;

        const cameras = await Html5Qrcode.getCameras();
        if (!cameras || cameras.length === 0) {
          setErrorMsg('No camera detected on this device. You can paste the code or upload an image instead.');
          setIsScanning(false);
          return;
        }

        const cameraId = cameras[cameras.length - 1].id; // Back camera on mobile, default on desktop

        await html5QrCode.start(
          cameraId,
          {
            fps: 10,
            qrbox: { width: 250, height: 250 }
          },
          (decodedText) => {
            stopCamera();
            onScanSuccess(decodedText);
            onClose();
          },
          (errorMessage) => {
            // Frame error - ignore
          }
        );
      } catch (err) {
        console.warn('Camera scan failed to start:', err);
        setErrorMsg('Camera access was denied or not supported. You can upload an image or paste the code directly.');
        setIsScanning(false);
      }
    };

    const timer = setTimeout(() => {
      startCamera();
    }, 150);

    return () => {
      clearTimeout(timer);
      stopCamera();
    };
  }, [isOpen]);

  const stopCamera = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (e) {
        // Ignore
      }
    }
    setIsScanning(false);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const html5QrCode = new Html5Qrcode('qr-file-region');
      const result = await html5QrCode.scanFile(file, true);
      stopCamera();
      onScanSuccess(result);
      onClose();
    } catch (err) {
      setErrorMsg('Could not detect a valid QR code in that image. Please try another image or paste code.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 flex flex-col">
        <div className="flex items-center justify-between pb-4 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-chiffon-100 text-milano-700 rounded-xl border border-chiffon-300">
              <Camera className="w-5 h-5 text-milano-600" />
            </div>
            <h3 className="font-bold text-slate-900 text-lg">Scan Invitation QR</h3>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 rounded-xl text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="my-4">
          <div
            id={qrRegionId}
            className="overflow-hidden rounded-2xl bg-chiffon-50/50 min-h-[260px] flex items-center justify-center relative border-2 border-dashed border-chiffon-300"
          >
            {!isScanning && !errorMsg && (
              <span className="text-sm font-medium text-stone-500">Initializing camera...</span>
            )}
          </div>
          <div id="qr-file-region" className="hidden"></div>

          {errorMsg && (
            <div className="mt-3 flex items-start gap-2 p-3.5 bg-chiffon-100 text-amber-950 text-xs rounded-2xl border border-chiffon-300">
              <AlertCircle className="w-4 h-4 text-milano-600 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-stone-100 flex flex-col gap-2">
          <label className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-chiffon-100 hover:bg-chiffon-200 text-milano-950 text-sm font-bold rounded-2xl cursor-pointer border border-chiffon-300/80 transition">
            <Upload className="w-4 h-4 text-milano-600" />
            <span>Upload QR Image instead</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />
          </label>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="w-full py-2.5 text-stone-500 hover:text-stone-700 text-sm font-bold transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
