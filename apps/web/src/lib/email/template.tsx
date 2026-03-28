import * as React from "react";
import {
  Html,
  Head,
  Body,
  Container,
  Heading,
  Text,
  Section,
  Button,
  Img,
  Hr,
} from "@react-email/components";

interface EmailTemplateProps {
  firstName: string;
  message: string;
}

const main = {
  backgroundColor: "#f6f9fc",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  padding: "40px 0",
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "32px",
  borderRadius: "8px",
  maxWidth: "480px",
};

const heading = {
  fontSize: "24px",
  fontWeight: "600",
  marginBottom: "16px",
  color: "#111827",
};

const section = {
  marginBottom: "24px",
};

const text = {
  fontSize: "16px",
  lineHeight: "1.6",
  color: "#374151",
};

const button = {
  backgroundColor: "#111827",
  color: "#ffffff",
  padding: "12px 20px",
  borderRadius: "6px",
  textDecoration: "none",
  display: "inline-block",
  fontSize: "14px",
  fontWeight: "500",
};

const hr = {
  borderColor: "#e5e7eb",
  margin: "24px 0",
};

const footer = {
  fontSize: "12px",
  color: "#6b7280",
};

export function EmailTemplate({ firstName, message }: EmailTemplateProps) {
  return (
    <Html>
      <Head />
      <Body style={main}>
        <Container style={container}>
          <Section style={{ textAlign: "center", marginBottom: "24px" }}>
            <Img
              src="https://insertscoutat.tha.haus/logo.svg"
              width="50"
              height="50"
              alt="InsertScout Logo"
              style={{ margin: "0 auto" }}
            />

            <Text
              style={{
                fontSize: "24px",
                fontWeight: "600",
                marginTop: "12px",
                marginBottom: "4px",
                color: "#111827",
              }}
            >
              InsertScout
            </Text>

            <Text
              style={{
                fontSize: "12px",
                color: "#6b7280",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              T-DNA Insertion Mapping Platform
            </Text>
          </Section>
          {/* Header */}
          <Heading style={heading}>Hi, {firstName}!</Heading>

          {/* Body */}
          <Section style={section}>
            <Text style={text}>{message}</Text>
          </Section>

          {/* CTA (optional but makes it feel real) */}
          <Section style={section}>
            <Button style={button} href="https://insertscoutat.tha.haus">
              Go to dashboard
            </Button>
          </Section>

          <Hr style={hr} />

          {/* Footer */}
          <Text style={footer}>
            If you didn’t expect this email, you can safely ignore it.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
