/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  to?: string
}

import { template as speakerSuggestionAdmin } from './speaker-suggestion-admin.tsx'
import { template as partnerInquiryAdmin } from './partner-inquiry-admin.tsx'
import { template as contactMessageAdmin } from './contact-message-admin.tsx'
import { template as ticketRegistrationConfirmation } from './ticket-registration-confirmation.tsx'
import { template as ticketRegistrationAdmin } from './ticket-registration-admin.tsx'
import { template as ipWorkshopSignupAdmin } from './ip-workshop-signup-admin.tsx'
import { template as consentSubmissionAdmin } from './consent-submission-admin.tsx'
import { template as hubInvitation } from './hub-invitation.tsx'
import { template as hubRequestDeclined } from './hub-request-declined.tsx'
import { template as hubJoinRequestAdmin } from './hub-join-request-admin.tsx'
import { template as hubDeletionRequestAdmin } from './hub-deletion-request-admin.tsx'
import { template as hubMeetMatch } from './hub-meet-match.tsx'
import { template as hubScheduleChange } from './hub-schedule-change.tsx'
import { template as hubUpdate } from './hub-update.tsx'

export const TEMPLATES: Record<string, TemplateEntry> = {
  'speaker-suggestion-admin': speakerSuggestionAdmin,
  'partner-inquiry-admin': partnerInquiryAdmin,
  'contact-message-admin': contactMessageAdmin,
  'ticket-registration-confirmation': ticketRegistrationConfirmation,
  'ticket-registration-admin': ticketRegistrationAdmin,
  'ip-workshop-signup-admin': ipWorkshopSignupAdmin,
  'consent-submission-admin': consentSubmissionAdmin,
  'hub-invitation': hubInvitation,
  'hub-request-declined': hubRequestDeclined,
  'hub-join-request-admin': hubJoinRequestAdmin,
  'hub-schedule-change': hubScheduleChange,
  'hub-update': hubUpdate,
  'hub-meet-match': hubMeetMatch,
  'hub-deletion-request-admin': hubDeletionRequestAdmin,
}
