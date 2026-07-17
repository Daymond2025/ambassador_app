'use client';

import { ReactNode } from 'react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export default function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  if (!open) return null;

  return (
    <div className="overlay">
      <div className="dim" onClick={onClose} />
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        {title && (
          <div className="sheet-head">
            <h2>{title}</h2>
            <button className="xbtn" onClick={onClose} aria-label="Fermer">
              ✕
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
