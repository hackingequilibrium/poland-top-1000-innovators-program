/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Hr, Html, Link, Preview, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props { title?: string; message?: string; linkUrl?: string; linkLabel?: string }

// The update's own text is the whole email, so its greeting and sign-off are not repeated here.
const bold = (text: string) => text.split(/(\*\*[^*\n]+\*\*)/g).filter(Boolean).map((part, index) =>
  part.startsWith('**') && part.endsWith('**') ? <strong key={index}>{part.slice(2, -2)}</strong> : <React.Fragment key={index}>{part}</React.Fragment>)

const Email = ({ title = '', message = '', linkUrl = '', linkLabel = '' }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{title}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={eyebrow}>TOP 1000 INNOVATORS · SUMMIT II</Text>
        <Heading style={h1}>{title}</Heading>
        {message.replace(/\r\n/g, '\n').split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => <Text key={index} style={{ ...p, whiteSpace: 'pre-line' }}>{bold(paragraph)}</Text>)}
        {/^https?:\/\//.test(linkUrl) ? <Button href={linkUrl} style={button}>{linkLabel || 'Open the Hub'}</Button> : null}
        <Hr style={hr} />
        <Text style={small}>You are receiving this because you are a participant of the TOP 1000 Summit II. Questions? Write to <Link href="mailto:info@polsv.org" style={link}>info@polsv.org</Link>.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => String(data.title ?? 'An update from the TOP 1000 Summit'),
  displayName: 'Summit Hub update (participants)',
  previewData: { title: 'Your workshop groups and schedules are now live!', message: 'Hello,\n\nYour workshop group and your workshops are ready in the Hub.\n\n**On Home:** your group number.\n**In My agenda:** your workshops and rooms.', linkUrl: 'https://top1000.polsv.org/hub/agenda', linkLabel: 'View My agenda' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '36px 30px', maxWidth: '600px', backgroundColor: '#ffffff' }
const eyebrow = { color: '#C0262D', fontSize: '12px', fontWeight: 700, letterSpacing: '1.5px', margin: '0 0 18px' }
const h1 = { color: '#0F1435', fontSize: '26px', fontWeight: 700, margin: '0 0 20px' }
const p = { color: '#33363d', fontSize: '15px', lineHeight: '23px', margin: '0 0 16px' }
const small = { color: '#5b6070', fontSize: '13px', lineHeight: '20px', margin: '0' }
const button = { backgroundColor: '#1E2B6E', color: '#ffffff', fontSize: '15px', fontWeight: 700, borderRadius: '8px', padding: '12px 20px', textDecoration: 'none', margin: '4px 0 8px' }
const link = { color: '#0F1435', textDecoration: 'underline' }
const hr = { borderColor: '#E3E8F0', margin: '24px 0' }
