// Configuration for external API keys
// To use AI features, you need to set up environment variables or provide API keys

// For now, we'll use a placeholder that can be configured later
// In a real deployment, you would set this through environment variables
const getGoogleApiKey = (): string => {
  // Try different environment variable patterns
  if (typeof window !== 'undefined') {
    // Browser environment - check if injected via build process
    return (window as any).__GOOGLE_API_KEY__ || '';
  }
  
  // For development, you can temporarily set your API key here
  // NEVER commit real API keys to version control!
  return '';
};

export const config = {
  googleApiKey: getGoogleApiKey(),
  
  // Google Cloud Speech-to-Text API
  speechToTextEndpoint: 'https://speech.googleapis.com/v1/speech:recognize',
  
  // Google Gemini API for text summarization
  geminiEndpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent',
  
  // Google Text-to-Speech API
  textToSpeechEndpoint: 'https://texttospeech.googleapis.com/v1/text:synthesize',
};

export const isGoogleApiConfigured = () => {
  return Boolean(config.googleApiKey);
};

// Helper to set API key dynamically
export const setGoogleApiKey = (apiKey: string) => {
  if (typeof window !== 'undefined') {
    (window as any).__GOOGLE_API_KEY__ = apiKey;
  }
};