/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface ReauthenticationEmailProps {
  token: string
}

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head><style>{darkModeCss}</style></Head>
    <Preview>Your verification code</Preview>
    <Body className="email-light" style={main}>
      <Container className="email-light" style={container}>
        <Img src="https://top1000.polsv.org/__l5e/assets-v1/68c5b41c-e12b-46fb-a37e-620d08558bbc/polsv-email-logo.png" alt="Poland in Silicon Valley Center" width="72" height="72" style={{ marginBottom: '24px' }} />
        <Heading className="email-heading" style={h1}>Confirm reauthentication</Heading>
        <Text className="email-text" style={text}>Use the code below to confirm your identity:</Text>
        <Text className="email-heading" style={codeStyle}>{token}</Text>
        <Text className="email-footer" style={footer}>
          This code will expire shortly. If you didn't request this, you can
          safely ignore this email.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default ReauthenticationEmail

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
const codeStyle = {
  fontFamily: 'Courier, monospace',
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#111827',
  margin: '0 0 30px',
}
const footer = { fontSize: '12px', color: '#374151', margin: '30px 0 0' }

const darkModeCss = `
  .email-light { background-color: #FFFFFF !important; }
  .email-heading { color: #111827 !important; }
  .email-text, .email-footer { color: #374151 !important; }
  [data-ogsc] .email-light, [data-ogsb] .email-light { background-color: #FFFFFF !important; }
  [data-ogsc] .email-heading { color: #111827 !important; }
  [data-ogsc] .email-text, [data-ogsc] .email-footer { color: #374151 !important; }
`
