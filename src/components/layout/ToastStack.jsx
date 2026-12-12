// src/components/layout/ToastStack.jsx
import React from 'react';
import { useMidas } from '../../context/MidasContext';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export default function ToastStack() {
  const { toast } = useMidas();
  if (!toast) return null;

  const icons = {
    success: <CheckCircle2 className="toast-icon" size={18} color="var(--success-soft)" />,
    error: <AlertCircle className="toast-icon" size={18} color="var(--danger-soft)" />,
    info: <Info className="toast-icon" size={18} color="var(--brand-soft)" />,
  };

  return (
    <div className="toast-stack">
      <div className={`toast ${toast.type}`}>
        {icons[toast.type] || icons.info}
        <div style={{ flex: 1 }}>
          <span className="toast-text">{toast.message}</span>
        </div>
      </div>
    </div>
  );
}
