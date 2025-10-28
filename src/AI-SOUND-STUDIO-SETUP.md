# AI Sound Studio Setup Guide

This AI Sound Studio is a web-based Digital Audio Workstation (DAW) with AI features and real-time collaboration capabilities.

## Features

- **Multi-track audio recording and playback**
- **Real-time waveform visualization**
- **Mixer controls** (volume, pan, mute, solo)
- **AI transcription** using Google Cloud Speech-to-Text
- **AI summarization** using Google Gemini
- **Text-to-speech generation** using Google Cloud TTS
- **Real-time collaboration** via Supabase
- **Session management** with local and cloud storage
- **Live chat** for collaborators

## Setup Instructions

### 1. Database Setup

1. Go to your Supabase project dashboard
2. Navigate to the SQL Editor
3. Copy and paste the contents of `database-setup.sql`
4. Run the SQL commands to create the necessary tables

### 2. Environment Variables (Optional)

For AI features, set up Google Cloud API:

1. Get a Google Cloud API key with access to:
   - Speech-to-Text API
   - Generative AI API (Gemini)
   - Text-to-Speech API

2. Set the environment variable:
   ```
   REACT_APP_GOOGLE_API_KEY=your_api_key_here
   ```

### 3. Usage

1. **Recording**: 
   - Click "Add Track" to create a new track
   - Click the "R" button to arm a track for recording
   - Click the red record button to start recording
   - Speak into your microphone

2. **Playback**:
   - Click the play button to start playback
   - Use volume faders and pan controls to mix
   - Use mute (M) and solo (S) buttons for track control

3. **AI Features**:
   - Arm a track with recorded audio
   - Click "Transcribe Audio" to convert speech to text
   - Click "Summarize Text" to get an AI summary
   - Click "Generate Speech" to create TTS audio

4. **Collaboration**:
   - Save your session with a meaningful name
   - Share the session name with collaborators
   - Sign in with email for chat and session persistence
   - Use the chat panel to communicate

5. **Session Management**:
   - Sessions are automatically saved locally
   - Named sessions can be shared for collaboration
   - Load previous sessions from the dropdown

## Browser Requirements

- Modern browser with Web Audio API support
- Microphone access for recording
- Local storage for session persistence

## Troubleshooting

- **No audio recording**: Check microphone permissions
- **AI features not working**: Verify Google Cloud API key setup
- **Collaboration issues**: Ensure Supabase is properly configured
- **Audio playback issues**: Check browser audio permissions

The app works offline for basic recording and mixing, but requires internet for AI features and real-time collaboration.