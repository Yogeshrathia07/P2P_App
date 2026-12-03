import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, AlertCircle } from 'lucide-react';

export default function SafeQRCode({ value, size = 180, level = 'L', className = '' }) {
  if (!value || typeof value !== 'string') {
    return (
      <div
        className={`flex flex-col items-center justify-center p-4 text-stone-400 bg-stone-50 rounded-2xl border border-stone-200 ${className}`}
        style={{ width: size, height: size }}
      >
        <QrCode className="w-8 h-8 mb-1 opacity-50" />
        <span className="text-[10px]">Generating QR...</span>
      </div>
    );
  }

  // Safe boundary check: QR codes have a strict maximum capacity
  if (value.length > 2800) {
    return (
      <div
        className={`flex flex-col items-center justify-center p-3 text-center bg-chiffon-50 border border-chiffon-300 rounded-2xl text-stone-600 ${className}`}
        style={{ width: size, minHeight: size }}
      >
        <AlertCircle className="w-6 h-6 text-milano-600 mb-1" />
        <span className="text-xs font-bold text-stone-800">Token Ready Below</span>
        <span className="text-[10px] text-stone-500 mt-1 leading-snug">
          Token is large for camera QR. Please use the <strong>Copy Token</strong> button below.
        </span>
      </div>
    );
  }

  try {
    return (
      <QRCodeSVG
        value={value}
        size={size}
        level={level}
        includeMargin={true}
        className={className}
      />
    );
  } catch (err) {
    console.warn('QR Code rendering fallback:', err);
    return (
      <div
        className={`flex flex-col items-center justify-center p-3 text-center bg-stone-100 rounded-2xl ${className}`}
        style={{ width: size, height: size }}
      >
        <QrCode className="w-8 h-8 text-stone-400 mb-1" />
        <span className="text-[10px] text-stone-500">Use Copy Token below</span>
      </div>
    );
  }
}
