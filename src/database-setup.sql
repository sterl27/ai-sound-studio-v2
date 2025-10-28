-- AI Sound Studio Database Setup
-- Run these commands in your Supabase SQL editor

-- Create chat_messages table
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content TEXT NOT NULL,
  session_name TEXT NOT NULL,
  sender_id UUID NOT NULL,
  sender_email TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create audio_sessions table
CREATE TABLE IF NOT EXISTS audio_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  data JSONB NOT NULL,
  owner_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_chat_messages_session ON chat_messages(session_name);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created ON chat_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_audio_sessions_name ON audio_sessions(name);
CREATE INDEX IF NOT EXISTS idx_audio_sessions_owner ON audio_sessions(owner_id);

-- Enable Row Level Security
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE audio_sessions ENABLE ROW LEVEL SECURITY;

-- Create policies for chat_messages
CREATE POLICY "Users can read all chat messages" ON chat_messages
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert chat messages" ON chat_messages
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- Create policies for audio_sessions
CREATE POLICY "Users can read all sessions" ON audio_sessions
  FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create sessions" ON audio_sessions
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own sessions" ON audio_sessions
  FOR UPDATE USING (auth.uid() = owner_id OR owner_id IS NULL);

-- Create function to handle table creation from server
CREATE OR REPLACE FUNCTION create_chat_messages_table()
RETURNS void AS $$
BEGIN
  -- This function exists for compatibility with the server init endpoint
  -- The tables are already created above
  RETURN;
END;
$$ LANGUAGE plpgsql;