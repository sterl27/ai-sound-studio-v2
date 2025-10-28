import { useState, useCallback, useRef, useEffect } from 'react';
import { User, RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../utils/supabase/client';

export interface ChatMessage {
  id: string;
  content: string;
  sender_id: string;
  sender_email?: string;
  created_at: string;
  session_name: string;
}

export const useSupabaseCollaboration = (sessionName: string, user: User | null) => {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const sessionChannelRef = useRef<RealtimeChannel | null>(null);
  const chatChannelRef = useRef<RealtimeChannel | null>(null);

  const broadcastAction = useCallback((action: any) => {
    try {
      if (sessionChannelRef.current && sessionChannelRef.current.state === 'joined') {
        sessionChannelRef.current.send({
          type: 'broadcast',
          event: 'daw-action',
          payload: action,
        });
      }
    } catch (error) {
      console.error('Error broadcasting action:', error);
      // Silently fail - app should continue working
    }
  }, []);

  const sendChatMessage = useCallback(async (content: string) => {
    if (!user || !sessionName || sessionName === 'Untitled Session') {
      alert('Please save/join a session and sign in to use chat.');
      return;
    }

    if (!content.trim()) return;

    try {
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Request timeout')), 5000);
      });
      
      const insertPromise = supabase.from('chat_messages').insert({
        content: content.trim(),
        session_name: sessionName,
        sender_id: user.id,
        sender_email: user.email,
      });
      
      const { error } = await Promise.race([insertPromise, timeoutPromise]) as any;

      if (error) {
        console.error('Error sending message:', error);
        alert('Failed to send message. Authentication service may be unavailable.');
      }
    } catch (error: any) {
      console.error('Error sending chat message:', error);
      if (error.message.includes('timeout') || error.message.includes('fetch')) {
        alert('Cannot connect to chat service. Please check your connection or try again later.');
      } else {
        alert('Failed to send message. Please try again.');
      }
    }
  }, [user, sessionName]);

  const fetchChatHistory = useCallback(async (session: string) => {
    if (!session || session === 'Untitled Session') return;

    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('session_name', session)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Error fetching chat history:', error);
      } else {
        setChatMessages(data || []);
      }
    } catch (error) {
      console.error('Error fetching chat history:', error);
    }
  }, []);

  const joinSession = useCallback((session: string) => {
    if (!session || session === 'Untitled Session') return;

    try {
      // Leave existing channels
      if (sessionChannelRef.current) {
        supabase.removeChannel(sessionChannelRef.current);
      }
      if (chatChannelRef.current) {
        supabase.removeChannel(chatChannelRef.current);
      }

      // Join session channel for DAW actions
      sessionChannelRef.current = supabase.channel(`sound-studio:${session}`, {
        config: {
          broadcast: { self: false }, // Don't receive our own broadcasts
        },
      });

      sessionChannelRef.current
        .on('broadcast', { event: 'daw-action' }, ({ payload }) => {
          console.log('Received action:', payload);
          // Note: In a real implementation, you'd handle these actions
          // For now, we're just logging them
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log(`Joined session channel: ${session}`);
          } else if (status === 'CHANNEL_ERROR') {
            console.error('Failed to join session channel - collaboration unavailable');
          }
        });

      // Join chat channel
      chatChannelRef.current = supabase.channel(`chat:${session}`);
      
      chatChannelRef.current
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'chat_messages',
            filter: `session_name=eq.${session}`,
          },
          (payload) => {
            setChatMessages((prev) => [...prev, payload.new as ChatMessage]);
          }
        )
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            console.log(`Joined chat channel: ${session}`);
            fetchChatHistory(session);
          } else if (status === 'CHANNEL_ERROR') {
            console.error('Failed to join chat channel - chat unavailable');
          }
        });
    } catch (error) {
      console.error('Error joining session:', error);
      // Silently fail - app should continue working in offline mode
    }
  }, [fetchChatHistory]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (sessionChannelRef.current) {
        supabase.removeChannel(sessionChannelRef.current);
      }
      if (chatChannelRef.current) {
        supabase.removeChannel(chatChannelRef.current);
      }
    };
  }, []);

  return {
    broadcastAction,
    sendChatMessage,
    chatMessages,
    joinSession,
  };
};