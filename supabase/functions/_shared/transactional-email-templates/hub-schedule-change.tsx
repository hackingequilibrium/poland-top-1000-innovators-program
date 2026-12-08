/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Hr, Html, Link, Preview, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props { firstName?: string; title?: string; message?: string; sessionLabel?: string }

const Email = ({ firstName = '', title = '', message = '', sessionLabel = '' }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>A change to a session you are part of: {title}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={eyebrow}>TOP 1000 INNOVATORS · SUMMIT II</Text>
        <Heading style={h1}>{title}</Heading>
        <Text style={p}>Hello{firstName ? ` ${firstName}` : ''},</Text>
        <Text style={p}>There is a change to a session you are part of{sessionLabel ? ':' : '.'}</Text>
        {sessionLabel ? <Text style={session}>{sessionLabel}</Text> : null}
        {message.split(/\n{2,}/).filter(Boolean).map((paragraph, index) => <Text key={index} style={{ ...p, whiteSpace: 'pre-line' }}>{paragraph}</Text>)}
        <Button href="https://top1000.polsv.org/hub/agenda" style={button}>View in my agenda</Button>
        <Hr style={hr} />
        <Text style={p}>Questions? Reply to <Link href="mailto:info@polsv.org" style={link}>info@polsv.org</Link>.</Text>
        <Text style={p}>Warm regards,<br />The PolSV Team</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => `Schedule change: ${data.title ?? 'TOP 1000 Summit'}`,
  displayName: 'Summit Hub schedule change (speakers)',
  previewData: { firstName: 'Anna', title: 'Workshop 2A moves to the Gold Lounge', sessionLabel: 'Day 2 · 1:55–3:10 PM · Workshop 2A', message: 'Tue 15 Dec · 1:55–3:10 PM. One floor up from the main hall.' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '36px 30px', maxWidth: '600px' }
const eyebrow = { color: '#C0262D', fontSize: '12px', fontWeight: 700, letterSpacing: '1.5px', margin: '0 0 18px' }
const h1 = { color: '#0F1435', fontSize: '26px', fontWeight: 700, margin: '0 0 20px' }
const p = { color: '#33363d', fontSize: '15px', lineHeight: '23px', margin: '0 0 16px' }
const session = { color: '#0F1435', fontSize: '15px', fontWeight: 700, lineHeight: '23px', margin: '0 0 16px', padding: '12px 14px', backgroundColor: '#F1F3FA', borderRadius: '8px' }
const button = { backgroundColor: '#1E2B6E', color: '#ffffff', fontSize: '15px', fontWeight: 700, borderRadius: '8px', padding: '12px 20px', textDecoration: 'none', margin: '4px 0 8px' }
const link = { color: '#0F1435', textDecoration: 'underline' }
const hr = { borderColor: '#E3E8F0', margin: '24px 0' }
