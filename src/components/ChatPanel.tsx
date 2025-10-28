import React, { useState, useRef, useEffect } from 'react';
import { Send, Users } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { User } from '@supabase/supabase-js';
import { ChatMessage } from '../hooks/useSupabaseCollaboration';

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (content: string) => void;
  currentUser: User | null;
  sessionName: string;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  onSendMessage,
  currentUser,
  sessionName,
}) => {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (inputValue.trim()) {
      onSendMessage(inputValue);
      setInputValue('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const isDisabled = !currentUser || sessionName === 'Untitled Session';

  return (
    <Card className="bg-gray-800 border-gray-700 flex-1 flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2 text-lg">
          <Users className="w-5 h-5 text-purple-400" />
          <span>Collaboration Chat</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col p-4">
        <div className="flex-1 space-y-2 overflow-y-auto mb-4 pr-2 max-h-64">
          {messages.length === 0 ? (
            <div className="text-center text-gray-400 text-sm">
              {isDisabled 
                ? 'Save a session and sign in to start chatting'
                : 'No messages yet. Start the conversation!'}
            </div>
          ) : (
            messages.map((message) => {
              const isMe = currentUser && message.sender_id === currentUser.id;
              return (
                <div
                  key={message.id}
                  className={`p-2 rounded-lg max-w-xs break-words ${
                    isMe 
                      ? 'bg-purple-700 self-end ml-auto text-right' 
                      : 'bg-gray-600 self-start'
                  }`}
                >
                  <div className="text-sm">{message.content}</div>
                  <div className={`text-xs text-gray-300 mt-1 ${isMe ? 'text-left' : 'text-right'}`}>
                    {message.sender_email?.split('@')[0] || 'Unknown'} · {formatTime(message.created_at)}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
        
        <div className="flex space-x-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={isDisabled ? "Sign in to chat..." : "Type a message..."}
            disabled={isDisabled}
            className="flex-1 bg-gray-700 border-gray-600"
          />
          <Button
            onClick={handleSend}
            disabled={!inputValue.trim() || isDisabled}
            className="bg-purple-600 hover:bg-purple-700"
            size="sm"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        
        {isDisabled && (
          <p className="text-xs text-gray-400 mt-2">
            Save your session with a name and sign in to enable chat collaboration.
          </p>
        )}
      </CardContent>
    </Card>
  );
};