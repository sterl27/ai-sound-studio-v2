import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase/client';
import { logConnectionTest } from '../utils/supabase/connectionTest';

export const useSupabaseAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSupabaseAvailable, setIsSupabaseAvailable] = useState(false);

  useEffect(() => {
    // Test Supabase connection first
    const testConnection = async () => {
      try {
        // Run comprehensive connection test
        await logConnectionTest();
        
        // Add timeout to prevent hanging
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Connection timeout')), 5000);
        });
        
        const sessionPromise = supabase.auth.getSession();
        
        const { data, error } = await Promise.race([
          sessionPromise,
          timeoutPromise
        ]) as any;
        
        if (error) {
          console.error('Supabase connection error:', error);
          setAuthError(`Supabase not available: ${error.message}`);
          setIsSupabaseAvailable(false);
        } else {
          console.log('Supabase connection successful:', data.session?.user?.email || 'No user');
          setUser(data.session?.user ?? null);
          setAuthError(null);
          setIsSupabaseAvailable(true);
        }
      } catch (err: any) {
        console.error('Failed to connect to Supabase:', err);
        setAuthError('Supabase unavailable - using offline mode');
        setIsSupabaseAvailable(false);
      } finally {
        setLoading(false);
      }
    };

    testConnection();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('Auth state change:', event, session?.user?.email);
      setUser(session?.user ?? null);
      setLoading(false);
      setAuthError(null);
      setIsSupabaseAvailable(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string) => {
    console.log('Attempting to sign in with email:', email);
    
    if (!isSupabaseAvailable) {
      throw new Error('Authentication service is not available. Please try again later or continue without signing in.');
    }
    
    if (!email || typeof email !== 'string') {
      throw new Error('Valid email is required');
    }
    
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      throw new Error('Email cannot be empty');
    }
    
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout - please try again')), 10000);
      });
      
      const signInPromise = supabase.auth.signInWithOtp({ 
        email: trimmedEmail,
        options: {
          emailRedirectTo: window.location.origin,
          shouldCreateUser: true
        }
      });
      
      const { data, error } = await Promise.race([
        signInPromise,
        timeoutPromise
      ]) as any;
      
      if (error) {
        console.error('Supabase auth error details:', {
          message: error.message,
          status: error.status,
          details: error
        });
        throw new Error(`Authentication failed: ${error.message}`);
      }
      
      console.log('Magic link sent successfully:', data);
      return data;
    } catch (err: any) {
      console.error('Sign in error:', err);
      if (err.message.includes('fetch') || err.message.includes('network')) {
        throw new Error('Cannot connect to authentication service. Please continue without signing in or try again later.');
      }
      throw err;
    }
  };

  const signInWithPassword = async (email: string, password: string) => {
    console.log('Attempting to sign in with password:', email);
    
    if (!isSupabaseAvailable) {
      throw new Error('Authentication service is not available. Please try again later or continue without signing in.');
    }
    
    if (!email || typeof email !== 'string') {
      throw new Error('Valid email is required');
    }
    
    if (!password || typeof password !== 'string') {
      throw new Error('Valid password is required');
    }
    
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      throw new Error('Email cannot be empty');
    }
    
    if (!password) {
      throw new Error('Password cannot be empty');
    }
    
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout - please try again')), 10000);
      });
      
      const signInPromise = supabase.auth.signInWithPassword({ 
        email: trimmedEmail,
        password: password
      });
      
      const { data, error } = await Promise.race([
        signInPromise,
        timeoutPromise
      ]) as any;
      
      if (error) {
        console.error('Supabase auth error details:', {
          message: error.message,
          status: error.status,
          details: error
        });
        
        // Provide user-friendly error messages
        if (error.message.includes('Invalid login credentials')) {
          throw new Error('Invalid email or password. Please check your credentials and try again.');
        }
        
        throw new Error(`Authentication failed: ${error.message}`);
      }
      
      console.log('Sign in successful:', data.user?.email);
      return data;
    } catch (err: any) {
      console.error('Sign in error:', err);
      if (err.message.includes('fetch') || err.message.includes('network')) {
        throw new Error('Cannot connect to authentication service. Please continue without signing in or try again later.');
      }
      throw err;
    }
  };

  const signUp = async (email: string, password: string, name: string) => {
    console.log('Attempting to sign up:', email);
    
    if (!isSupabaseAvailable) {
      throw new Error('Authentication service is not available. Please try again later or continue without signing in.');
    }
    
    if (!email || typeof email !== 'string') {
      throw new Error('Valid email is required');
    }
    
    if (!password || typeof password !== 'string') {
      throw new Error('Valid password is required');
    }
    
    if (!name || typeof name !== 'string' || !name.trim()) {
      throw new Error('Name is required');
    }
    
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    
    if (!trimmedEmail) {
      throw new Error('Email cannot be empty');
    }
    
    if (!password || password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }
    
    try {
      // Try client-side signup first (preferred method)
      const { data, error } = await supabase.auth.signUp({ 
        email: trimmedEmail,
        password: password,
        options: {
          data: {
            name: trimmedName,
            full_name: trimmedName
          },
          // Auto-confirm email for development
          emailRedirectTo: window.location.origin
        }
      });
      
      if (error) {
        console.error('Supabase signup error details:', {
          message: error.message,
          status: error.status,
          details: error
        });
        
        // Provide user-friendly error messages
        if (error.message.includes('already registered') || error.message.includes('already been registered')) {
          throw new Error('This email is already registered. Please sign in instead.');
        }
        
        if (error.message.includes('User already registered')) {
          throw new Error('This email is already registered. Please sign in instead.');
        }
        
        throw new Error(`Registration failed: ${error.message}`);
      }
      
      console.log('Sign up successful:', data.user?.email);
      
      // Check if email confirmation is required
      if (data.user && !data.session) {
        console.log('Email confirmation may be required');
        // For now, we'll consider this a success
        // In production, you'd want to show a message about checking email
      }
      
      return data;
    } catch (err: any) {
      console.error('Sign up error:', err);
      if (err.message.includes('fetch') || err.message.includes('network')) {
        throw new Error('Cannot connect to authentication service. Please try again later.');
      }
      throw err;
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  };

  return {
    user,
    loading,
    authError,
    isSupabaseAvailable,
    signIn,
    signInWithPassword,
    signUp,
    signOut,
  };
};