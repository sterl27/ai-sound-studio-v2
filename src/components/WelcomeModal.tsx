import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Volume2, Mic, Settings, Users, Sparkles, CheckCircle2 } from 'lucide-react';

interface WelcomeModalProps {
  isFirstLogin: boolean;
  userName?: string;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ isFirstLogin, userName }) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Show welcome modal on first login
    if (isFirstLogin) {
      const hasSeenWelcome = localStorage.getItem('ai_sound_studio_welcome_seen');
      if (!hasSeenWelcome) {
        setIsOpen(true);
      }
    }
  }, [isFirstLogin]);

  const handleClose = () => {
    localStorage.setItem('ai_sound_studio_welcome_seen', 'true');
    setIsOpen(false);
  };

  const features = [
    {
      icon: Mic,
      title: 'Multi-Track Recording',
      description: 'Record multiple audio tracks with professional quality',
      color: 'text-purple-400'
    },
    {
      icon: Settings,
      title: 'Professional Mixing',
      description: 'Volume faders, pan controls, mute/solo for each track',
      color: 'text-blue-400'
    },
    {
      icon: Sparkles,
      title: 'AI-Powered Tools',
      description: 'Speech-to-text, text summarization, and text-to-speech',
      color: 'text-yellow-400'
    },
    {
      icon: Users,
      title: 'Real-Time Collaboration',
      description: 'Share sessions and chat with collaborators',
      color: 'text-green-400'
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="bg-gray-800 border-gray-700 text-gray-200 max-w-2xl">
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-600 to-purple-800 rounded-full flex items-center justify-center">
              <Volume2 className="w-10 h-10 text-white" />
            </div>
          </div>
          <DialogTitle className="text-center text-3xl">
            Welcome to AI Sound Studio{userName ? `, ${userName.split(' ')[0]}` : ''}! 🎵
          </DialogTitle>
          <DialogDescription className="text-center text-gray-400 text-base">
            Your professional web-based Digital Audio Workstation with AI superpowers
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {features.map((feature, index) => (
              <Card
                key={index}
                className="bg-gray-700/50 border-gray-600 p-4 hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-start space-x-3">
                  <div className={`${feature.color} mt-1`}>
                    <feature.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-white mb-1">{feature.title}</h3>
                    <p className="text-sm text-gray-400">{feature.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <div className="bg-purple-600/10 border border-purple-600/30 rounded-lg p-4">
            <h4 className="font-medium text-purple-300 mb-3 flex items-center">
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Quick Start Guide
            </h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-start">
                <span className="text-purple-400 mr-2">1.</span>
                <span>Click <strong>"Add Track"</strong> to create your first audio track</span>
              </li>
              <li className="flex items-start">
                <span className="text-purple-400 mr-2">2.</span>
                <span>Click the <strong>red circle</strong> to start recording (allow microphone access)</span>
              </li>
              <li className="flex items-start">
                <span className="text-purple-400 mr-2">3.</span>
                <span>Use the <strong>mixer controls</strong> to adjust volume and pan for each track</span>
              </li>
              <li className="flex items-start">
                <span className="text-purple-400 mr-2">4.</span>
                <span>Click <strong>"Save"</strong> to save your session and share it with collaborators</span>
              </li>
              <li className="flex items-start">
                <span className="text-purple-400 mr-2">5.</span>
                <span>Explore <strong>AI Tools</strong> in the right sidebar for transcription and more</span>
              </li>
            </ul>
          </div>

          <div className="text-center text-xs text-gray-500">
            <p>💡 Tip: Sessions are saved locally and synced to the cloud when you're signed in</p>
          </div>
        </div>

        <div className="flex justify-center">
          <Button
            onClick={handleClose}
            className="bg-purple-600 hover:bg-purple-700 text-white px-8"
          >
            Get Started
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
