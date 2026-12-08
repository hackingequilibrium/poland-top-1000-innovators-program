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
        <Text style={eyebrow}>TOP 1000 INNOVATORS OF POLAND IN SILICON VALLEY</Text>
        <Text style={eventDetails}>SUMMIT II | DECEMBER 14–17, 2026</Text>
        <Heading style={h1}>Welcome to your Summit Hub</Heading>
        <Text style={p}>Hi{firstName ? ` ${firstName}` : ''},</Text>
        <Text style={p}>With the TOP 1000 Innovators of Poland in Silicon Valley Summit just around the corner, we're excited to invite you to the Summit Hub, your digital companion throughout the event.</Text>
        <Text style={p}>Make the most of your Summit experience:</Text>
        <ul style={list}>
          <li style={listItem}>Access your personalized agenda and workshop group assignments.</li>
          <li style={listItem}>Discover and connect with fellow participants, speakers, and investors.</li>
          <li style={listItem}>Stay up to date with announcements and important event information.</li>
          <li style={listItem}>Personalize your profile and share your professional interests.</li>
        </ul>
        {customMessage ? <Section style={card}><Text style={message}>{customMessage}</Text></Section> : null}
        <Section style={buttonRow}><Button href={actionLink} style={button}>Access the Summit Hub</Button></Section>
        <Text style={p}>Your account is already set up. Simply follow your personal invitation link to get started. No download or password required.</Text>
        <Text style={p}>We encourage you to complete your profile and start making connections before the Summit.</Text>
        <Text style={p}>Looking forward to seeing you in Silicon Valley!</Text>
        <Text style={p}>The PolSV Team</Text>
        <Hr style={hr} />
        <Text style={small}>Your personal invitation link can only be used once and expires for your security. If it expires, you can request a new access link at <Link href="https://top1000.polsv.org/hub" style={link}>top1000.polsv.org/hub</Link>.</Text>
        <Text style={small}>You control your profile visibility and which contact details you share with other participants.</Text>
        <Text style={small}>Need assistance? Contact us at <Link href="mailto:info@polsv.org" style={link}>info@polsv.org</Link>.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: 'Your invitation to the TOP 1000 Summit Hub',
  displayName: 'Summit Hub invitation',
  previewData: { firstName: 'Anna', actionLink: 'https://top1000.polsv.org/hub', customMessage: '' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '36px 30px', maxWidth: '600px' }
const eyebrow = { color: '#C0262D', fontSize: '12px', fontWeight: 700, letterSpacing: '0', margin: '0 0 8px' }
const eventDetails = { color: '#626875', fontSize: '12px', lineHeight: '18px', margin: '0 0 24px' }
const h1 = { color: '#0F1435', fontSize: '28px', fontWeight: 700, margin: '0 0 20px' }
const p = { color: '#33363d', fontSize: '15px', lineHeight: '23px', margin: '0 0 16px' }
const list = { color: '#33363d', fontSize: '15px', lineHeight: '23px', paddingLeft: '22px', margin: '0 0 16px', listStylePosition: 'outside' as const }
const listItem = { paddingLeft: '2px', marginBottom: '8px' }
const card = { backgroundColor: '#F4F6FA', borderLeft: '3px solid #E5484D', padding: '12px 16px', margin: '18px 0' }
const message = { color: '#33363d', fontSize: '15px', lineHeight: '23px', whiteSpace: 'pre-line' as const, margin: 0 }
const buttonRow = { padding: '10px 0 18px' }
const button = { backgroundColor: '#C0262D', borderRadius: '8px', color: '#ffffff', display: 'inline-block', fontSize: '15px', fontWeight: 700, padding: '14px 22px', textDecoration: 'none' }
const small = { color: '#626875', fontSize: '13px', lineHeight: '20px', margin: '0 0 14px' }
const link = { color: '#0F1435', textDecoration: 'underline' }
const hr = { borderColor: '#E3E8F0', margin: '24px 0' }
