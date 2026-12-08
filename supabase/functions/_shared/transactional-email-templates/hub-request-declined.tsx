/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Container, Head, Heading, Hr, Html, Link, Preview, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props { fullName?: string }

const Email = ({ fullName = '' }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>An update on your request to join the TOP 1000 Summit Hub</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={eyebrow}>TOP 1000 INNOVATORS · SUMMIT II</Text>
        <Heading style={h1}>Your request to join the Hub</Heading>
        <Text style={p}>Hello{fullName ? ` ${fullName}` : ''},</Text>
        <Text style={p}>Thank you for asking to join the TOP 1000 Summit Hub. The Hub is reserved for confirmed summit participants, and we weren’t able to match your request to a registration, so we can’t give you access at this time.</Text>
        <Text style={p}>If you believe this is a mistake, or you registered with a different email address, reply to <Link href="mailto:info@polsv.org" style={link}>info@polsv.org</Link> and we’ll take another look.</Text>
        <Hr style={hr} />
        <Text style={p}>Warm regards,<br />The PolSV Team</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: 'Your request to join the TOP 1000 Summit Hub',
  displayName: 'Summit Hub request declined',
  previewData: { fullName: 'Anna Kowalska' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '36px 30px', maxWidth: '600px' }
const eyebrow = { color: '#C0262D', fontSize: '12px', fontWeight: 700, letterSpacing: '1.5px', margin: '0 0 18px' }
const h1 = { color: '#0F1435', fontSize: '28px', fontWeight: 700, margin: '0 0 20px' }
const p = { color: '#33363d', fontSize: '15px', lineHeight: '23px', margin: '0 0 16px' }
const link = { color: '#0F1435', textDecoration: 'underline' }
const hr = { borderColor: '#E3E8F0', margin: '24px 0' }
