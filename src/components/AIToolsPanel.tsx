import React, { useState } from 'react';
import { Bot, Mic, FileText, Volume2, Settings } from 'lucide-react';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { AudioTrack } from '../hooks/useAudioEngine';
import { config, isGoogleApiConfigured, setGoogleApiKey } from '../utils/config';

interface AIToolsPanelProps {
  tracks: AudioTrack[];
}

export const AIToolsPanel: React.FC<AIToolsPanelProps> = ({ tracks }) => {
  const [transcription, setTranscription] = useState('');
  const [summary, setSummary] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isGeneratingSpeech, setIsGeneratingSpeech] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [tempApiKey, setTempApiKey] = useState('');

  const armedTrack = tracks.find(t => t.isArmed);
  const canTranscribe = armedTrack && armedTrack.audioBuffer;
  const apiKeyConfigured = isGoogleApiConfigured();

  const handleApiKeySubmit = () => {
    if (tempApiKey.trim()) {
      setGoogleApiKey(tempApiKey.trim());
      setShowApiKeyInput(false);
      setTempApiKey('');
    }
  };

  const handleTranscribe = async () => {
    if (!canTranscribe || !config.googleApiKey) {
      alert('Please arm a track with audio and set up Google Cloud API key.');
      return;
    }

    setIsTranscribing(true);
    try {
      const wavBlob = bufferToWaveBlob(armedTrack.audioBuffer!);
      const base64Audio = await blobToBase64(wavBlob);

      const response = await fetch(`${config.speechToTextEndpoint}?key=${config.googleApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          config: {
            encoding: 'LINEAR16',
            sampleRateHertz: 48000, // Adjust based on your audio context
            languageCode: 'en-US',
          },
          audio: {
            content: base64Audio,
          },
        }),
      });

      const data = await response.json();
      if (data.results && data.results.length > 0) {
        const transcript = data.results.map((result: any) => result.alternatives[0].transcript).join('\n');
        setTranscription(transcript);
      } else {
        setTranscription('Transcription failed or no speech detected.');
      }
    } catch (error) {
      console.error('Transcription error:', error);
      setTranscription(`Error: ${error}`);
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleSummarize = async () => {
    if (!transcription.trim() || !config.googleApiKey) {
      alert('Please transcribe audio first and set up Google Cloud API key.');
      return;
    }

    setIsSummarizing(true);
    try {
      const response = await fetch(`${config.geminiEndpoint}?key=${config.googleApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Summarize the following text:\n\n${transcription}` }] }],
        }),
      });

      const data = await response.json();
      if (data.candidates && data.candidates[0].content) {
        setSummary(data.candidates[0].content.parts[0].text);
      } else {
        setSummary('Summarization failed.');
      }
    } catch (error) {
      console.error('Summarization error:', error);
      setSummary(`Error: ${error}`);
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleTTS = async () => {
    if (!summary.trim() || !config.googleApiKey) {
      alert('Please generate a summary first and set up Google Cloud API key.');
      return;
    }

    setIsGeneratingSpeech(true);
    try {
      const response = await fetch(`${config.textToSpeechEndpoint}?key=${config.googleApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: { text: summary },
          voice: { languageCode: 'en-US', ssmlGender: 'NEUTRAL' },
          audioConfig: { audioEncoding: 'LINEAR16', sampleRateHertz: 48000 },
        }),
      });

      const data = await response.json();
      if (data.audioContent) {
        // Create audio element and play
        const audioData = atob(data.audioContent);
        const buffer = new ArrayBuffer(audioData.length);
        const view = new Uint8Array(buffer);
        for (let i = 0; i < audioData.length; i++) {
          view[i] = audioData.charCodeAt(i);
        }
        
        const blob = new Blob([buffer], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.play();
        
        // Note: In a full implementation, this would create a new track
        alert('Speech generated and playing! In a full implementation, this would create a new track.');
      } else {
        alert('Text-to-Speech failed.');
      }
    } catch (error) {
      console.error('TTS error:', error);
      alert(`Error: ${error}`);
    } finally {
      setIsGeneratingSpeech(false);
    }
  };

  // Helper functions
  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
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
    setUint32(length - 8);
    setUint32(0x45564157); // "WAVE"
    setUint32(0x20746d66); // "fmt "
    setUint32(16);
    setUint16(1); // PCM
    setUint16(numOfChan);
    setUint32(buffer.sampleRate);
    setUint32(buffer.sampleRate * 2 * numOfChan);
    setUint16(numOfChan * 2);
    setUint16(16);
    setUint32(0x61746164); // "data"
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

  return (
    <Card className="bg-gray-800 border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2 text-lg">
          <Bot className="w-5 h-5 text-purple-400" />
          <span>AI Tools</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-400">
            Arm a track with audio and use an AI tool.
          </p>
          <Button
            onClick={() => setShowApiKeyInput(!showApiKeyInput)}
            size="sm"
            variant="outline"
            className="border-gray-600"
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
        
        {showApiKeyInput && (
          <div className="space-y-2 p-3 bg-gray-700 rounded-md">
            <p className="text-xs text-gray-400">Enter Google Cloud API Key:</p>
            <div className="flex space-x-2">
              <Input
                type="password"
                value={tempApiKey}
                onChange={(e) => setTempApiKey(e.target.value)}
                placeholder="Google Cloud API Key"
                className="bg-gray-600 border-gray-500"
              />
              <Button onClick={handleApiKeySubmit} size="sm">
                Set
              </Button>
            </div>
          </div>
        )}
        
        <Button
          onClick={handleTranscribe}
          disabled={!canTranscribe || isTranscribing || !apiKeyConfigured}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600"
        >
          <Mic className="w-4 h-4 mr-2" />
          {isTranscribing ? 'Transcribing...' : 'Transcribe Audio'}
        </Button>
        
        <Textarea
          value={transcription}
          onChange={(e) => setTranscription(e.target.value)}
          placeholder="Transcription will appear here..."
          className="h-32 bg-gray-700 border-gray-600 focus:border-blue-500"
        />
        
        <Button
          onClick={handleSummarize}
          disabled={!transcription.trim() || isSummarizing || !apiKeyConfigured}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600"
        >
          <FileText className="w-4 h-4 mr-2" />
          {isSummarizing ? 'Summarizing...' : 'Summarize Text'}
        </Button>
        
        <Textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Summary will appear here..."
          className="h-24 bg-gray-700 border-gray-600 focus:border-green-500"
        />
        
        <Button
          onClick={handleTTS}
          disabled={!summary.trim() || isGeneratingSpeech || !apiKeyConfigured}
          className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-gray-600"
        >
          <Volume2 className="w-4 h-4 mr-2" />
          {isGeneratingSpeech ? 'Generating...' : 'Generate Speech from Summary'}
        </Button>
        
        {!apiKeyConfigured && (
          <p className="text-xs text-yellow-400">
            Click the settings icon to set up your Google Cloud API key for AI features.
          </p>
        )}
      </CardContent>
    </Card>
  );
};