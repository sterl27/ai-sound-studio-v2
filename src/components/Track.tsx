import React, { useEffect, useRef, useState } from 'react';
import { Mic, Volume2, VolumeX, Eye, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Slider } from './ui/slider';
import { AudioTrack } from '../hooks/useAudioEngine';

interface TrackProps {
  track: AudioTrack;
  onAction: (action: any) => void;
  isPlaying: boolean;
  playheadOffset: number;
}

export const Track: React.FC<TrackProps> = ({ track, onAction, isPlaying, playheadOffset }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [volumeLevel, setVolumeLevel] = useState(0);

  // Draw waveform when audio buffer changes
  useEffect(() => {
    if (track.audioBuffer && canvasRef.current) {
      drawWaveform(track.audioBuffer, canvasRef.current);
    }
  }, [track.audioBuffer]);

  // Update volume meter
  useEffect(() => {
    let animationFrame: number;
    
    const updateMeter = () => {
      if (track.analyserNode) {
        const bufferLength = track.analyserNode.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        track.analyserNode.getByteTimeDomainData(dataArray);

        let sumSquares = 0.0;
        for (let i = 0; i < bufferLength; i++) {
          const normSample = (dataArray[i] / 128.0) - 1.0;
          sumSquares += normSample * normSample;
        }
        const rms = Math.sqrt(sumSquares / bufferLength);
        const db = 20 * Math.log10(rms);
        const level = Math.max(0, Math.min(100, 100 * (1 + db / 60)));
        setVolumeLevel(level);
      }
      
      if (isPlaying) {
        animationFrame = requestAnimationFrame(updateMeter);
      }
    };

    if (isPlaying) {
      updateMeter();
    } else {
      setVolumeLevel(0);
    }

    return () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }
    };
  }, [isPlaying, track.analyserNode]);

  const drawWaveform = (audioBuffer: AudioBuffer, canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width;
    canvas.height = height;

    const data = audioBuffer.getChannelData(0);
    const step = Math.ceil(data.length / width);
    const amp = height / 2;

    ctx.fillStyle = '#4a5568';
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < width; i++) {
      let min = 1.0;
      let max = -1.0;
      for (let j = 0; j < step; j++) {
        const datum = data[(i * step) + j];
        if (datum < min) min = datum;
        if (datum > max) max = datum;
      }
      ctx.fillRect(i, (1 + min) * amp, 1, Math.max(1, (max - min) * amp));
    }
  };

  const getPlayheadPosition = () => {
    if (!track.audioBuffer) return 0;
    const maxDuration = track.audioBuffer.duration;
    return (playheadOffset / maxDuration) * 100;
  };

  const getVolumeLabel = () => {
    const volDB = track.volume > 0 ? 20 * Math.log10(track.volume) : -Infinity;
    return volDB === -Infinity ? '-∞ dB' : `${volDB.toFixed(1)} dB`;
  };

  const getPanLabel = () => {
    const panValue = Math.round(track.pan * 100);
    if (panValue === 0) return 'C';
    return panValue < 0 ? `${Math.abs(panValue)}L` : `${panValue}R`;
  };

  return (
    <div className="bg-gray-700 rounded-lg p-3 flex items-center space-x-4 shadow-md">
      {/* Track Info & Controls */}
      <div className="w-48 flex-shrink-0 flex flex-col space-y-2">
        <div className="flex items-center justify-between">
          <Input
            value={track.name}
            onChange={(e) => onAction({ type: 'track:rename', trackId: track.id, name: e.target.value })}
            className="bg-transparent border-none p-1 font-bold text-lg w-3/4 focus-visible:bg-gray-600"
          />
          <Button
            onClick={() => onAction({ type: 'track:remove', trackId: track.id })}
            variant="ghost"
            size="sm"
            className="text-gray-500 hover:text-red-500 p-1"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            onClick={() => onAction({ type: 'track:arm', trackId: track.id, isArmed: !track.isArmed })}
            className={`w-10 h-10 font-bold text-lg ${
              track.isArmed ? 'bg-red-600 text-white' : 'bg-gray-600'
            }`}
            size="sm"
          >
            R
          </Button>
          
          <Button
            onClick={() => onAction({ type: 'track:mute', trackId: track.id, isMuted: !track.isMuted })}
            className={`w-10 h-10 font-bold text-lg ${
              track.isMuted ? 'bg-blue-500 text-white' : 'bg-gray-600'
            }`}
            size="sm"
          >
            M
          </Button>
          
          <Button
            onClick={() => onAction({ type: 'track:solo', trackId: track.id, isSoloed: !track.isSoloed })}
            className={`w-10 h-10 font-bold text-lg ${
              track.isSoloed ? 'bg-yellow-500 text-white' : 'bg-gray-600'
            }`}
            size="sm"
          >
            S
          </Button>
        </div>
        
        <div className="relative w-full h-8 bg-gray-800 rounded-md overflow-hidden">
          <div
            className={`h-full transition-all duration-100 ${
              volumeLevel > 95 ? 'bg-red-500' : 
              volumeLevel > 80 ? 'bg-yellow-500' : 'bg-green-500'
            }`}
            style={{ width: `${volumeLevel}%` }}
          />
        </div>
      </div>

      {/* Waveform Display */}
      <div className="flex-1 relative h-24 bg-gray-800 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute top-0 left-0 w-full h-full"
        />
        {isPlaying && (
          <div
            className="absolute top-0 w-0.5 h-full bg-yellow-300 pointer-events-none"
            style={{ left: `${getPlayheadPosition()}%` }}
          />
        )}
      </div>

      {/* Mixer Controls */}
      <div className="w-32 flex-shrink-0 flex flex-col items-center space-y-2">
        <div className="w-20">
          <Slider
            value={[track.pan]}
            onValueChange={([value]) => onAction({ type: 'track:pan', trackId: track.id, value })}
            min={-1}
            max={1}
            step={0.01}
            className="w-full"
          />
        </div>
        <label className="text-xs text-gray-400">PAN: {getPanLabel()}</label>
        
        <div className="h-24 flex flex-col items-center">
          <Slider
            value={[track.volume]}
            onValueChange={([value]) => onAction({ type: 'track:volume', trackId: track.id, value })}
            min={0}
            max={1}
            step={0.01}
            orientation="vertical"
            className="h-full"
          />
        </div>
        <label className="text-xs text-gray-400">VOL: {getVolumeLabel()}</label>
      </div>
    </div>
  );
};