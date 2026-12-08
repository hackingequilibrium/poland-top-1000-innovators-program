/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props { fullName?: string; email?: string; organizationTitle?: string; participation?: string; adminUrl?: string }

const Row = ({ label, value }: { label: string; value?: string }) =>
  value ? (
    <Text style={row}><span style={labelStyle}>{label}: </span><span style={valueStyle}>{value}</span></Text>
  ) : null

const Email = ({ fullName, email, organizationTitle, participation, adminUrl }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{fullName || 'Someone'} asked to join the TOP 1000 Summit Hub</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={eyebrow}>TOP 1000 HUB</Text>
        <Heading style={h1}>New request to join</Heading>
        <Text style={p}>Someone asked to join the TOP 1000 Summit Hub. They were promised a decision within 24 hours.</Text>
        <Section style={card}>
          <Row label="Name" value={fullName} />
          <Row label="Email" value={email} />
          <Row label="Organization and title" value={organizationTitle} />
          <Row label="Taking part as" value={participation} />
        </Section>
        {adminUrl ? <Button href={adminUrl} style={button}>Review request</Button> : null}
        <Hr style={hr} />
        <Text style={footer}>Approve or decline it in the admin panel under TOP 1000 Hub → Join requests.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => `Hub: ${data.fullName || 'Someone'} asked to join`,
  displayName: 'Summit Hub join request (admin notification)',
  previewData: {
    fullName: 'Anna Kowalska',
    email: 'anna@example.com',
    organizationTitle: 'Warsaw University of Technology, Associate Professor',
    participation: 'Summit participant',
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
const footer = { color: '#8a8d94', fontSize: '12px' }
