import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import AppLayout from "@/components/AppLayout";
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

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<AppLayout><Lobby /></AppLayout>} />
          <Route path="/messages" element={<AppLayout><Messages /></AppLayout>} />
          <Route path="/room/:id" element={<AppLayout><RoomChat /></AppLayout>} />
          <Route path="/dm/:id" element={<AppLayout><DMChat /></AppLayout>} />
          <Route path="/files" element={<AppLayout><Files /></AppLayout>} />
          <Route path="/calls" element={<AppLayout><Calls /></AppLayout>} />
          <Route path="/profile" element={<AppLayout><Profile /></AppLayout>} />
          <Route path="/settings" element={<AppLayout><SettingsPage /></AppLayout>} />
          <Route path="/team-management" element={<AppLayout><TeamManagement /></AppLayout>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
