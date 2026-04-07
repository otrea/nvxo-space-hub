import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useCurrentUser } from "@/hooks/useProfile";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { useWebRTCCall } from "@/hooks/useWebRTCCall";
import ErrorBoundary from "@/components/ErrorBoundary";
import AppLayout from "@/components/AppLayout";
import IncomingCallOverlay from "@/components/IncomingCallOverlay";
import ActiveCallOverlay from "@/components/ActiveCallOverlay";
import Auth from "@/pages/Auth";
import ResetPassword from "@/pages/ResetPassword";
import Lobby from "@/pages/Lobby";
import Messages from "@/pages/Messages";
import RoomChat from "@/pages/RoomChat";
import DMChat from "@/pages/DMChat";
import Files from "@/pages/Files";
import Calls from "@/pages/Calls";
import Profile from "@/pages/Profile";
import SettingsPage from "@/pages/Settings";
import TeamManagement from "@/pages/TeamManagement";
import NotFound from "@/pages/NotFound";
import { AnimatePresence } from "framer-motion";
import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Profile as ProfileType } from "@/data/mockData";

const queryClient = new QueryClient();

function AppRoutes() {
  const { user, profile, loading } = useCurrentUser();
  usePushNotifications(user?.id);

  const {
    callState, callType, incomingCall, remotePartnerId, duration,
    localStream, remoteStream,
    callUser, acceptCall, declineCall, hangUp, toggleCamera, toggleMic,
  } = useWebRTCCall({
    userId: user?.id,
    userName: (profile as any)?.display_name,
    userAvatar: (profile as any)?.avatar_color,
    userInitials: (profile as any)?.initials,
  });

  // Missed calls badge count
  const [missedCallsCount, setMissedCallsCount] = useState(0);
  const fetchMissedCalls = useCallback(async () => {
    if (!user?.id) return;
    const { count } = await supabase
      .from('calls')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'missed')
      .contains('participants', [user.id]);
    setMissedCallsCount(count || 0);
  }, [user?.id]);

  useEffect(() => { fetchMissedCalls(); }, [fetchMissedCalls]);

  // Fetch partner profile for active/outgoing calls
  const [callPartner, setCallPartner] = useState<ProfileType | null>(null);
  useEffect(() => {
    if (remotePartnerId) {
      supabase.from('profiles').select('*').eq('user_id', remotePartnerId).single().then(({ data }) => {
        if (data) setCallPartner(data as unknown as ProfileType);
      });
    } else {
      setCallPartner(null);
    }
  }, [remotePartnerId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-primary text-lg font-semibold animate-pulse">NVXO Spaces</div>
      </div>
    );
  }

  if (!user) {
    // Check if on reset-password route
    if (window.location.pathname === '/reset-password') return <ResetPassword />;
    return <Auth />;
  }

  return (
    <>
      <AnimatePresence>
        {callState === 'incoming' && incomingCall && (
          <IncomingCallOverlay
            callerName={incomingCall.callerName}
            callerInitials={incomingCall.callerInitials}
            callerAvatar={incomingCall.callerAvatar}
            callType={incomingCall.callType}
            onAccept={acceptCall}
            onDecline={declineCall}
          />
        )}
        {callState === 'outgoing' && callPartner && (
          <ActiveCallOverlay
            partnerName={callPartner.display_name}
            partnerInitials={callPartner.initials}
            partnerAvatar={callPartner.avatar_color}
            duration={0}
            onHangUp={hangUp}
            isOutgoing
            callType={callType}
            localStream={localStream}
            remoteStream={remoteStream}
            onToggleCamera={toggleCamera}
            onToggleMic={toggleMic}
          />
        )}
        {callState === 'connected' && callPartner && (
          <ActiveCallOverlay
            partnerName={callPartner.display_name}
            partnerInitials={callPartner.initials}
            partnerAvatar={callPartner.avatar_color}
            duration={duration}
            onHangUp={hangUp}
            callType={callType}
            localStream={localStream}
            remoteStream={remoteStream}
            onToggleCamera={toggleCamera}
            onToggleMic={toggleMic}
          />
        )}
      </AnimatePresence>

      <Routes>
        <Route path="/" element={<AppLayout missedCallsCount={missedCallsCount}><Lobby onCallUser={callUser} /></AppLayout>} />
        <Route path="/messages" element={<AppLayout missedCallsCount={missedCallsCount}><Messages /></AppLayout>} />
        <Route path="/room/:id" element={<AppLayout missedCallsCount={missedCallsCount}><RoomChat /></AppLayout>} />
        <Route path="/dm/:id" element={<AppLayout missedCallsCount={missedCallsCount}><DMChat onCallUser={callUser} /></AppLayout>} />
        <Route path="/files" element={<AppLayout missedCallsCount={missedCallsCount}><Files /></AppLayout>} />
        <Route path="/calls" element={<AppLayout missedCallsCount={missedCallsCount}><Calls onCallUser={callUser} /></AppLayout>} />
        <Route path="/profile" element={<AppLayout missedCallsCount={missedCallsCount}><Profile /></AppLayout>} />
        <Route path="/settings" element={<AppLayout missedCallsCount={missedCallsCount}><SettingsPage /></AppLayout>} />
        <Route path="/team-management" element={<AppLayout missedCallsCount={missedCallsCount}><TeamManagement /></AppLayout>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
