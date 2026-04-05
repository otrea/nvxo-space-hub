import { useState, useEffect, useRef, useCallback } from 'react';
import DailyIframe, { DailyCall, DailyParticipant } from '@daily-co/daily-js';
import { getOrCreateRoom } from '@/lib/daily';
import { Mic, MicOff, Video, VideoOff, Monitor, PhoneOff, Users } from 'lucide-react';
import { toast } from 'sonner';

interface CallRoomProps {
  roomName: string;
  onLeave: () => void;
}

export default function CallRoom({ roomName, onLeave }: CallRoomProps) {
  const [callObject, setCallObject] = useState<DailyCall | null>(null);
  const [participants, setParticipants] = useState<Map<string, DailyParticipant>>(new Map());
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(false);
  const [screenShare, setScreenShare] = useState(false);
  const [joining, setJoining] = useState(true);
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());

  const updateParticipants = useCallback((co: DailyCall) => {
    const p = co.participants();
    const map = new Map<string, DailyParticipant>();
    Object.entries(p).forEach(([id, part]) => map.set(id, part));
    setParticipants(new Map(map));
  }, []);

  useEffect(() => {
    let co: DailyCall | null = null;
    let destroyed = false;

    const init = async () => {
      try {
        const url = await getOrCreateRoom(roomName);
        if (destroyed) return;

        co = DailyIframe.createCallObject({
          audioSource: true,
          videoSource: false,
        });

        co.on('joined-meeting', () => { if (co) updateParticipants(co); setJoining(false); });
        co.on('participant-joined', () => { if (co) updateParticipants(co); });
        co.on('participant-updated', () => { if (co) updateParticipants(co); });
        co.on('participant-left', () => { if (co) updateParticipants(co); });
        co.on('error', (e) => { toast.error('Call error: ' + (e?.errorMsg || 'Unknown')); });

        setCallObject(co);
        await co.join({ url });
      } catch (err: any) {
        toast.error('Failed to join call: ' + (err.message || 'Unknown error'));
        onLeave();
      }
    };

    init();

    return () => {
      destroyed = true;
      if (co) {
        co.leave().catch(() => {});
        co.destroy().catch(() => {});
      }
    };
  }, [roomName]);

  // Attach video tracks
  useEffect(() => {
    participants.forEach((p, id) => {
      const el = videoRefs.current.get(id);
      if (!el) return;
      const videoTrack = p.tracks?.video;
      if (videoTrack?.persistentTrack) {
        const stream = new MediaStream([videoTrack.persistentTrack]);
        if (el.srcObject !== stream) {
          el.srcObject = stream;
        }
      } else {
        el.srcObject = null;
      }
    });
  }, [participants]);

  const toggleMic = () => {
    callObject?.setLocalAudio(!micOn);
    setMicOn(!micOn);
  };

  const toggleCam = () => {
    callObject?.setLocalVideo(!camOn);
    setCamOn(!camOn);
  };

  const toggleScreen = async () => {
    if (!callObject) return;
    if (screenShare) {
      callObject.stopScreenShare();
      setScreenShare(false);
    } else {
      callObject.startScreenShare();
      setScreenShare(true);
    }
  };

  const leave = async () => {
    if (callObject) {
      await callObject.leave();
      callObject.destroy();
    }
    onLeave();
  };

  const participantList = Array.from(participants.values());
  const gridCols = participantList.length <= 1 ? 'grid-cols-1' : participantList.length <= 4 ? 'grid-cols-2' : 'grid-cols-3';

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#0A0B0F' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0">
        <span className="text-sm font-medium" style={{ color: '#FFFFFF' }}>
          {roomName.replace(/-/g, ' ')}
        </span>
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-full" style={{ background: 'rgba(88,249,176,0.15)' }}>
          <Users size={12} style={{ color: '#58F9B0' }} />
          <span className="text-xs font-medium" style={{ color: '#58F9B0' }}>{participantList.length}</span>
        </div>
      </div>

      {/* Video Grid */}
      <div className={`flex-1 grid ${gridCols} gap-2 p-2 overflow-hidden`}>
        {joining && (
          <div className="col-span-full flex items-center justify-center">
            <span className="text-sm" style={{ color: '#9CA3AF' }}>Joining call...</span>
          </div>
        )}
        {participantList.map((p) => {
          const id = p.session_id;
          const hasVideo = p.tracks?.video?.state === 'playable';
          const name = p.user_name || (p.local ? 'You' : 'Participant');
          return (
            <div key={id} className="relative rounded-xl overflow-hidden flex items-center justify-center" style={{ background: '#1A1B1F', minHeight: '120px' }}>
              {hasVideo ? (
                <video
                  ref={(el) => { if (el) videoRefs.current.set(id, el); }}
                  autoPlay
                  playsInline
                  muted={p.local}
                  className="w-full h-full object-cover"
                  style={{ transform: p.local ? 'scaleX(-1)' : undefined }}
                />
              ) : (
                <div className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold" style={{ background: '#58F9B0', color: '#0A0B0F' }}>
                  {(name[0] || '?').toUpperCase()}
                </div>
              )}
              <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-xs font-medium" style={{ background: 'rgba(10,11,15,0.7)', color: '#FFFFFF' }}>
                {name}{p.local ? ' (You)' : ''}
              </div>
            </div>
          );
        })}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 px-4 py-4 shrink-0">
        <button onClick={toggleMic} className="w-12 h-12 rounded-full flex items-center justify-center transition-colors" style={{ background: micOn ? 'rgba(88,249,176,0.15)' : '#374151' }}>
          {micOn ? <Mic size={20} style={{ color: '#58F9B0' }} /> : <MicOff size={20} style={{ color: '#9CA3AF' }} />}
        </button>
        <button onClick={toggleCam} className="w-12 h-12 rounded-full flex items-center justify-center transition-colors" style={{ background: camOn ? 'rgba(88,249,176,0.15)' : '#374151' }}>
          {camOn ? <Video size={20} style={{ color: '#58F9B0' }} /> : <VideoOff size={20} style={{ color: '#9CA3AF' }} />}
        </button>
        <button onClick={toggleScreen} className="w-12 h-12 rounded-full flex items-center justify-center transition-colors" style={{ background: screenShare ? 'rgba(88,249,176,0.15)' : '#374151' }}>
          <Monitor size={20} style={{ color: screenShare ? '#58F9B0' : '#9CA3AF' }} />
        </button>
        <button onClick={leave} className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: '#EF4444' }}>
          <PhoneOff size={20} style={{ color: '#FFFFFF' }} />
        </button>
      </div>
    </div>
  );
}
