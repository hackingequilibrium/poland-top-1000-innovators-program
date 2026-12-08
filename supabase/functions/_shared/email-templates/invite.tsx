/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface InviteEmailProps {
  siteName: string
  siteUrl: string
  confirmationUrl: string
}

export const InviteEmail = ({
  siteName,
  siteUrl,
  confirmationUrl,
}: InviteEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>You've been invited to join {siteName}</Preview>
    <Body className="email-light" style={main}>
      <Container className="email-light" style={container}>
        <Img src="https://top1000.polsv.org/__l5e/assets-v1/68c5b41c-e12b-46fb-a37e-620d08558bbc/polsv-email-logo.png" alt="Poland in Silicon Valley Center" width="72" height="72" style={{ marginBottom: '24px' }} />
        <Heading className="email-heading" style={h1}>You've been invited</Heading>
        <Text className="email-text" style={text}>
          You've been invited to join{' '}
          <Link href={siteUrl} style={link}>
            <strong>{siteName}</strong>
          </Link>
          . Click the button below to accept the invitation and create your
          account.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Accept Invitation
        </Button>
        <Text className="email-footer" style={footer}>
          If you weren't expecting this invitation, you can safely ignore this
          email.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default InviteEmail

const main = { backgroundColor: '#FFFFFF', fontFamily: 'Manrope, Arial, sans-serif' }
const container = { backgroundColor: '#FFFFFF', padding: '20px 25px' }
const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#111827',
  margin: '0 0 20px',
}
const text = {
  fontSize: '14px',
  color: '#374151',
  lineHeight: '1.5',
  margin: '0 0 25px',
}
const link = { color: 'inherit', textDecoration: 'underline' }
const button = {
  backgroundColor: '#DD313C',
  color: '#F7F6F2',
  fontSize: '14px',
  border: '1px solid #DD313C',
  borderRadius: '8px',
  padding: '12px 20px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#374151', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  .email-light { background-color: #FFFFFF !important; }
  .email-heading { color: #111827 !important; }
  .email-text, .email-footer { color: #374151 !important; }
  [data-ogsc] .email-light, [data-ogsb] .email-light { background-color: #FFFFFF !important; }
  [data-ogsc] .email-heading { color: #111827 !important; }
  [data-ogsc] .email-text, [data-ogsc] .email-footer { color: #374151 !important; }

  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #DD313C !important; color: #F7F6F2 !important; }
  }
  [data-ogsc] .dm-btn { background-color: #DD313C !important; color: #F7F6F2 !important; }
  [data-ogsb] .dm-btn { background-color: #DD313C !important; color: #F7F6F2 !important; }
`
