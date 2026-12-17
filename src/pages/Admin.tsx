import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import polsvLogo from "@/assets/polsv-logo.png";
import type { User, Session } from "@supabase/supabase-js";
import { z } from "zod";
import { TicketRegistrations, loadTicketRegistrations } from '@/components/admin/TicketRegistrations';
import { ConfirmedSpeakers } from '@/components/admin/ConfirmedSpeakers';
import { Locations2026 } from '@/components/admin/Locations2026';
import { GalaRsvps2026 } from '@/components/admin/GalaRsvps2026';
import { SpeakerCardDownloads } from '@/components/admin/SpeakerCardDownloads';
import { HubAdmin } from '@/components/admin/HubAdmin';
import { Badges } from '@/components/admin/Badges';
import { GalaSeating } from '@/components/admin/GalaSeating';
import { StartupFeedback } from '@/components/admin/StartupFeedback';
import type { TicketRegistration } from '@/lib/ticketInvoices';

interface Submission {
  id: string;
  workshop: string;
  track: string;
  stanford: boolean;
  berkeley: boolean;
  name: string;
  email: string;
  linkedin: string;
  created_at: string;
}

interface ExpertRecommendation {
  id: string;
  submitter_name: string;
  submitter_email: string;
  expert_full_name: string;
  expert_email: string | null;
  expert_phone: string | null;
  expert_linkedin: string | null;
  expert_sector: string;
  warm_intro: boolean;
  created_at: string;
}

interface RSVPSubmission {
  id: string;
  name: string;
  email: string;
  attendance: string;
  interested_sectors: string[];
  created_at: string;
}

interface GuestRSVPSubmission {
  id: string;
  name: string;
  surname: string;
  organization: string | null;
  role: string | null;
  email: string;
  linkedin: string | null;
  attendance: string;
  interested_sectors: string[];
  created_at: string;
}

interface WaitlistEntry {
  id: string;
  name: string;
  email: string;
  created_at: string;
}

interface SpeakerSuggestion {
  id: string;
  speaker_name: string;
  speaker_email: string | null;
  speaker_title: string | null;
  speaker_organization: string | null;
  speaker_linkedin: string | null;
  focus_area: string;
  why_speaker: string | null;
  submitter_name: string;
  submitter_email: string;
  created_at: string;
}

interface IpWorkshopSignup {
  id: string;
  name: string;
  surname: string;
  organization: string;
  email: string;
  mobile: string | null;
  created_at: string;
}

interface ConsentSubmission {
  id: string;
  full_name: string;
  email: string;
  organization: string;
  photo_video_consent: string;
  workshop_photo_consent: string;
  poster_consent: string;
  acknowledged: boolean;
  created_at: string;
}

interface PartnerInquiry {
  id: string;
  name: string;
  organization: string;
  role: string | null;
  email: string;
  org_type: string;
  area_of_interest: string;
  collaboration_type: string | null;
  details: string | null;
  website: string | null;
  linkedin: string | null;
  created_at: string;
}


interface ContactMessage {
  id: string;
  name: string;
  email: string;
  organization: string | null;
  subject: string;
  message: string;
  created_at: string;
}

interface AdminUser {
  user_id: string;
  email: string;
  full_name: string | null;
  created_at: string;
}

const Admin = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [expertRecommendations, setExpertRecommendations] = useState<ExpertRecommendation[]>([]);
  const [rsvpSubmissions, setRsvpSubmissions] = useState<RSVPSubmission[]>([]);
  const [guestRsvpSubmissions, setGuestRsvpSubmissions] = useState<GuestRSVPSubmission[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [waitlistEntries, setWaitlistEntries] = useState<WaitlistEntry[]>([]);
  const [speakerSuggestions, setSpeakerSuggestions] = useState<SpeakerSuggestion[]>([]);
  const [ipWorkshopSignups, setIpWorkshopSignups] = useState<IpWorkshopSignup[]>([]);
  const [consentSubmissions, setConsentSubmissions] = useState<ConsentSubmission[]>([]);
  const [partnerInquiries, setPartnerInquiries] = useState<PartnerInquiry[]>([]);
  const [ticketRegs, setTicketRegs] = useState<TicketRegistration[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);

  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [creatingAdmin, setCreatingAdmin] = useState(false);
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session?.user) {
          setLoading(false);
          navigate("/auth");
          return;
        }
        
        setSession(session);
        setUser(session.user);
        
        // Check admin role
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', session.user.id)
          .eq('role', 'admin')
          .maybeSingle();
        
        setIsAdmin(!!roleData);
        setLoading(false);
        
        if (!roleData) {
          toast.error("You don't have admin access");
        }
      } catch (error) {
        console.error('Auth check error:', error);
        setLoading(false);
      }
    };

    checkAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!session?.user) {
          navigate("/auth");
        } else {
          checkAuth();
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (isAdmin && user) {
      fetchSubmissions();
      fetchExpertRecommendations();
      fetchRSVPSubmissions();
      fetchGuestRSVPSubmissions();
      fetchAdminUsers();
      fetchWaitlistEntries();
      fetchSpeakerSuggestions();
      fetchIpWorkshopSignups();
      fetchConsentSubmissions();
      fetchPartnerInquiries();
      fetchContactMessages();
      loadTicketRegistrations().then(setTicketRegs).catch(() => toast.error("Failed to load ticket registrations"));
    }
  }, [isAdmin, user]);

  const fetchPartnerInquiries = async () => {
    try {
      const { data, error } = await supabase
        .from('partner_inquiries')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Error fetching partner inquiries:', error);
        toast.error("Failed to load partner inquiries");
      } else {
        setPartnerInquiries(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  };

  const handleExportPartnerInquiries = () => {
    if (partnerInquiries.length === 0) {
      toast.error("No partner inquiries to export");
      return;
    }
    const csv = [
      ['Name', 'Organization', 'Role', 'Email', 'Org Type', 'Area of Interest', 'Collaboration Type', 'Details', 'Website', 'LinkedIn', 'Submitted At'].join(','),
      ...partnerInquiries.map(p => [
        `"${p.name}"`,
        `"${p.organization}"`,
        `"${p.role ?? ''}"`,
        `"${p.email}"`,
        `"${p.org_type}"`,
        `"${p.area_of_interest.replace(/"/g, '""')}"`,
        `"${(p.collaboration_type ?? '').replace(/"/g, '""')}"`,
        `"${(p.details ?? '').replace(/"/g, '""')}"`,
        `"${p.website ?? ''}"`,
        `"${p.linkedin ?? ''}"`,
        `"${new Date(p.created_at).toLocaleString()}"`
      ].join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `partners-2026-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Partner inquiries exported successfully");
  };

  const fetchContactMessages = async () => {
    try {
      const { data, error } = await supabase
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Error fetching contact messages:', error);
        toast.error("Failed to load contact messages");
      } else {
        setContactMessages(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  };

  const handleExportContactMessages = () => {
    if (contactMessages.length === 0) {
      toast.error("No contact messages to export");
      return;
    }
    const csv = [
      ['Name', 'Email', 'Organization', 'Subject', 'Message', 'Submitted At'].join(','),
      ...contactMessages.map(c => [
        `"${c.name}"`,
        `"${c.email}"`,
        `"${c.organization ?? ''}"`,
        `"${c.subject.replace(/"/g, '""')}"`,
        `"${c.message.replace(/"/g, '""')}"`,
        `"${new Date(c.created_at).toLocaleString()}"`
      ].join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `contact-messages-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Contact messages exported successfully");
  };

  const fetchSpeakerSuggestions = async () => {
    try {
      const { data, error } = await supabase
        .from('speaker_suggestions')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Error fetching speaker suggestions:', error);
        toast.error("Failed to load speaker suggestions");
      } else {
        setSpeakerSuggestions(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  };

  const fetchIpWorkshopSignups = async () => {
    try {
      const { data, error } = await supabase
        .from('ip_workshop_signups')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Error fetching IP workshop signups:', error);
        toast.error("Failed to load IP workshop signups");
      } else {
        setIpWorkshopSignups(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  };

  const handleExportIpWorkshopSignups = () => {
    if (ipWorkshopSignups.length === 0) {
      toast.error("No IP workshop signups to export");
      return;
    }
    const csv = [
      ['Name', 'Surname', 'Organization', 'Email', 'Mobile', 'Submitted At'].join(','),
      ...ipWorkshopSignups.map(s => [
        `"${s.name}"`,
        `"${s.surname}"`,
        `"${s.organization.replace(/"/g, '""')}"`,
        `"${s.email}"`,
        `"${s.mobile ?? ''}"`,
        `"${new Date(s.created_at).toLocaleString()}"`
      ].join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `ip-workshop-signups-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("IP workshop signups exported successfully");
  };

  const fetchConsentSubmissions = async () => {
    try {
      const { data, error } = await supabase
        .from('consent_submissions')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Error fetching consent submissions:', error);
        toast.error("Failed to load consent submissions");
      } else {
        setConsentSubmissions(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  };

  const consentLabel = (v: string) =>
    v === 'consent' ? 'I consent' : v === 'do_not_consent' ? 'I do not consent' : 'Not applicable';

  const handleExportConsentSubmissions = () => {
    if (consentSubmissions.length === 0) {
      toast.error("No consent submissions to export");
      return;
    }
    const csv = [
      ['Full Name', 'Email', 'Organization', 'Photo/Video Consent', 'Workshop Photo Consent', 'Poster Consent', 'Submitted At'].join(','),
      ...consentSubmissions.map(s => [
        `"${s.full_name}"`,
        `"${s.email}"`,
        `"${s.organization.replace(/"/g, '""')}"`,
        `"${consentLabel(s.photo_video_consent)}"`,
        `"${consentLabel(s.workshop_photo_consent)}"`,
        `"${consentLabel(s.poster_consent)}"`,
        `"${new Date(s.created_at).toLocaleString()}"`
      ].join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `consent-submissions-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Consent submissions exported successfully");
  };

  const handleExportSpeakerSuggestions = () => {
    if (speakerSuggestions.length === 0) {
      toast.error("No speaker suggestions to export");
      return;
    }
    const csv = [
      ['Speaker Name', 'Title', 'Organization', 'Email', 'LinkedIn', 'Focus Area', 'Why', 'Submitted By', 'Submitter Email', 'Submitted At'].join(','),
      ...speakerSuggestions.map(s => [
        `"${s.speaker_name}"`,
        `"${s.speaker_title ?? ''}"`,
        `"${s.speaker_organization ?? ''}"`,
        `"${s.speaker_email ?? ''}"`,
        `"${s.speaker_linkedin ?? ''}"`,
        `"${s.focus_area}"`,
        `"${(s.why_speaker ?? '').replace(/"/g, '""')}"`,
        `"${s.submitter_name}"`,
        `"${s.submitter_email}"`,
        `"${new Date(s.created_at).toLocaleString()}"`
      ].join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `speakers-2026-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Speaker suggestions exported successfully");
  };

  const fetchWaitlistEntries = async () => {

    try {
      const { data, error } = await supabase
        .from('waitlist_2026')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Error fetching waitlist:', error);
        toast.error("Failed to load waitlist");
      } else {
        setWaitlistEntries(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
    }
  };

  const handleDeleteWaitlist = async (id: string) => {
    if (!confirm('Delete this waitlist entry?')) return;
    try {
      const { error } = await supabase.from('waitlist_2026').delete().eq('id', id);
      if (error) throw error;
      toast.success("Waitlist entry deleted");
      fetchWaitlistEntries();
    } catch {
      toast.error("Failed to delete waitlist entry");
    }
  };

  const handleExportWaitlist = () => {
    if (waitlistEntries.length === 0) {
      toast.error("No waitlist entries to export");
      return;
    }
    const csv = [
      ['Name', 'Email', 'Submitted At'].join(','),
      ...waitlistEntries.map(w => [
        `"${w.name}"`,
        `"${w.email}"`,
        `"${new Date(w.created_at).toLocaleString()}"`
      ].join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `waitlist-2026-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Waitlist exported successfully");
  };


  const fetchSubmissions = async () => {
    try {
      const { data, error } = await supabase
        .from('session_submissions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching submissions:', error);
        toast.error("Failed to load submissions");
      } else {
        setSubmissions(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error("An unexpected error occurred");
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    if (!confirm('Are you sure you want to delete this submission?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('session_submissions')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting submission:', error);
        toast.error("Failed to delete submission");
      } else {
        toast.success("Submission deleted successfully");
        fetchSubmissions();
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error("Failed to delete submission");
    }
  };

  const handleExportSubmissions = () => {
    if (submissions.length === 0) {
      toast.error("No submissions to export");
      return;
    }

    const csvContent = [
      ['Name', 'Email', 'LinkedIn', 'Workshop', 'Track', 'Stanford', 'Berkeley', 'Submitted At'].join(','),
      ...submissions.map(s => [
        `"${s.name}"`,
        `"${s.email}"`,
        `"${s.linkedin}"`,
        `"${s.workshop === 'industry' ? 'Workshop 1 - Building Industry Partnerships' : 'Workshop 2 – Advancing Academic Collaboration'}"`,
        `"${s.track === 'life-sciences' ? 'Life Sciences' : s.track === 'deeptech' ? 'DeepTech' : 'Energy & Sustainability'}"`,
        s.stanford ? 'Yes' : 'No',
        s.berkeley ? 'Yes' : 'No',
        `"${new Date(s.created_at).toLocaleString()}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `session-submissions-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success("Submissions exported successfully");
  };

  const fetchExpertRecommendations = async () => {
    try {
      const { data, error } = await supabase
        .from('expert_recommendations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching expert recommendations:', error);
        toast.error("Failed to load expert recommendations");
      } else {
        setExpertRecommendations(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error("An unexpected error occurred");
    }
  };

  const fetchRSVPSubmissions = async () => {
    try {
      const { data, error } = await supabase
        .from('rsvp_submissions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching RSVP submissions:', error);
        toast.error("Failed to load RSVP submissions");
      } else {
        setRsvpSubmissions(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error("An unexpected error occurred");
    }
  };

  const handleDeleteRSVP = async (id: string) => {
    if (!confirm('Are you sure you want to delete this RSVP submission?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('rsvp_submissions')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting RSVP:', error);
        toast.error("Failed to delete RSVP submission");
      } else {
        toast.success("RSVP submission deleted successfully");
        fetchRSVPSubmissions();
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error("Failed to delete RSVP submission");
    }
  };

  const handleExportRSVPs = () => {
    if (rsvpSubmissions.length === 0) {
      toast.error("No RSVP submissions to export");
      return;
    }

    const csvContent = [
      ['Name', 'Email', 'Attendance', 'Interested Sectors', 'Submitted At'].join(','),
      ...rsvpSubmissions.map(r => [
        `"${r.name}"`,
        `"${r.email}"`,
        `"${r.attendance}"`,
        `"${r.interested_sectors.join('; ')}"`,
        `"${new Date(r.created_at).toLocaleString()}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `rsvp-submissions-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success("RSVP submissions exported successfully");
  };

  const fetchGuestRSVPSubmissions = async () => {
    try {
      const { data, error } = await supabase
        .from('guest_rsvp_submissions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching guest RSVP submissions:', error);
        toast.error("Failed to load guest RSVP submissions");
      } else {
        setGuestRsvpSubmissions(data || []);
      }
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error("An unexpected error occurred");
    }
  };

  const handleDeleteGuestRSVP = async (id: string) => {
    if (!confirm('Are you sure you want to delete this guest RSVP submission?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('guest_rsvp_submissions')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting guest RSVP:', error);
        toast.error("Failed to delete guest RSVP submission");
      } else {
        toast.success("Guest RSVP submission deleted successfully");
        fetchGuestRSVPSubmissions();
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error("Failed to delete guest RSVP submission");
    }
  };

  const handleExportGuestRSVPs = () => {
    if (guestRsvpSubmissions.length === 0) {
      toast.error("No guest RSVP submissions to export");
      return;
    }

    const csvContent = [
      ['Name', 'Surname', 'Organization', 'Role', 'Email', 'LinkedIn', 'Attendance', 'Interested Sectors', 'Submitted At'].join(','),
      ...guestRsvpSubmissions.map(r => [
        `"${r.name}"`,
        `"${r.surname}"`,
        `"${r.organization || ''}"`,
        `"${r.role || ''}"`,
        `"${r.email}"`,
        `"${r.linkedin || ''}"`,
        `"${r.attendance}"`,
        `"${r.interested_sectors.join('; ')}"`,
        `"${new Date(r.created_at).toLocaleString()}"`
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `guest-rsvp-submissions-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success("Guest RSVP submissions exported successfully");
  };

  const fetchAdminUsers = async () => {
    try {
      const { data, error } = await supabase.rpc('admin_list_users');

      if (error) {
        console.error('Error fetching admin users:', error);
        toast.error("Failed to load admin users");
        return;
      }

      setAdminUsers(data ?? []);
    } catch (error) {
      console.error('Unexpected error:', error);
      toast.error("An unexpected error occurred");
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    toast.success("Signed out successfully");
    navigate("/auth");
  };

  const handleDeleteAdmin = async (userId: string) => {
    if (userId === user?.id) {
      toast.error("You cannot delete your own admin account");
      return;
    }

    if (!confirm("Are you sure you want to remove admin access for this user?")) {
      return;
    }

    try {
      const { error } = await supabase.rpc('admin_remove_user', { p_user_id: userId });

      if (error) throw error;

      toast.success("Admin access removed successfully");
      fetchAdminUsers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to remove admin access");
    }
  };

  const adminSchema = z.object({
    email: z.string().trim().email({ message: "Please enter a valid email address" }),
    password: z.string().min(8, { message: "Password must be at least 8 characters" }),
  });

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      adminSchema.parse({ email: newAdminEmail, password: newAdminPassword });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast.error(error.errors[0].message);
        return;
      }
    }

    setCreatingAdmin(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error("You must be logged in to create admins");
        return;
      }

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-admin-user`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: newAdminEmail.trim(),
          password: newAdminPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create admin user');
      }

      toast.success("Admin user created successfully!");
      setNewAdminEmail("");
      setNewAdminPassword("");
      setShowCreateAdmin(false);
      fetchAdminUsers(); // Refresh the admin list
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create admin user");
    } finally {
      setCreatingAdmin(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground font-inter">Loading...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="rounded-none max-w-md w-full">
          <CardContent className="pt-6 space-y-4">
            <p className="font-inter text-[#797B8E] text-center">
              You need admin access to view this page
            </p>
            <div className="space-y-2">
              <Button
                onClick={() => window.location.href = "/auth"}
                className="w-full bg-[#C70828] hover:bg-[#A80E34] rounded-none"
              >
                Go to Login
              </Button>
              <Button
                onClick={() => window.location.href = "/"}
                variant="outline"
                className="w-full rounded-none"
              >
                Return to Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <img src={polsvLogo} alt="PolSV Logo" className="h-20 w-auto" />
            <div>
              <h1 className="font-inter font-extrabold text-2xl text-foreground uppercase">
                Admin Panel
              </h1>
              {user && (
                <p className="font-inter text-sm text-muted-foreground mt-1">
                  Logged in as: {user.email}
                </p>
              )}
            </div>
          </div>
          <Button
            onClick={handleSignOut}
            variant="outline" className="rounded-none font-inter font-semibold bg-card"
          >
            Sign Out
          </Button>
        </div>

        <Tabs defaultValue="tickets" className="w-full flex gap-6">
          <TabsList className="flex flex-col h-fit w-64 shrink-0 bg-card border border-border rounded-lg p-2 gap-1">
            <TabsTrigger value="hub" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              TOP 1000 Hub
            </TabsTrigger>
            <TabsTrigger value="badges" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Badges
            </TabsTrigger>
            <TabsTrigger value="startup-feedback" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Startup feedback
            </TabsTrigger>
            <TabsTrigger value="gala-seating" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Gala Dinner seating
            </TabsTrigger>
            <TabsTrigger value="tickets" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Ticket Registrations 2026
            </TabsTrigger>
            <TabsTrigger value="confirmed-speakers" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Confirmed Speakers 2026
            </TabsTrigger>
            <TabsTrigger value="gala-rsvps-2026" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Gala Dinner RSVPs 2026
            </TabsTrigger>
            <TabsTrigger value="locations-2026" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Locations 2026
            </TabsTrigger>
            <TabsTrigger value="speaker-card-downloads" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Speaker Image Downloads
            </TabsTrigger>
            <TabsTrigger value="speakers-2026" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Speaker Recommendations 2026
            </TabsTrigger>
            <TabsTrigger value="ip-workshop" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              IP Workshop
            </TabsTrigger>
            <TabsTrigger value="consent" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Consent Forms
            </TabsTrigger>
            <TabsTrigger value="waitlist" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Waitlist 2026
            </TabsTrigger>
            <TabsTrigger value="partners" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Partners 2026
            </TabsTrigger>
            <TabsTrigger value="contact" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Contact Messages
            </TabsTrigger>
            <TabsTrigger value="submissions" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Session Submissions
            </TabsTrigger>
            <TabsTrigger value="rsvp" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              RSVP Submissions
            </TabsTrigger>
            <TabsTrigger value="guest-rsvp" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Guest RSVPs
            </TabsTrigger>
            <TabsTrigger value="experts" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              Expert Recommendations
            </TabsTrigger>
            <TabsTrigger value="admins" className="rounded-md justify-start w-full text-left data-[state=active]:bg-[#C70828] data-[state=active]:text-white text-muted-foreground hover:text-foreground">
              User Management
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 min-w-0">
            <TabsContent value="hub" className="mt-0">
              <HubAdmin />
            </TabsContent>
            <TabsContent value="badges" className="mt-0">
              <Badges />
            </TabsContent>
            <TabsContent value="startup-feedback" className="mt-0">
              <StartupFeedback />
            </TabsContent>
            <TabsContent value="gala-seating" className="mt-0">
              <GalaSeating />
            </TabsContent>
          <TabsContent value="submissions">
            {submissions.length > 0 && (
              <div className="mb-4 flex justify-end">
                <Button
                  onClick={handleExportSubmissions}
                  variant="outline" className="rounded-md font-inter font-semibold bg-card"
                >
                  Export All Sessions to CSV
                </Button>
              </div>
            )}
            {submissions.length === 0 ? (
              <Card className="rounded-none">
                <CardContent className="py-12 text-center">
                  <p className="font-inter text-[#797B8E]">No submissions yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {submissions.map((submission) => (
                  <Card key={submission.id} className="rounded-none">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle className="font-inter font-bold text-lg text-foreground">
                        {submission.name}
                      </CardTitle>
                      <Button
                        onClick={() => handleDeleteSubmission(submission.id)}
                        variant="destructive"
                        size="sm"
                        className="rounded-none bg-[#C70828] hover:bg-[#A80E34]"
                      >
                        Delete
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-2 font-inter text-sm">
                      <p><strong>Email:</strong> {submission.email}</p>
                      <p><strong>LinkedIn:</strong> <a href={submission.linkedin} target="_blank" rel="noopener noreferrer" className="text-[#C70828] hover:underline">{submission.linkedin}</a></p>
                      <p><strong>Workshop:</strong> {submission.workshop === 'industry' ? 'Workshop 1 - Building Industry Partnerships' : 'Workshop 2 – Advancing Academic Collaboration'}</p>
                      <p><strong>Track:</strong> {submission.track === 'life-sciences' ? 'Life Sciences' : submission.track === 'deeptech' ? 'DeepTech' : 'Energy & Sustainability'}</p>
                      <p><strong>Locations:</strong> {[submission.stanford && 'Stanford', submission.berkeley && 'Berkeley'].filter(Boolean).join(', ')}</p>
                      <p className="text-[#797B8E] text-xs"><strong>Submitted:</strong> {new Date(submission.created_at).toLocaleString()}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="rsvp">
            {rsvpSubmissions.length > 0 && (
              <div className="mb-4 flex justify-end">
                <Button
                  onClick={handleExportRSVPs}
                  variant="outline" className="rounded-md font-inter font-semibold bg-card"
                >
                  Export All RSVPs to CSV
                </Button>
              </div>
            )}
            {rsvpSubmissions.length === 0 ? (
              <Card className="rounded-none">
                <CardContent className="py-12 text-center">
                  <p className="font-inter text-[#797B8E]">No RSVP submissions yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {rsvpSubmissions.map((rsvp) => (
                  <Card key={rsvp.id} className="rounded-none">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle className="font-inter font-bold text-lg text-foreground">
                        {rsvp.name}
                      </CardTitle>
                      <Button
                        onClick={() => handleDeleteRSVP(rsvp.id)}
                        variant="destructive"
                        size="sm"
                        className="rounded-none bg-[#C70828] hover:bg-[#A80E34]"
                      >
                        Delete
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-2 font-inter text-sm">
                      <p><strong>Email:</strong> {rsvp.email}</p>
                      <p><strong>Attendance:</strong> <span className={`font-semibold ${
                        rsvp.attendance === 'yes' ? 'text-green-600' : 
                        rsvp.attendance === 'maybe' ? 'text-yellow-600' : 
                        'text-red-600'
                      }`}>
                        {rsvp.attendance.charAt(0).toUpperCase() + rsvp.attendance.slice(1)}
                      </span></p>
                      {rsvp.interested_sectors && rsvp.interested_sectors.length > 0 && (
                        <div>
                          <p className="font-semibold mb-1">Interested Sectors:</p>
                          <ul className="list-disc list-inside pl-2 space-y-1 text-[#797B8E]">
                            {rsvp.interested_sectors.map((sector, idx) => (
                              <li key={idx}>{sector}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <p className="text-[#797B8E] text-xs pt-2"><strong>Submitted:</strong> {new Date(rsvp.created_at).toLocaleString()}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="guest-rsvp">
            {guestRsvpSubmissions.length > 0 && (
              <div className="mb-4 flex justify-end">
                <Button
                  onClick={handleExportGuestRSVPs}
                  variant="outline" className="rounded-md font-inter font-semibold bg-card"
                >
                  Export All Guest RSVPs to CSV
                </Button>
              </div>
            )}
            {guestRsvpSubmissions.length === 0 ? (
              <Card className="rounded-none">
                <CardContent className="py-12 text-center">
                  <p className="font-inter text-[#797B8E]">No guest RSVP submissions yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {guestRsvpSubmissions.map((rsvp) => (
                  <Card key={rsvp.id} className="rounded-none">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle className="font-inter font-bold text-lg text-foreground">
                        {rsvp.name} {rsvp.surname}
                      </CardTitle>
                      <Button
                        onClick={() => handleDeleteGuestRSVP(rsvp.id)}
                        variant="destructive"
                        size="sm"
                        className="rounded-none bg-[#C70828] hover:bg-[#A80E34]"
                      >
                        Delete
                      </Button>
                    </CardHeader>
                    <CardContent className="space-y-2 font-inter text-sm">
                      <p><strong>Email:</strong> {rsvp.email}</p>
                      {rsvp.organization && <p><strong>Organization:</strong> {rsvp.organization}</p>}
                      {rsvp.role && <p><strong>Role:</strong> {rsvp.role}</p>}
                      {rsvp.linkedin && (
                        <p><strong>LinkedIn:</strong> <a href={rsvp.linkedin} target="_blank" rel="noopener noreferrer" className="text-[#C70828] hover:underline">{rsvp.linkedin}</a></p>
                      )}
                      <p><strong>Attendance:</strong> <span className={`font-semibold ${
                        rsvp.attendance === 'yes' ? 'text-green-600' : 
                        rsvp.attendance === 'maybe' ? 'text-yellow-600' : 
                        'text-red-600'
                      }`}>
                        {rsvp.attendance.charAt(0).toUpperCase() + rsvp.attendance.slice(1)}
                      </span></p>
                      {rsvp.interested_sectors && rsvp.interested_sectors.length > 0 && (
                        <div>
                          <p className="font-semibold mb-1">Interested Sectors:</p>
                          <ul className="list-disc list-inside pl-2 space-y-1 text-[#797B8E]">
                            {rsvp.interested_sectors.map((sector, idx) => (
                              <li key={idx}>{sector}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <p className="text-[#797B8E] text-xs pt-2"><strong>Submitted:</strong> {new Date(rsvp.created_at).toLocaleString()}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="experts">
            {expertRecommendations.length === 0 ? (
              <Card className="rounded-none">
                <CardContent className="py-12 text-center">
                  <p className="font-inter text-[#797B8E]">No expert recommendations yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {expertRecommendations.map((recommendation) => (
                  <Card key={recommendation.id} className="rounded-none">
                    <CardHeader>
                      <CardTitle className="font-inter font-bold text-lg text-foreground">
                        {recommendation.expert_full_name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 font-inter text-sm">
                      <div className="border-b border-gray-200 pb-3">
                        <p className="text-xs text-[#797B8E] uppercase font-semibold mb-2">Expert Information</p>
                        {recommendation.expert_email && <p><strong>Email:</strong> {recommendation.expert_email}</p>}
                        {recommendation.expert_phone && <p><strong>Phone:</strong> {recommendation.expert_phone}</p>}
                        {recommendation.expert_linkedin && (
                          <p><strong>LinkedIn:</strong> <a href={recommendation.expert_linkedin} target="_blank" rel="noopener noreferrer" className="text-[#C70828] hover:underline">{recommendation.expert_linkedin}</a></p>
                        )}
                        <p><strong>Sector:</strong> {recommendation.expert_sector}</p>
                        <p><strong>Warm Introduction:</strong> {recommendation.warm_intro ? 'Yes' : 'No'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#797B8E] uppercase font-semibold mb-2">Submitted By</p>
                        <p><strong>Name:</strong> {recommendation.submitter_name}</p>
                        <p><strong>Email:</strong> {recommendation.submitter_email}</p>
                        <p className="text-[#797B8E] text-xs mt-2"><strong>Submitted:</strong> {new Date(recommendation.created_at).toLocaleString()}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="speakers-2026">
            {speakerSuggestions.length > 0 && (
              <div className="mb-4 flex justify-end">
                <Button
                  onClick={handleExportSpeakerSuggestions}
                  variant="outline" className="rounded-md font-inter font-semibold bg-card"
                >
                  Export Speaker Recommendations 2026 to CSV
                </Button>
              </div>
            )}
            {speakerSuggestions.length === 0 ? (
              <Card className="rounded-none">
                <CardContent className="py-12 text-center">
                  <p className="font-inter text-[#797B8E]">No speaker suggestions yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {speakerSuggestions.map((s) => (
                  <Card key={s.id} className="rounded-none">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle className="font-inter font-bold text-lg text-foreground">
                        {s.speaker_name}
                      </CardTitle>
                      <span className="font-inter text-xs uppercase tracking-wide bg-[#C70828] text-white px-2 py-1">
                        Speaker Recommendations 2026
                      </span>
                    </CardHeader>
                    <CardContent className="space-y-3 font-inter text-sm">
                      <div className="border-b border-gray-200 pb-3">
                        <p className="text-xs text-[#797B8E] uppercase font-semibold mb-2">Speaker Information</p>
                        {s.speaker_title && <p><strong>Title:</strong> {s.speaker_title}</p>}
                        {s.speaker_organization && <p><strong>Organization:</strong> {s.speaker_organization}</p>}
                        {s.speaker_email && <p><strong>Email:</strong> {s.speaker_email}</p>}
                        {s.speaker_linkedin && (
                          <p><strong>LinkedIn:</strong> <a href={s.speaker_linkedin} target="_blank" rel="noopener noreferrer" className="text-[#C70828] hover:underline">{s.speaker_linkedin}</a></p>
                        )}
                        <p><strong>Focus Area:</strong> {s.focus_area}</p>
                        {s.why_speaker && <p className="mt-2"><strong>Why:</strong> {s.why_speaker}</p>}
                      </div>
                      <div>
                        <p className="text-xs text-[#797B8E] uppercase font-semibold mb-2">Submitted By</p>
                        <p><strong>Name:</strong> {s.submitter_name}</p>
                        <p><strong>Email:</strong> {s.submitter_email}</p>
                        <p className="text-[#797B8E] text-xs mt-2"><strong>Submitted:</strong> {new Date(s.created_at).toLocaleString()}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="ip-workshop">
            {ipWorkshopSignups.length > 0 && (
              <div className="mb-4 flex justify-end">
                <Button
                  onClick={handleExportIpWorkshopSignups}
                  variant="outline" className="rounded-md font-inter font-semibold bg-card"
                >
                  Export IP Workshop Signups to CSV
                </Button>
              </div>
            )}
            {ipWorkshopSignups.length === 0 ? (
              <Card className="rounded-none">
                <CardContent className="py-12 text-center">
                  <p className="font-inter text-[#797B8E]">No IP workshop signups yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {ipWorkshopSignups.map((s) => (
                  <Card key={s.id} className="rounded-none">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle className="font-inter font-bold text-lg text-foreground">
                        {s.name} {s.surname}
                      </CardTitle>
                      <span className="font-inter text-xs uppercase tracking-wide bg-[#C70828] text-white px-2 py-1">
                        IP Workshop
                      </span>
                    </CardHeader>
                    <CardContent className="space-y-3 font-inter text-sm">
                      <div>
                        <p className="text-xs text-[#797B8E] uppercase font-semibold mb-2">Participant</p>
                        <p><strong>Organization:</strong> {s.organization}</p>
                        <p><strong>Email:</strong> {s.email}</p>
                        {s.mobile && <p><strong>Mobile:</strong> {s.mobile}</p>}
                        <p className="text-[#797B8E] text-xs mt-2"><strong>Submitted:</strong> {new Date(s.created_at).toLocaleString()}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="consent">
            {consentSubmissions.length > 0 && (
              <div className="mb-4 flex justify-end">
                <Button
                  onClick={handleExportConsentSubmissions}
                  variant="outline" className="rounded-md font-inter font-semibold bg-card"
                >
                  Export Consent Forms to CSV
                </Button>
              </div>
            )}
            {consentSubmissions.length === 0 ? (
              <Card className="rounded-none">
                <CardContent className="py-12 text-center">
                  <p className="font-inter text-[#797B8E]">No consent form submissions yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-6">
                {consentSubmissions.map((s) => (
                  <Card key={s.id} className="rounded-none">
                    <CardHeader className="flex flex-row items-center justify-between">
                      <CardTitle className="font-inter font-bold text-lg text-foreground">
                        {s.full_name}
                      </CardTitle>
                      <span className="font-inter text-xs uppercase tracking-wide bg-[#C70828] text-white px-2 py-1">
                        Consent Form
                      </span>
                    </CardHeader>
                    <CardContent className="space-y-3 font-inter text-sm">
                      <div className="border-b border-gray-200 pb-3">
                        <p className="text-xs text-[#797B8E] uppercase font-semibold mb-2">Participant</p>
                        <p><strong>Email:</strong> {s.email}</p>
                        <p><strong>Organization:</strong> {s.organization}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[#797B8E] uppercase font-semibold mb-2">Consent Preferences</p>
                        <p><strong>Photography and video:</strong> {consentLabel(s.photo_video_consent)}</p>
                        <p><strong>Workshop photography:</strong> {consentLabel(s.workshop_photo_consent)}</p>
                        <p><strong>Poster publication:</strong> {consentLabel(s.poster_consent)}</p>
                        <p className="text-[#797B8E] text-xs mt-2"><strong>Submitted:</strong> {new Date(s.created_at).toLocaleString()}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="waitlist">

            {waitlistEntries.length > 0 && (
              <div className="mb-4 flex justify-end">
                <Button
                  onClick={handleExportWaitlist}
                  variant="outline" className="rounded-md font-inter font-semibold bg-card"
                >
                  Export Waitlist to CSV
                </Button>
              </div>
            )}
            {waitlistEntries.length === 0 ? (
              <Card className="rounded-none">
                <CardContent className="py-12 text-center">
                  <p className="font-inter text-[#797B8E]">No waitlist entries yet</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {waitlistEntries.map((entry) => (
                  <Card key={entry.id} className="rounded-none">
                    <CardContent className="py-4 flex justify-between items-start">
                      <div className="space-y-1 font-inter text-sm">
                        <p className="font-bold text-base text-foreground">{entry.name}</p>
                        <p className="text-foreground">{entry.email}</p>
                        <p className="text-[#797B8E] text-xs">
                          Signed up: {new Date(entry.created_at).toLocaleString()}
                        </p>
                      </div>
                      <Button
                        onClick={() => handleDeleteWaitlist(entry.id)}
                        variant="destructive"
                        size="sm"
                        className="rounded-none bg-[#C70828] hover:bg-[#A80E34]"
                      >
                        Delete
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="admins" className="space-y-6">
            {!showCreateAdmin ? (
              <>
                <div className="flex justify-between items-center">
                  <h2 className="font-inter font-extrabold text-xl text-foreground">Admin Users</h2>
                  <Button
                    onClick={() => setShowCreateAdmin(true)}
                    className="bg-[#C70828] hover:bg-[#A80E34] text-white font-inter font-semibold rounded-none"
                  >
                    + Create New Admin
                  </Button>
                </div>

                {adminUsers.length === 0 ? (
                  <Card className="rounded-none">
                    <CardContent className="py-12 text-center">
                      <p className="font-inter text-[#797B8E]">No admin users found</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-4">
                    {adminUsers.map((admin) => (
                      <Card key={admin.user_id} className="rounded-none">
                        <CardContent className="py-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-1">
                              <p className="font-inter font-bold text-base text-foreground">
                                {admin.full_name || 'No name'}
                                {admin.user_id === user?.id && (
                                  <span className="ml-2 text-xs font-normal text-[#C70828]">(You)</span>
                                )}
                              </p>
                              <p className="font-inter text-sm text-[#797B8E]">
                                {admin.email}
                              </p>
                              <p className="font-inter text-xs text-[#797B8E]">
                                Added: {new Date(admin.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            {admin.user_id !== user?.id && (
                              <Button
                                onClick={() => handleDeleteAdmin(admin.user_id)}
                                variant="destructive"
                                size="sm"
                                className="rounded-none"
                              >
                                Remove Access
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <Card className="rounded-none">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="font-inter font-bold text-xl text-foreground">
                      Create New Admin User
                    </CardTitle>
                    <Button
                      onClick={() => {
                        setShowCreateAdmin(false);
                        setNewAdminEmail("");
                        setNewAdminPassword("");
                      }}
                      variant="ghost"
                      className="rounded-none"
                    >
                      Cancel
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateAdmin} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="adminEmail">Email</Label>
                      <Input
                        id="adminEmail"
                        type="email"
                        placeholder="Enter admin email"
                        value={newAdminEmail}
                        onChange={(e) => setNewAdminEmail(e.target.value)}
                        className="rounded-none"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="adminPassword">Password</Label>
                      <Input
                        id="adminPassword"
                        type="password"
                        placeholder="Enter password (min 8 characters)"
                        value={newAdminPassword}
                        onChange={(e) => setNewAdminPassword(e.target.value)}
                        className="rounded-none"
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={creatingAdmin}
                      className="w-full bg-[#C70828] hover:bg-[#A80E34] text-white font-inter font-semibold text-sm uppercase rounded-none"
                    >
                      {creatingAdmin ? "Creating..." : "Create Admin User"}
                    </Button>
                  </form>
                </CardContent>
               </Card>
             )}
          </TabsContent>

            <TabsContent value="tickets" className="mt-0">
              <TicketRegistrations registrations={ticketRegs} onDeleted={ids => setTicketRegs(current => current.filter(r => !ids.includes(r.id)))} />
            </TabsContent>

            <TabsContent value="confirmed-speakers" className="mt-0">
              <ConfirmedSpeakers />
            </TabsContent>

            <TabsContent value="gala-rsvps-2026" className="mt-0">
              <GalaRsvps2026 />
            </TabsContent>

            <TabsContent value="locations-2026" className="mt-0">
              <Locations2026 />
            </TabsContent>

            <TabsContent value="speaker-card-downloads" className="mt-0">
              <SpeakerCardDownloads />
            </TabsContent>

            <TabsContent value="partners" className="mt-0">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-semibold text-foreground">Partners 2026</h3>
                  <Button
                    onClick={handleExportPartnerInquiries}
                    className="bg-[#C70828] hover:bg-[#A80E34] text-white font-inter font-semibold text-sm uppercase rounded-none"
                  >
                    Export CSV
                  </Button>
                </div>

                {partnerInquiries.length === 0 ? (
                  <p className="text-muted-foreground text-center py-12">No partner inquiries yet.</p>
                ) : (
                  <div className="space-y-4">
                    {partnerInquiries.map((p) => (
                      <div key={p.id} className="bg-card border border-border rounded-lg p-4 shadow-sm">
                        <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                          <div>
                            <span className="text-foreground font-semibold">{p.name}</span>
                            <span className="text-muted-foreground ml-2">{p.organization}</span>
                          </div>
                          <span className="text-muted-foreground text-xs">
                            {new Date(p.created_at).toLocaleString()}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-foreground/80">
                          {p.role && <div><span className="text-muted-foreground">Role:</span> {p.role}</div>}
                          <div><span className="text-muted-foreground">Email:</span> {p.email}</div>
                          <div><span className="text-muted-foreground">Type:</span> {p.org_type}</div>
                          {p.website && (
                            <div>
                              <span className="text-muted-foreground">Website:</span>{" "}
                              <a href={p.website} target="_blank" rel="noopener noreferrer" className="text-[#C70828] hover:underline">
                                {p.website}
                              </a>
                            </div>
                          )}
                          {p.linkedin && (
                            <div>
                              <span className="text-muted-foreground">LinkedIn:</span>{" "}
                              <a href={p.linkedin} target="_blank" rel="noopener noreferrer" className="text-[#C70828] hover:underline">
                                {p.linkedin}
                              </a>
                            </div>
                          )}
                        </div>
                        {p.area_of_interest && (
                          <div className="mt-2 text-sm text-foreground/80">
                            <span className="text-muted-foreground">Area of interest:</span> {p.area_of_interest}
                          </div>
                        )}
                        {p.collaboration_type && (
                          <div className="mt-1 text-sm text-foreground/80">
                            <span className="text-muted-foreground">Collaboration type:</span> {p.collaboration_type}
                          </div>
                        )}
                        {p.details && (
                          <div className="mt-1 text-sm text-foreground/80">
                            <span className="text-muted-foreground">Details:</span> {p.details}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="contact" className="mt-0">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-2xl font-semibold text-foreground">Contact Messages</h3>
                  <Button
                    onClick={handleExportContactMessages}
                    className="bg-[#C70828] hover:bg-[#A80E34] text-white font-inter font-semibold text-sm uppercase rounded-none"
                  >
                    Export CSV
                  </Button>
                </div>

                {contactMessages.length === 0 ? (
                  <p className="text-muted-foreground text-center py-12">No contact messages yet.</p>
                ) : (
                  <div className="space-y-4">
                    {contactMessages.map((c) => (
                      <div key={c.id} className="bg-card border border-border rounded-lg p-4 shadow-sm">
                        <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                          <div>
                            <span className="text-foreground font-semibold">{c.name}</span>
                            <span className="text-muted-foreground ml-2">{c.email}</span>
                          </div>
                          <span className="text-muted-foreground text-xs">
                            {new Date(c.created_at).toLocaleString()}
                          </span>
                        </div>
                        {c.organization && (
                          <div className="text-sm text-foreground/80 mb-1">
                            <span className="text-muted-foreground">Organization:</span> {c.organization}
                          </div>
                        )}
                        <div className="text-sm text-foreground/80 mb-2">
                          <span className="text-muted-foreground">Subject:</span> {c.subject}
                        </div>
                        <div className="text-sm text-foreground/80 mt-2 whitespace-pre-wrap">
                          {c.message}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </div>
  );
};

export default Admin;