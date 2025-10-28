import React from 'react';
import { User } from '@supabase/supabase-js';

interface AuthDebugProps {
  user: User | null;
  loading: boolean;
  isSupabaseAvailable?: boolean;
  authError?: string | null;
}

export const AuthDebug: React.FC<AuthDebugProps> = ({ 
  user, 
  loading, 
  isSupabaseAvailable = true,
  authError 
}) => {
  // Always show this in development mode or when there's an error
  if (process.env.NODE_ENV !== 'development' && !authError) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 bg-gray-900 border border-gray-600 rounded-lg p-3 z-50 max-w-xs">
      <div className="text-xs text-gray-300 space-y-1">
        <div><strong>Auth Status:</strong></div>
        <div>Loading: {loading ? 'true' : 'false'}</div>
        <div>Supabase: {isSupabaseAvailable ? '✅ Connected' : '❌ Unavailable'}</div>
        <div>User: {user ? user.email : 'null'}</div>
        <div>User ID: {user?.id || 'null'}</div>
        {authError && (
          <div className="text-yellow-400 mt-2">
            <strong>Error:</strong><br />
            {authError}
          </div>
        )}
      </div>
    </div>
  );
};