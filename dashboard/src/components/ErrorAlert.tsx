// ============================================================
// WHY THIS FILE EXISTS — ERROR FEEDBACK COMPONENT
//
// Renders standard alerts for network or validation failures,
// styled with deep red/orange palettes to contrast with the dark theme.
// ============================================================

import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

interface ErrorAlertProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({ message, onRetry }) => {
  return (
    <div className="rounded-xl border border-red-500/20 bg-red-950/20 p-6 backdrop-blur-sm max-w-xl mx-auto my-8">
      <div className="flex items-start space-x-4">
        <div className="p-2 bg-red-500/10 rounded-lg text-red-400 shrink-0">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div className="flex-1 space-y-1">
          <h3 className="text-lg font-semibold text-red-200">Request Action Failed</h3>
          <p className="text-slate-300 text-sm leading-relaxed">{message}</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="mt-4 flex items-center space-x-2 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Action Request</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ErrorAlert;
