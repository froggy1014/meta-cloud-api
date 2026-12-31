# Next.js Page Router WhatsApp Cloud API Example

Complete Next.js Page Router WhatsApp bot example using the `meta-cloud-api` package with clean architecture and modular message handlers.

## Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure environment:**
   ```bash
   cp env.example .env.local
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
   - URL: `https://your-ngrok-url.ngrok.io/api/webhook`
   - Token: `your_verification_token`

## Features

- ✅ **Next.js Page Router** - Traditional API routes pattern
- ✅ **TypeScript** - Full type safety
- ✅ **Clean Architecture** - Simplified webhook setup with `export default toNodeHandler(Whatsapp.webhook)`
- ✅ **Modular Handlers** - Organized message handlers in `/lib/messageHandlers/`

## Implementation

### Webhook Handler (`/api/webhook.ts`)

Ultra-clean webhook setup using the new architecture:

```typescript
import { fetchWebhookHandler, toNodeHandler } from 'meta-cloud-api';

// The handler reads the raw body itself, for the signature check
export const config = { api: { bodyParser: false } };

const Whatsapp = fetchWebhookHandler(whatsappConfig);

// Register message handlers (all available but only interactive active by default)
// Whatsapp.processor.onText(handleTextMessage);
Whatsapp.processor.onText(handleInteractiveMessage);

// Clean export - handles GET verification and POST processing automatically
export default toNodeHandler(Whatsapp.webhook);
```

### Message Handlers (`/lib/messageHandlers/`)

Each message type has its own handler:

**Text Handler** - Echoes messages with typing indicator:
```typescript
await whatsapp.messages.text({ to: message.from, body: `Echo: ${message.text.body}`, previewUrl: true });
```

**Image Handler** - Responds with sample image:
```typescript
await whatsapp.messages.image({
    to: message.from,
    body: { link: 'https://example.com/image.jpg', caption: 'Sample Image! 📸' },
});
```

## Configuration

### Current Setup
- **Active:** Interactive handler responds to all text messages with menu
- **Available:** Text, image, document, contact, location, reaction, template handlers
- **Auto Features:** Read receipts, typing indicators, response delays

## Architecture Benefits

- **Simplified Setup**: Single webhook export handles both verification and processing
- **Type Safety**: Full TypeScript support throughout
- **Next.js Native**: Proper Next.js API route patterns
