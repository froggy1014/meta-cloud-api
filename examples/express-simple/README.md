# Express WhatsApp Cloud API Example

Complete Express.js WhatsApp bot example using the `meta-cloud-api` package with clean architecture pattern and comprehensive message handling.

## 🚀 Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure environment:**
   ```bash
   cp env.example .env
   ```
   
   Add your credentials:
   ```env
   CLOUD_API_ACCESS_TOKEN=your_access_token
   WA_PHONE_NUMBER_ID=your_phone_number_id
   WEBHOOK_VERIFICATION_TOKEN=your_verification_token
   ```

3. **Run development server:**
   ```bash
   pnpm run dev
   ```

4. **Expose with ngrok:**
   ```bash
   ngrok http 3000
   ```

5. **Configure webhook:**
   - URL: `https://your-ngrok-url.ngrok.io/webhook`
   - Token: `your_verification_token`

## 🏗️ The webhook route

```typescript
import { fetchWebhookHandler, toNodeHandler } from 'meta-cloud-api';

const Whatsapp = fetchWebhookHandler(config);

app.all('/webhook', toNodeHandler(Whatsapp.webhook));
```

It answers both GET (verification) and POST (events). Keep it before any `express.json()`: it reads the raw body itself, which the signature check needs.

## 📱 Message Handlers

The example includes comprehensive message handlers:

```typescript
// Register all message types
Whatsapp.processor.onText(handleTextMessage);
Whatsapp.processor.onImage(handleImageMessage);
Whatsapp.processor.onDocument(handleDocumentMessage);
Whatsapp.processor.onContacts(handleContactMessage);
Whatsapp.processor.onLocation(handleLocationMessage);
Whatsapp.processor.onInteractive(handleInteractiveMessage);
```

## ✨ Features

- 🔄 One route for verification and events
- 📝 Multiple message type handlers (text, image, document, contact, location, interactive)
- ✅ Read receipts and typing indicators
- 🚀 Simple Express webhook setup
- 🔧 Environment-based configuration
- 📊 Comprehensive logging
- 🔀 WhatsApp Flow support

## 🔧 Deployment

### Production Checklist

- [ ] Set up HTTPS (required by Meta)
- [ ] Configure environment variables
- [ ] Set up error monitoring (Sentry, etc.)
- [ ] Configure webhook URL in Meta Developer Console
- [ ] Test webhook verification
- [ ] Test message processing

### Platform Examples

**Render/Railway:**
```bash
# Environment variables
CLOUD_API_ACCESS_TOKEN=your_token
WA_PHONE_NUMBER_ID=your_id
WEBHOOK_VERIFICATION_TOKEN=your_verification_token
```

**Local Testing with ngrok:**
```bash
ngrok http 3000
# Use the HTTPS URL for webhook configuration
```