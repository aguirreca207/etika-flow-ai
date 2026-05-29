type WhatsAppMessage = {
  to: string;
  template: string;
  variables: Record<string, string>;
};

export function getWhatsAppProviderStatus() {
  const configured = Boolean(
    process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_WHATSAPP_FROM,
  );

  return {
    provider: "twilio",
    configured,
    status: configured ? "provider-ready" : "local-queue",
    from: configured ? process.env.TWILIO_WHATSAPP_FROM : "not-configured",
  };
}

export async function queueWhatsAppMessage(message: WhatsAppMessage) {
  const provider = getWhatsAppProviderStatus();

  return {
    provider: provider.provider,
    status: provider.configured ? "queued-provider-ready" : "queued-locally-provider-not-configured",
    providerConfigured: provider.configured,
    message,
    audit: {
      action: "whatsapp.queued",
      at: new Date().toISOString(),
    },
  };
}
