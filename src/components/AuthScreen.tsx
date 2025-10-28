import React, { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { LoginScreen } from './LoginScreen';
import { RegistrationScreen } from './RegistrationScreen';

interface AuthScreenProps {
  user: User | null;
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (email: string, password: string, name: string) => Promise<void>;
  onSkipAuth: () => void;
  isSupabaseAvailable: boolean;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  user,
  onLogin,
  onRegister,
  onSkipAuth,
  isSupabaseAvailable,
}) => {
  const [isRegistering, setIsRegistering] = useState(false);

  // If user is already logged in, don't show auth screens
  if (user) {
    return null;
  }

  if (isRegistering) {
    return (
      <RegistrationScreen
        onRegister={onRegister}
        onSwitchToLogin={() => setIsRegistering(false)}
        onSkipAuth={onSkipAuth}
        isSupabaseAvailable={isSupabaseAvailable}
      />
    );
  }

  return (
    <LoginScreen
      onLogin={onLogin}
      onSwitchToRegister={() => setIsRegistering(true)}
      onSkipAuth={onSkipAuth}
      isSupabaseAvailable={isSupabaseAvailable}
    />
  );
};
