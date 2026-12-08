/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props { firstName?: string; actionLink?: string; customMessage?: string }

const Email = ({ firstName = '', actionLink = '', customMessage = '' }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your secure invitation to the TOP 1000 Summit Hub</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={eyebrow}>TOP 1000 INNOVATORS · SUMMIT II</Text>
        <Heading style={h1}>Your Summit Hub is ready</Heading>
        <Text style={p}>Hello{firstName ? ` ${firstName}` : ''},</Text>
        <Text style={p}>You’re invited to the private Summit Hub for <strong>14–17 December 2026</strong>. Find your personal agenda, workshop assignments, participant directory and organizer updates in one place.</Text>
        {customMessage ? <Section style={card}><Text style={message}>{customMessage}</Text></Section> : null}
        <Section style={buttonRow}><Button href={actionLink} style={button}>Open your secure invitation</Button></Section>
        <Text style={small}>This single-use link expires for your security. After activating your Hub, you can return at any time using your approved email address.</Text>
        <Text style={small}>Your directory profile stays hidden unless you choose to make it visible. Email and phone sharing are separate, optional choices.</Text>
        <Hr style={hr} />
        <Text style={small}>If you weren’t expecting this invitation, contact <Link href="mailto:info@polsv.org" style={link}>info@polsv.org</Link>.</Text>
        <Text style={p}>Warm regards,<br />The PolSV Team</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: 'Your invitation to the TOP 1000 Summit Hub',
  displayName: 'Summit Hub invitation',
  previewData: { firstName: 'Anna', actionLink: 'https://top1000.polsv.org/hub', customMessage: 'We look forward to welcoming you in Silicon Valley.' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '36px 30px', maxWidth: '600px' }
const eyebrow = { color: '#C0262D', fontSize: '12px', fontWeight: 700, letterSpacing: '1.5px', margin: '0 0 18px' }
const h1 = { color: '#0F1435', fontSize: '28px', fontWeight: 700, margin: '0 0 20px' }
const p = { color: '#33363d', fontSize: '15px', lineHeight: '23px', margin: '0 0 16px' }
const card = { backgroundColor: '#F4F6FA', borderLeft: '3px solid #E5484D', padding: '12px 16px', margin: '18px 0' }
const message = { color: '#33363d', fontSize: '15px', lineHeight: '23px', whiteSpace: 'pre-line' as const, margin: 0 }
const buttonRow = { padding: '10px 0 18px' }
const button = { backgroundColor: '#C0262D', borderRadius: '8px', color: '#ffffff', display: 'inline-block', fontSize: '15px', fontWeight: 700, padding: '14px 22px', textDecoration: 'none' }
const small = { color: '#626875', fontSize: '13px', lineHeight: '20px', margin: '0 0 14px' }
const link = { color: '#0F1435', textDecoration: 'underline' }
const hr = { borderColor: '#E3E8F0', margin: '24px 0' }
