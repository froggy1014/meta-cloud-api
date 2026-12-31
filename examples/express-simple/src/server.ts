import 'dotenv/config';
import express from 'express';
import { fetchWebhookHandler, toNodeHandler } from 'meta-cloud-api';
import { handleContactMessage } from './contact.ts';
import { handleDocumentMessage } from './document.ts';
import { handleImageMessage } from './image.ts';
import { handleInteractiveMessage } from './interactive.ts';
import { handleLocationMessage } from './location.ts';
// Import message handlers
import { handleTextMessage } from './text.ts';
import { handleAccountUpdateWebhook } from './webhookFieldHandlers/accountUpdate.ts';
// Import webhook field handlers
import { handleFlowsWebhook } from './webhookFieldHandlers/flows.ts';
import { handleHistoryWebhook } from './webhookFieldHandlers/history.ts';

const app = express();

// 🔧 Configuration from environment variables
const whatsappConfig = {
    accessToken: process.env.CLOUD_API_ACCESS_TOKEN!,
    phoneNumberId: parseInt(process.env.WA_PHONE_NUMBER_ID!, 10),
    businessAcctId: process.env.WA_BUSINESS_ACCOUNT_ID,
    webhookVerificationToken: process.env.WEBHOOK_VERIFICATION_TOKEN!,
};

// 🤖 Create WhatsApp Bot with new clean architecture
const Whatsapp = fetchWebhookHandler(whatsappConfig);

// ===================================
// 🎯 REGISTER MESSAGE HANDLERS
// ===================================
// Using type-safe specialized handlers (recommended)

// Text message handler
Whatsapp.processor.onText(handleTextMessage);

// Image message handler
Whatsapp.processor.onImage(handleImageMessage);

// Document message handler
Whatsapp.processor.onDocument(handleDocumentMessage);

// Contact message handler
Whatsapp.processor.onContacts(handleContactMessage);

// Location message handler
Whatsapp.processor.onLocation(handleLocationMessage);

// Interactive message handler (for button/list/flow responses)
Whatsapp.processor.onInteractive(handleInteractiveMessage);

// ===================================
// 🎯 REGISTER WEBHOOK FIELD HANDLERS
// ===================================
// These handlers process webhook fields other than 'messages'
// @see https://developers.facebook.com/docs/graph-api/webhooks/reference/whatsapp-business-account

// Flows webhook handler
Whatsapp.processor.onFlows(handleFlowsWebhook);

// Account update webhook handler
Whatsapp.processor.onAccountUpdate(handleAccountUpdateWebhook);

// History sync webhook handler
Whatsapp.processor.onHistory(handleHistoryWebhook);

// ===================================
// 🌐 EXPRESS ROUTES
// ===================================

// Answers GET (verification) and POST (events). It reads the raw body itself,
// so keep it before any express.json().
app.all('/webhook', toNodeHandler(Whatsapp.webhook));

// Health check endpoint
app.get('/', (_req, res) => res.send('WhatsApp Bot is running! 🚀'));

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Server started on http://localhost:${PORT}`);
    console.log('📱 Send a message to see the interactive features!');
    console.log('🔗 Webhook endpoint: http://localhost:' + PORT + '/webhook');
});
