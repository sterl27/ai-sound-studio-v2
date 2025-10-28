import React, { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Mail, LogOut } from 'lucide-react';

interface AuthModalProps {
  user: User | null;
  onSignIn: (email: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onSkipAuth?: () => void;
  isSupabaseAvailable?: boolean;
  authError?: string | null;
}

export const AuthModal: React.FC<AuthModalProps> = ({ 
  user, 
  onSignIn, 
  onSignOut, 
  onSkipAuth,
  isSupabaseAvailable = true,
  authError: externalAuthError
}) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [showModal, setShowModal] = useState(true);

  // Debug logging
  console.log('AuthModal render:', { 
    user: user?.email || 'null', 
    showModal, 
    isSupabaseAvailable,
    authError: externalAuthError
  });
  
  // Show warning if Supabase is not available
  useEffect(() => {
    if (!isSupabaseAvailable && externalAuthError) {
      setMessage(`⚠️ ${externalAuthError}`);
    }
  }, [isSupabaseAvailable, externalAuthError]);

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSignIn = async () => {
    const trimmedEmail = email.trim();
    
    if (!trimmedEmail) {
      setMessage('Please enter an email address.');
      return;
    }

    if (!validateEmail(trimmedEmail)) {
      setMessage('Please enter a valid email address.');
      return;
    }

    setIsLoading(true);
    setMessage('Sending magic link...');
    
    try {
      await onSignIn(trimmedEmail);
      setMessage('✅ Magic link sent! Check your email and click the link to sign in.');
      setEmail(''); // Clear email after successful send
    } catch (error: any) {
      console.error('Sign in error:', error);
      const errorMessage = error?.message || error?.toString() || 'Unknown error occurred';
      setMessage(`❌ Authentication Error: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsLoading(true);
    try {
      await onSignOut();
      setMessage('');
      setEmail('');
    } catch (error) {
      setMessage(`Error signing out: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !user) {
      handleSignIn();
    }
  };

  const handleSkipAuth = () => {
    setShowModal(false);
    if (onSkipAuth) {
      onSkipAuth();
    }
  };

  // Show modal only when user is not signed in and modal hasn't been dismissed
  if (user || !showModal) {
    // Only show user info if user exists and has an email
    if (user) {
      return (
        <div className="fixed top-4 right-4 z-50">
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="p-4 flex items-center space-x-3">
              <div className="flex-1">
                <p className="text-sm text-gray-300">
                  Signed in as <span className="font-medium">{user?.email || 'Unknown'}</span>
                </p>
              </div>
            <Button
              onClick={handleSignOut}
              variant="outline"
              size="sm"
              disabled={isLoading}
              className="border-gray-600 hover:bg-gray-700"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
      );
    }
    // If modal was dismissed without signing in, show nothing
    return null;
  }

  return (
    <Dialog open={!user && showModal} onOpenChange={() => {}}>
      <DialogContent className="bg-gray-800 border-gray-700 text-gray-200">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl">
            Welcome to AI Sound Studio
          </DialogTitle>
          <DialogDescription className="text-center text-gray-400">
            Sign in with a magic link to start collaborating and save your sessions.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 p-6">
          
          <div className="space-y-4">
            <Input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
              className={`bg-gray-700 border-gray-600 text-center focus:border-purple-500 ${
                email.trim() && !validateEmail(email.trim()) 
                  ? 'border-red-500 focus:border-red-500' 
                  : ''
              }`}
            />
            
            <Button
              onClick={handleSignIn}
              disabled={isLoading || !email.trim() || !validateEmail(email.trim()) || !isSupabaseAvailable}
              className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
              title={!isSupabaseAvailable ? 'Authentication service is currently unavailable' : ''}
            >
              <Mail className="w-4 h-4 mr-2" />
              {isLoading ? 'Sending...' : 'Send Magic Link'}
            </Button>
            
            {!isSupabaseAvailable && (
              <div className="bg-yellow-600/20 border border-yellow-600/30 rounded-md p-3">
                <p className="text-xs text-yellow-400">
                  ⚠️ Authentication service is currently unavailable. You can continue using the app without signing in.
                </p>
              </div>
            )}
            
            <div className="text-center">
              <Button
                onClick={handleSkipAuth}
                variant="ghost"
                className="text-gray-400 hover:text-gray-300"
                disabled={isLoading}
              >
                Continue without signing in
              </Button>
            </div>
          </div>
          
          {message && (
            <p className={`text-center text-sm ${
              message.includes('Error') ? 'text-red-400' : 'text-yellow-400'
            }`}>
              {message}
            </p>
          )}
          
          <div className="text-center space-y-2">
            <p className="text-xs text-gray-500">
              You can use the app without signing in, but collaboration and session saving require authentication.
            </p>
            <p className="text-xs text-gray-400">
              💡 Tip: Use any valid email address - you'll receive a secure magic link to sign in.
            </p>
            <details className="text-xs text-gray-400">
              <summary className="cursor-pointer hover:text-gray-300">Troubleshooting</summary>
              <div className="mt-2 text-left space-y-1">
                <p>• Check spam/junk folder for the magic link email</p>
                <p>• Make sure the email address is correct</p>
                <p>• Try a different email provider if issues persist</p>
                <p>• Contact support if problems continue</p>
              </div>
            </details>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};