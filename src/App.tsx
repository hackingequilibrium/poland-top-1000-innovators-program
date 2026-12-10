import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index2026 from "./pages/Index2026";
import Index from "./pages/Index";
import LeadSession from "./pages/LeadSession";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import Sectors from "./pages/Sectors";
import Experts from "./pages/Experts";
import RSVP from "./pages/RSVP";
import GuestRSVP from "./pages/GuestRSVP";
import Program from "./pages/Program";
import Workshops from "./pages/Workshops";
import EventifyApp from "./pages/EventifyApp";
import Tickets from "./pages/Tickets";
import Tickets2 from "./pages/Tickets2";
import { Navigate } from "react-router-dom";
import SpeakerCard from "./pages/SpeakerCard";
import Hotels from "./pages/Hotels";
import Agenda from "./pages/Agenda";
import SuggestSpeaker from "./pages/SuggestSpeaker";
import IpWorkshop from "./pages/IpWorkshop";
import GalaRsvp from "./pages/GalaRsvp";
import Consent from "./pages/Consent";
import Partner from "./pages/Partner";
import Contact from "./pages/Contact";
import Unsubscribe from "./pages/Unsubscribe";
import NotFound from "./pages/NotFound";
import RouteMeta from "./components/RouteMeta";
import ScrollToTop from "./components/ScrollToTop";
import Hub from "./pages/Hub";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <RouteMeta />
        <Routes>
          <Route path="/" element={<Index2026 />} />
          <Route path="/2025" element={<Index />} />
          <Route path="/2025/lead-session" element={<LeadSession />} />
          <Route path="/2025/program" element={<Program />} />
          <Route path="/2025/agenda" element={<Program />} />
          <Route path="/2025/workshops" element={<Workshops />} />
          <Route path="/2025/eventify-app" element={<EventifyApp />} />
          {/* Legacy 2025 paths kept live for existing links */}
          <Route path="/lead-session" element={<LeadSession />} />
          <Route path="/hub/*" element={<Hub />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/sectors" element={<Sectors />} />
          <Route path="/experts" element={<Experts />} />
          <Route path="/rsvp" element={<RSVP />} />
          <Route path="/guest_rsvp" element={<GuestRSVP />} />
          <Route path="/program" element={<Program />} />
          <Route path="/workshops" element={<Workshops />} />
          <Route path="/eventify-app" element={<EventifyApp />} />
          <Route path="/tickets" element={<Tickets />} />
          <Route path="/tickets-2" element={<Tickets2 />} />
          <Route path="/business-ticket-registration" element={<Navigate to="/tickets-2?type=business" replace />} />
          <Route path="/speaker-card" element={<SpeakerCard />} />
          <Route path="/speaker-card-2" element={<SpeakerCard showSpeakerDropdown={false} />} />
          <Route path="/my-card" element={<SpeakerCard showSpeakerDropdown={false} title="Make your Summit card" />} />
          <Route path="/hotels" element={<Hotels />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/suggest-speaker" element={<SuggestSpeaker />} />
          <Route path="/ip-workshop" element={<IpWorkshop />} />
          <Route path="/gala-rsvp" element={<GalaRsvp />} />
          <Route path="/consent" element={<Consent />} />
          <Route path="/partner" element={<Partner />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />


          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
