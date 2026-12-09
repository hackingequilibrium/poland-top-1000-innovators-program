/// <reference types="npm:@types/react@18.3.1" />
import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props { firstName?: string; otherName?: string; otherLine?: string; profileUrl?: string }

const Email = ({ firstName, otherName, otherLine, profileUrl }: Props) => {
  const other = otherName || 'Another participant'
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>You and {other} are both keen to meet at the TOP 1000 Summit</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={eyebrow}>TOP 1000 HUB</Text>
          <Heading style={h1}>You’re both keen to meet</Heading>
          <Text style={p}>{firstName ? `Hi ${firstName},` : 'Hi,'}</Text>
          <Text style={p}>You and {other} both said you’d like to meet at the summit.</Text>
          <Section style={card}>
            <Text style={name}>{other}</Text>
            {otherLine ? <Text style={line}>{otherLine}</Text> : null}
          </Section>
          <Text style={p}>{other} is now in My contacts in the Hub, with the contact details they chose to share. Say hello and agree on a time.</Text>
          {profileUrl ? <Button href={profileUrl} style={button}>Open profile</Button> : null}
          <Hr style={hr} />
          <Text style={footer}>You get this because you both tapped “I’d like to meet” in the TOP 1000 Hub.</Text>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: Email,
  subject: (data: Record<string, any>) => `You and ${data.otherName || 'another participant'} are both keen to meet`,
  displayName: 'Summit Hub meeting match',
  previewData: {
    firstName: 'Agata',
    otherName: 'Anna Kowalska',
    otherLine: 'Associate Professor, Warsaw University of Technology',
    profileUrl: 'https://top1000.polsv.org/hub/people/anna-kowalska',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '36px 30px', maxWidth: '600px' }
const eyebrow = { color: '#C0262D', fontSize: '12px', fontWeight: 700, letterSpacing: '1.5px', margin: '0 0 18px' }
const h1 = { color: '#0F1435', fontSize: '26px', fontWeight: 700, margin: '0 0 16px' }
const p = { color: '#33363d', fontSize: '15px', lineHeight: '23px', margin: '0 0 16px' }
const card = { backgroundColor: '#E8F4EC', borderLeft: '3px solid #1F6B3A', padding: '14px 18px', margin: '0 0 20px' }
const name = { color: '#0F1435', fontSize: '16px', fontWeight: 700, lineHeight: '22px', margin: '0' }
const line = { color: '#33363d', fontSize: '14px', lineHeight: '20px', margin: '4px 0 0' }
const button = { backgroundColor: '#0F1435', color: '#ffffff', fontSize: '15px', fontWeight: 600, padding: '12px 22px', borderRadius: '10px', textDecoration: 'none' }
const hr = { borderColor: '#E3E8F0', margin: '24px 0' }
const footer = { color: '#55575d', fontSize: '12px' }
