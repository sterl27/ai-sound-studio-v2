import { useState, useRef, useCallback } from 'react';

export interface AudioTrack {
  id: string;
  name: string;
  audioBuffer: AudioBuffer | null;
  sourceNode: AudioBufferSourceNode | null;
  gainNode: GainNode | null;
  panNode: StereoPannerNode | null;
  analyserNode: AnalyserNode | null;
  isArmed: boolean;
  isMuted: boolean;
  isSoloed: boolean;
  volume: number;
  pan: number;
}

export interface TrackAction {
  type: string;
  trackId?: string;
  [key: string]: any;
}

export const useAudioEngine = () => {
  const [tracks, setTracks] = useState<AudioTrack[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [playheadOffset, setPlayheadOffset] = useState(0);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const playbackStartTimeRef = useRef(0);
  const animationFrameRef = useRef<number | null>(null);

  const initializeAudio = useCallback(() => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass();
    } catch (e) {
      console.error('Web Audio API is not supported in this browser', e);
    }
  }, []);

  const addTrack = useCallback(() => {
    if (!audioContextRef.current) return;

    const trackId = `track_${Date.now()}`;
    const gainNode = audioContextRef.current.createGain();
    const panNode = audioContextRef.current.createStereoPanner();
    const analyserNode = audioContextRef.current.createAnalyser();
    
    analyserNode.fftSize = 2048;
    gainNode.connect(panNode);
    panNode.connect(audioContextRef.current.destination);

    const newTrack: AudioTrack = {
      id: trackId,
      name: `Track ${tracks.length + 1}`,
      audioBuffer: null,
      sourceNode: null,
      gainNode,
      panNode,
      analyserNode,
      isArmed: false,
      isMuted: false,
      isSoloed: false,
      volume: 1,
      pan: 0,
    };

    setTracks(prev => [...prev, newTrack]);
    return newTrack;
  }, [tracks.length]);

  const removeTrack = useCallback((trackId: string) => {
    setTracks(prev => {
      const trackIndex = prev.findIndex(t => t.id === trackId);
      if (trackIndex > -1) {
        const track = prev[trackIndex];
        if (track.sourceNode) track.sourceNode.disconnect();
        if (track.gainNode) track.gainNode.disconnect();
        if (track.panNode) track.panNode.disconnect();
        return prev.filter(t => t.id !== trackId);
      }
      return prev;
    });
  }, []);

  const updateTrack = useCallback((trackId: string, action: TrackAction) => {
    setTracks(prev => prev.map(track => {
      if (track.id !== trackId) {
        // Handle solo/arm exclusivity
        if (action.type === 'track:arm' && action.isArmed) {
          return { ...track, isArmed: false };
        }
        return track;
      }

      const updatedTrack = { ...track };
      
      switch (action.type) {
        case 'track:arm':
          updatedTrack.isArmed = action.isArmed;
          break;
        case 'track:mute':
          updatedTrack.isMuted = action.isMuted;
          break;
        case 'track:solo':
          updatedTrack.isSoloed = action.isSoloed;
          break;
        case 'track:volume':
          updatedTrack.volume = action.value;
          if (track.gainNode) {
            track.gainNode.gain.setTargetAtTime(action.value, audioContextRef.current?.currentTime || 0, 0.01);
          }
          break;
        case 'track:pan':
          updatedTrack.pan = action.value;
          if (track.panNode) {
            track.panNode.pan.setValueAtTime(action.value, audioContextRef.current?.currentTime || 0);
          }
          break;
        case 'track:rename':
          updatedTrack.name = action.name;
          break;
      }

      return updatedTrack;
    }));
  }, []);

  const togglePlayback = useCallback(() => {
    if (!audioContextRef.current) return;

    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    if (isPlaying) {
      // Pause
      setIsPlaying(false);
      setPlayheadOffset(prev => prev + (audioContextRef.current!.currentTime - playbackStartTimeRef.current));
      
      tracks.forEach(track => {
        if (track.sourceNode) {
          track.sourceNode.stop();
          track.sourceNode.disconnect();
          track.sourceNode = null;
        }
      });

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    } else {
      // Play
      setIsPlaying(true);
      playbackStartTimeRef.current = audioContextRef.current.currentTime;

      tracks.forEach(track => {
        if (track.audioBuffer && track.gainNode && track.panNode) {
          track.sourceNode = audioContextRef.current!.createBufferSource();
          track.sourceNode.buffer = track.audioBuffer;
          track.sourceNode.connect(track.gainNode);
          track.sourceNode.connect(track.analyserNode!);
          track.sourceNode.start(0, playheadOffset % track.audioBuffer.duration);
        }
      });
    }
  }, [isPlaying, tracks, playheadOffset]);

  const stopAll = useCallback(() => {
    if (isPlaying) {
      tracks.forEach(track => {
        if (track.sourceNode) {
          track.sourceNode.stop();
          track.sourceNode.disconnect();
          track.sourceNode = null;
        }
      });
      setIsPlaying(false);
    }

    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    }

    setPlayheadOffset(0);
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  }, [isPlaying, isRecording, tracks]);

  const toggleRecording = useCallback(async () => {
    const armedTrack = tracks.find(t => t.isArmed);
    if (!armedTrack) {
      alert("Please arm a track (R) to record.");
      return;
    }

    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    } else {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('getUserMedia not supported on your browser!');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorderRef.current = new MediaRecorder(stream);
        recordedChunksRef.current = [];

        mediaRecorderRef.current.ondataavailable = (event) => {
          recordedChunksRef.current.push(event.data);
        };

        mediaRecorderRef.current.onstop = async () => {
          const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm; codecs=opus' });
          const arrayBuffer = await blob.arrayBuffer();

          try {
            if (audioContextRef.current && armedTrack.gainNode) {
              const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
              
              setTracks(prev => prev.map(track => 
                track.id === armedTrack.id 
                  ? { ...track, audioBuffer }
                  : track
              ));
            }
          } catch (e) {
            console.error("Error decoding audio data", e);
            alert("Could not decode recorded audio. The format may not be supported.");
          }

          // Clean up stream
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorderRef.current.start();
        setIsRecording(true);
        playbackStartTimeRef.current = audioContextRef.current?.currentTime || 0;
        setPlayheadOffset(0);

        // Start playback for overdubbing if other tracks have audio
        if (tracks.some(t => t.audioBuffer) && !isPlaying) {
          togglePlayback();
        }
      } catch (error) {
        console.error('Error accessing microphone:', error);
        alert('Could not access microphone. Please check permissions.');
      }
    }
  }, [isRecording, tracks, isPlaying, togglePlayback]);

  const saveSession = useCallback(async (sessionName: string) => {
    const sessionData = await Promise.all(
      tracks.map(async (track) => {
        let audioData = null;
        if (track.audioBuffer) {
          // Convert AudioBuffer to WAV blob and then to data URL
          const blob = bufferToWaveBlob(track.audioBuffer);
          audioData = await blobToDataURL(blob);
        }
        
        return {
          id: track.id,
          name: track.name,
          volume: track.volume,
          pan: track.pan,
          isMuted: track.isMuted,
          isSoloed: track.isSoloed,
          audioData,
        };
      })
    );

    localStorage.setItem(`ai_sound_studio_${sessionName}`, JSON.stringify(sessionData));
  }, [tracks]);

  const loadSession = useCallback(async (sessionName: string) => {
    const savedData = localStorage.getItem(`ai_sound_studio_${sessionName}`);
    if (!savedData) {
      // Clear existing tracks and add one new track
      setTracks([]);
      setTimeout(() => addTrack(), 100);
      return;
    }

    const sessionData = JSON.parse(savedData);
    
    // Clear existing tracks
    setTracks([]);
    
    // Load tracks from session data
    if (audioContextRef.current) {
      const loadedTracks = await Promise.all(
        sessionData.map(async (trackData: any) => {
          const gainNode = audioContextRef.current!.createGain();
          const panNode = audioContextRef.current!.createStereoPanner();
          const analyserNode = audioContextRef.current!.createAnalyser();
          
          analyserNode.fftSize = 2048;
          gainNode.connect(panNode);
          panNode.connect(audioContextRef.current!.destination);

          let audioBuffer = null;
          if (trackData.audioData) {
            try {
              const response = await fetch(trackData.audioData);
              const arrayBuffer = await response.arrayBuffer();
              audioBuffer = await audioContextRef.current!.decodeAudioData(arrayBuffer);
            } catch (error) {
              console.error('Error loading audio data for track:', trackData.id, error);
            }
          }

          return {
            id: trackData.id,
            name: trackData.name,
            audioBuffer,
            sourceNode: null,
            gainNode,
            panNode,
            analyserNode,
            isArmed: false,
            isMuted: trackData.isMuted || false,
            isSoloed: trackData.isSoloed || false,
            volume: trackData.volume || 1,
            pan: trackData.pan || 0,
          };
        })
      );
      
      setTracks(loadedTracks);
    }
  }, []);

  // Helper functions
  const blobToDataURL = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const bufferToWaveBlob = (buffer: AudioBuffer): Blob => {
    const numOfChan = buffer.numberOfChannels;
    const length = buffer.length * numOfChan * 2 + 44;
    const bufferArr = new ArrayBuffer(length);
    const view = new DataView(bufferArr);
    let pos = 0;

    const setUint16 = (data: number) => {
      view.setUint16(pos, data, true);
      pos += 2;
    };
    const setUint32 = (data: number) => {
      view.setUint32(pos, data, true);
      pos += 4;
    };

    // WAV header
    setUint32(0x46464952); // "RIFF"
    setUint32(length - 8); // file length - 8
    setUint32(0x45564157); // "WAVE"
    setUint32(0x20746d66); // "fmt " chunk
    setUint32(16); // length of format data
    setUint16(1); // PCM
    setUint16(numOfChan);
    setUint32(buffer.sampleRate);
    setUint32(buffer.sampleRate * 2 * numOfChan);
    setUint16(numOfChan * 2);
    setUint16(16);
    setUint32(0x61746164); // "data" chunk
    setUint32(length - pos - 4);

    // Write audio data
    const channels = [];
    for (let i = 0; i < buffer.numberOfChannels; i++) {
      channels.push(buffer.getChannelData(i));
    }

    let offset = 0;
    while (pos < length) {
      for (let i = 0; i < numOfChan; i++) {
        const sample = Math.max(-1, Math.min(1, channels[i][offset]));
        const intSample = (sample < 0 ? sample * 32768 : sample * 32767) | 0;
        view.setInt16(pos, intSample, true);
        pos += 2;
      }
      offset++;
    }

    return new Blob([view], { type: 'audio/wav' });
  };

  return {
    audioContext: audioContextRef.current,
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
    initializeAudio,
  };
};