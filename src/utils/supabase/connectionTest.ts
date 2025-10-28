/**
 * Supabase Connection Test Utility
 * 
 * This utility helps diagnose connection issues with Supabase
 */

import { supabase } from './client';
import { projectId, publicAnonKey } from './info';

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  details: {
    projectId: string;
    hasApiKey: boolean;
    canConnect: boolean;
    authAvailable: boolean;
    error?: any;
  };
}

export const testSupabaseConnection = async (): Promise<ConnectionTestResult> => {
  const result: ConnectionTestResult = {
    success: false,
    message: '',
    details: {
      projectId: projectId || 'missing',
      hasApiKey: Boolean(publicAnonKey),
      canConnect: false,
      authAvailable: false,
    },
  };

  // Check if project ID and API key exist
  if (!projectId || !publicAnonKey) {
    result.message = 'Supabase credentials are missing. Please ensure the project is properly configured.';
    return result;
  }

  try {
    // Test basic connection with timeout
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Connection timeout after 5 seconds')), 5000);
    });

    const connectionPromise = supabase.auth.getSession();

    const { data, error } = await Promise.race([
      connectionPromise,
      timeoutPromise,
    ]) as any;

    if (error) {
      result.message = `Connection failed: ${error.message}`;
      result.details.error = error;
      result.details.canConnect = false;
      result.details.authAvailable = false;
      return result;
    }

    result.details.canConnect = true;
    result.details.authAvailable = true;
    result.success = true;
    result.message = data?.session 
      ? `Connected successfully. Logged in as ${data.session.user.email}`
      : 'Connected successfully. No active session.';

  } catch (err: any) {
    result.details.error = err;
    result.details.canConnect = false;
    result.details.authAvailable = false;

    if (err.message?.includes('timeout')) {
      result.message = 'Connection timeout. The Supabase server may be unreachable.';
    } else if (err.message?.includes('fetch')) {
      result.message = 'Network error. Cannot connect to Supabase. The project may not exist or may be misconfigured.';
    } else {
      result.message = `Connection test failed: ${err.message}`;
    }
  }

  return result;
};

/**
 * Simple console logger for connection test results
 */
export const logConnectionTest = async () => {
  console.log('🔍 Testing Supabase Connection...');
  const result = await testSupabaseConnection();
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`Status: ${result.success ? '✅ SUCCESS' : '❌ FAILED'}`);
  console.log(`Message: ${result.message}`);
  console.log('Details:');
  console.log(`  - Project ID: ${result.details.projectId}`);
  console.log(`  - Has API Key: ${result.details.hasApiKey ? 'Yes' : 'No'}`);
  console.log(`  - Can Connect: ${result.details.canConnect ? 'Yes' : 'No'}`);
  console.log(`  - Auth Available: ${result.details.authAvailable ? 'Yes' : 'No'}`);
  
  if (result.details.error) {
    console.log('Error Details:', result.details.error);
  }
  
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  return result;
};
