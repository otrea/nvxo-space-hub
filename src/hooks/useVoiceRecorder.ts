import { useState, useRef, useCallback } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

const MIME_CANDIDATES = ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm'];

function getSupportedMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const mime of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return null;
}

function getExtension(mime: string): string {
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('aac')) return 'aac';
  return 'webm';
}

interface UseVoiceRecorderOptions {
  userId: string | undefined;
  onRecorded: (fileUrl: string, fileName: string) => void;
}

export function useVoiceRecorder({ userId, onRecorded }: UseVoiceRecorderOptions) {
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);

  const startRecording = useCallback(async () => {
    const mimeType = getSupportedMimeType();
    if (!mimeType) {
      toast.error('Voice recording not supported on this device');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        // Stop all tracks
        streamRef.current?.getTracks().forEach(t => t.stop());
        streamRef.current = null;

        if (chunksRef.current.length === 0 || !userId) return;

        const blob = new Blob(chunksRef.current, { type: mimeType });
        const ext = getExtension(mimeType);
        const fileName = `voice-${Date.now()}.${ext}`;
        const filePath = `${userId}/${fileName}`;

        try {
          const { error: uploadError } = await supabase.storage
            .from('files')
            .upload(filePath, blob, { contentType: mimeType });

          if (uploadError) throw uploadError;

          const { data: urlData } = supabase.storage
            .from('files')
            .getPublicUrl(filePath);

          onRecorded(urlData.publicUrl, fileName);
        } catch (err: any) {
          console.error('Voice upload failed:', err);
          toast.error('Failed to upload voice message');
        }
      };

      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
    } catch (err: any) {
      console.error('Microphone access denied:', err);
      if (err.name === 'NotAllowedError') {
        toast.error('Microphone permission denied');
      } else {
        toast.error('Could not access microphone');
      }
    }
  }, [userId, onRecorded]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
      recorderRef.current = null;
    }
    setRecording(false);
  }, []);

  const toggleRecording = useCallback(() => {
    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  }, [recording, startRecording, stopRecording]);

  return { recording, toggleRecording };
}
