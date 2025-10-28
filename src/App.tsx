import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Circle, Plus, Save, Mic, Volume2, RotateCcw, LogOut } from 'lucide-react';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from './components/ui/card';
import { Textarea } from './components/ui/textarea';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useSupabaseAuth } from './hooks/useSupabaseAuth';
import { useSupabaseCollaboration } from './hooks/useSupabaseCollaboration';
import { Track } from './components/Track';
import { AuthModal } from './components/AuthModal';
import { AuthScreen } from './components/AuthScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { UserProfileCard } from './components/UserProfileCard';
import { WelcomeModal } from './components/WelcomeModal';
import { ChatPanel } from './components/ChatPanel';
import { AIToolsPanel } from './components/AIToolsPanel';
import { AuthDebug } from './components/AuthDebug';

export default function App() {
  const [currentSessionName, setCurrentSessionName] = useState('Untitled Session');
  const [savedSessions, setSavedSessions] = useState<string[]>([]);
  const [masterTime, setMasterTime] = useState('00:00.0');
  const [authSkipped, setAuthSkipped] = useState(false);
  const [showAuthScreen, setShowAuthScreen] = useState(true);
  const [isFirstLogin, setIsFirstLogin] = useState(false);
  
  const { user, loading, signIn, signInWithPassword, signUp, signOut, authError, isSupabaseAvailable } = useSupabaseAuth();
  const {
    audioContext,
    tracks,
    isPlaying,
    isRecording,
    playheadOffset,
    addTrack,
    removeTrack,
    updateTrack,
    togglePlayback,
    stopAll,
    toggleRecording,
    saveSession,
    loadSession,
    initializeAudio
  } = useAudioEngine();

  const {
    broadcastAction,
    sendChatMessage,
    chatMessages,
    joinSession
  } = useSupabaseCollaboration(currentSessionName, user);

  useEffect(() => {
    initializeAudio();
    updateSavedSessions();
  }, []);

  useEffect(() => {
    if (currentSessionName && currentSessionName !== 'Untitled Session') {
      joinSession(currentSessionName);
    }
  }, [currentSessionName, joinSession]);

  // Update master time display
  useEffect(() => {
    let animationFrame: number;
    
    const updateTimeDisplay = () => {
      if (isPlaying || isRecording) {
        const elapsedTime = playheadOffset + (audioContext?.currentTime || 0);
        const minutes = Math.floor(elapsedTime / 60);
        const seconds = Math.floor(elapsedTime % 60);
        const milliseconds = Math.floor((elapsedTime * 10) % 10);
        setMasterTime(`${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${milliseconds}`);
        animationFrame = requestAnimationFrame(updateTimeDisplay);
      }
    };
    
    if (isPlaying || isRecording) {
      updateTimeDisplay();
    } else {
      setMasterTime('00:00.0');
    }
    
    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [isPlaying, isRecording, playheadOffset, audioContext]);

  const updateSavedSessions = () => {
    const sessions: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('ai_sound_studio_')) {
        sessions.push(key.replace('ai_sound_studio_', ''));
      }
    }
    setSavedSessions(sessions);
  };

  const handleSaveSession = async () => {
    if (!currentSessionName || currentSessionName === 'Untitled Session') {
      const newName = prompt('Enter session name:');
      if (!newName) return;
      setCurrentSessionName(newName);
    }
    
    await saveSession(currentSessionName);
    updateSavedSessions();
    alert(`Session saved as "${currentSessionName}". Share this name to collaborate.`);
  };

  const handleLoadSession = async (sessionName: string) => {
    if (!sessionName || sessionName === 'Load Session') return;
    await loadSession(sessionName);
    setCurrentSessionName(sessionName);
  };

  const handleTrackAction = (action: any) => {
    broadcastAction(action);
    
    switch (action.type) {
      case 'track:add':
        addTrack();
        break;
      case 'track:remove':
        removeTrack(action.trackId);
        break;
      case 'track:arm':
      case 'track:mute':
      case 'track:solo':
      case 'track:volume':
      case 'track:pan':
      case 'track:rename':
        updateTrack(action.trackId, action);
        break;
    }
  };

  const handleLogin = async (email: string, password: string) => {
    await signInWithPassword(email, password);
    setShowAuthScreen(false);
    setIsFirstLogin(false); // Existing user logging in
  };

  const handleRegister = async (email: string, password: string, name: string) => {
    await signUp(email, password, name);
    setIsFirstLogin(true); // New user registration
    // User will be redirected to login screen by RegistrationScreen component
  };

  const handleSkipAuth = () => {
    setAuthSkipped(true);
    setShowAuthScreen(false);
  };

  // Show loading screen while checking authentication
  if (loading) {
    return <LoadingScreen />;
  }

  // Show auth screen if user is not logged in and hasn't skipped auth
  if (!user && !authSkipped && showAuthScreen) {
    return (
      <AuthScreen
        user={user}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onSkipAuth={handleSkipAuth}
        isSupabaseAvailable={isSupabaseAvailable}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-800 text-gray-200 overflow-hidden">
      {/* Header / Master Controls */}
      <header className="bg-gray-900 shadow-lg p-2 flex items-center justify-between z-10">
        <div className="flex items-center space-x-4">
          <h1 className="flex items-center space-x-2">
            <Volume2 className="w-6 h-6 text-purple-400" />
            <span className="text-xl font-bold text-white">AI Sound Studio</span>
          </h1>
          
          <div className="flex items-center bg-gray-700 rounded-md">
            <Input
              value={currentSessionName}
              onChange={(e) => setCurrentSessionName(e.target.value)}
              className="bg-transparent border-none focus-visible:ring-2 focus-visible:ring-purple-500 rounded-r-none"
              placeholder="Session name"
            />
            <Button
              onClick={handleSaveSession}
              className="bg-purple-600 hover:bg-purple-700 rounded-l-none"
              size="sm"
            >
              <Save className="w-4 h-4" />
            </Button>
          </div>
          
          <Select onValueChange={handleLoadSession}>
            <SelectTrigger className="w-48 bg-gray-700 border-gray-600">
              <SelectValue placeholder="Load Session" />
            </SelectTrigger>
            <SelectContent>
              {savedSessions.map((session) => (
                <SelectItem key={session} value={session}>
                  {session}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="flex items-center space-x-2">
          {authSkipped && !user && (
            <div className="bg-yellow-600/20 border border-yellow-600/30 rounded-md px-3 py-1">
              <span className="text-xs text-yellow-400">Guest Mode - Limited Features</span>
            </div>
          )}
          
          <div className="text-2xl font-mono bg-gray-800 px-4 py-2 rounded-md">
            {masterTime}
          </div>
          
          <Button
            onClick={stopAll}
            className="w-12 h-12 bg-gray-700 hover:bg-gray-600"
            size="sm"
          >
            <Square className="w-5 h-5" />
          </Button>
          
          <Button
            onClick={togglePlayback}
            className="w-12 h-12 bg-gray-700 hover:bg-gray-600"
            size="sm"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          </Button>
          
          <Button
            onClick={toggleRecording}
            className={`w-12 h-12 ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-red-600 hover:bg-red-700'}`}
            size="sm"
          >
            <Circle className="w-5 h-5 text-white" />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 overflow-hidden">
        {/* Tracks Panel */}
        <div className="flex-1 flex flex-col overflow-x-auto">
          <div className="flex-1 p-4 space-y-4 overflow-y-auto">
            {tracks.map((track) => (
              <Track
                key={track.id}
                track={track}
                onAction={handleTrackAction}
                isPlaying={isPlaying}
                playheadOffset={playheadOffset}
              />
            ))}
          </div>
          
          <div className="p-4 border-t border-gray-700">
            <Button
              onClick={() => handleTrackAction({ type: 'track:add' })}
              className="w-full bg-gray-700 hover:bg-gray-600 p-3"
              size="lg"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Track
            </Button>
          </div>
        </div>

        {/* Right Sidebar */}
        <aside className="w-96 bg-gray-900 p-4 flex flex-col space-y-4 overflow-y-auto">
          <AIToolsPanel tracks={tracks} />
          <ChatPanel
            messages={chatMessages}
            onSendMessage={sendChatMessage}
            currentUser={user}
            sessionName={currentSessionName}
          />
        </aside>
      </main>

      {/* Show user profile when logged in */}
      {user && (
        <UserProfileCard
          user={user}
          onSignOut={async () => {
            await signOut();
            setShowAuthScreen(true);
          }}
        />
      )}

      {/* Welcome modal for new users */}
      <WelcomeModal
        isFirstLogin={isFirstLogin && !!user}
        userName={user?.user_metadata?.name || user?.user_metadata?.full_name}
      />
      
      <AuthDebug 
        user={user} 
        loading={loading} 
        isSupabaseAvailable={isSupabaseAvailable}
        authError={authError}
      />
    </div>
  );
}