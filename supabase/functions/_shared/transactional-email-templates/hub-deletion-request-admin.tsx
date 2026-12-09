/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props { fullName?: string; email?: string; adminUrl?: string }

const Row = ({ label, value }: { label: string; value?: string }) =>
  value ? (
    <Text style={row}><span style={labelStyle}>{label}: </span><span style={valueStyle}>{value}</span></Text>
  ) : null

const Email = ({ fullName, email, adminUrl }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{fullName || 'A participant'} asked to delete their TOP 1000 Hub account</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={eyebrow}>TOP 1000 HUB</Text>
        <Heading style={h1}>Account deletion request</Heading>
        <Text style={p}>A participant asked for their TOP 1000 Hub account to be deleted. They are already hidden from People; their record stays until you remove it.</Text>
        <Section style={card}>
          <Row label="Name" value={fullName} />
          <Row label="Email" value={email} />
        </Section>
        {adminUrl ? <Button href={adminUrl} style={button}>Open participants</Button> : null}
        <Hr style={hr} />
        <Text style={footer}>Remove them in the admin panel under TOP 1000 Hub → Participants. They can cancel the request until then.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => `Hub: ${data.fullName || 'A participant'} asked to delete their account`,
  displayName: 'Summit Hub account deletion request (admin notification)',
  previewData: {
    fullName: 'Anna Kowalska',
    email: 'anna@example.com',
    adminUrl: 'https://top1000.polsv.org/admin',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '36px 30px', maxWidth: '600px' }
const eyebrow = { color: '#C0262D', fontSize: '12px', fontWeight: 700, letterSpacing: '1.5px', margin: '0 0 18px' }
const h1 = { color: '#0F1435', fontSize: '26px', fontWeight: 700, margin: '0 0 16px' }
const p = { color: '#33363d', fontSize: '15px', lineHeight: '23px', margin: '0 0 16px' }
const card = { backgroundColor: '#F4F7FC', borderLeft: '3px solid #0F1435', padding: '16px 18px', margin: '0 0 22px' }
const row = { fontSize: '14px', lineHeight: '20px', margin: '0 0 6px' }
const labelStyle = { color: '#55575d' }
const valueStyle = { color: '#0F1435', fontWeight: 600 }
const button = { backgroundColor: '#0F1435', color: '#ffffff', fontSize: '15px', fontWeight: 600, padding: '12px 22px', borderRadius: '10px', textDecoration: 'none' }
const hr = { borderColor: '#E3E8F0', margin: '24px 0' }
const footer = { color: '#55575d', fontSize: '12px' }
