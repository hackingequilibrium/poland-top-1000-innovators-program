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
  Preview,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface MagicLinkEmailProps {
  siteName: string
  token?: string
  confirmationUrl: string
}

export const MagicLinkEmail = ({
  siteName,
  token,
  confirmationUrl,
}: MagicLinkEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>Your sign-in code for {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Img src="https://top1000.polsv.org/__l5e/assets-v1/68c5b41c-e12b-46fb-a37e-620d08558bbc/polsv-email-logo.png" alt="Poland in Silicon Valley Center" width="72" height="72" style={{ marginBottom: '24px' }} />
        <Heading style={h1}>Your sign-in code</Heading>
        <Text style={text}>
          Enter the code below on the sign-in screen for {siteName}, or use the link.
          The code and link can be used once. Never share them with anyone.
        </Text>
        {token && <>
          <Text style={text}>Your sign-in code:</Text>
          <Text style={{ ...h1, fontFamily: 'Courier, monospace', fontSize: '32px' }}>{token}</Text>
        </>}
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Sign in
        </Button>
        <Text style={footer}>
          If you didn't request this link, you can safely ignore this email.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default MagicLinkEmail

const main = { backgroundColor: '#090D1A', fontFamily: 'Manrope, Arial, sans-serif' }
const container = { padding: '20px 25px' }
const h1 = {
  fontSize: '22px',
  fontWeight: 'bold' as const,
  color: '#F7F6F2',
  margin: '0 0 20px',
}
const text = {
  fontSize: '14px',
  color: '#A7ADBE',
  lineHeight: '1.5',
  margin: '0 0 25px',
}
const button = {
  backgroundColor: '#DD313C',
  color: '#F7F6F2',
  fontSize: '14px',
  border: '1px solid #DD313C',
  borderRadius: '8px',
  padding: '12px 20px',
  textDecoration: 'none',
}
const footer = { fontSize: '12px', color: '#A7ADBE', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #DD313C !important; color: #F7F6F2 !important; }
  }
  [data-ogsc] .dm-btn { background-color: #DD313C !important; color: #F7F6F2 !important; }
  [data-ogsb] .dm-btn { background-color: #DD313C !important; color: #F7F6F2 !important; }
`
