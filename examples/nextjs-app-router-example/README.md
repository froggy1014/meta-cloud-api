# Next.js 15 App Router WhatsApp Cloud API Example

This example demonstrates how to use the `meta-cloud-api` package with Next.js 15's App Router to handle WhatsApp Cloud API webhooks and flows. All logic from the Page Router example has been migrated to showcase the full functionality.

## Features

- ✅ **Next.js 15 App Router** - Using the latest Next.js features with native Web APIs
- ✅ **TypeScript** - Full type safety throughout
- ✅ **Complete Message Handlers** - All message types supported
- ✅ **Flow Handler** - Manages WhatsApp Flow interactions with dedicated route
- ✅ **Clean Architecture** - Organized message handlers with path aliases
- ✅ **Event Logging** - Comprehensive logging for debugging
- ✅ **Web Standard APIs** - Uses native `Request` and `Response` objects
- ✅ **Performance Optimized** - Leverages Next.js 15 runtime optimizations

## Message Handlers

The example includes comprehensive message handlers for all WhatsApp message types:

### 📨 Text Messages (`src/lib/messageHandlers/text.ts`)
- Echoes back received text messages
- Uses `whatsapp.messages.text()` with URL preview support
- Includes typing indicators and read receipts

### 📷 Image Messages (`src/lib/messageHandlers/image.ts`)
- Responds with sample images using `whatsapp.messages.image()`
- Supports captions and external image URLs

### 📄 Document Messages (`src/lib/messageHandlers/document.ts`)
- Sends PDF documents using `whatsapp.messages.document()`
- Includes filename and caption support

### 👤 Contact Messages (`src/lib/messageHandlers/contact.ts`)
- Responds with contact cards using `whatsapp.messages.contacts()`
- Includes phone, email, organization, and URL details

### 📍 Location Messages (`src/lib/messageHandlers/location.ts`)
- Sends location data using `whatsapp.messages.location()`
- Supports coordinates, names, and addresses

### 🔘 Interactive Messages (`src/lib/messageHandlers/interactive.ts`)
- Creates list and button menus using `whatsapp.messages.interactive()`
- Handles user interactions and selections

### 👍 Reactions (`src/lib/messageHandlers/reaction.ts`)
- Utility to send emoji reactions to messages
- Supports any emoji reaction

### 📋 Templates (`src/lib/messageHandlers/template.ts`)
- Sends approved template messages using `whatsapp.messages.template()`
- Supports parameterized templates

## API Routes Structure

### Webhook Route (`app/api/webhook/route.ts`)

Complete webhook handler with all message types registered:

```typescript
import { fetchWebhookHandler } from 'meta-cloud-api';
import {
    handleTextMessage,
    handleImageMessage,
    handleDocumentMessage,
    // ... other handlers
} from '@/lib/messageHandlers';

const Whatsapp = fetchWebhookHandler(config);

// Register all message handlers
Whatsapp.processor.onText(handleTextMessage);
Whatsapp.processor.onImage(handleImageMessage);
// ... register other handlers

// Clean export pattern
export const { GET, POST } = Whatsapp;
```

## Project Structure

```
src/
├── lib/
│   └── messageHandlers/
│       ├── index.ts          # Barrel exports
│       ├── text.ts           # Text message handler
│       ├── image.ts          # Image message handler
│       ├── document.ts       # Document message handler
│       ├── contact.ts        # Contact message handler
│       ├── location.ts       # Location message handler
│       ├── interactive.ts    # Interactive message handler
│       ├── reaction.ts       # Reaction utilities
│       └── template.ts       # Template message utilities
app/
├── api/
│   └── webhook/
│       └── route.ts          # Main webhook handler
```

## Key Differences from Page Router

1. **Native Web APIs**: Uses standard `Request` and `Response` objects
2. **Cleaner Exports**: Direct export of HTTP method handlers
3. **Better Performance**: Leverages Next.js 15 optimizations
4. **Path Aliases**: Uses `@/*` for clean imports
5. **Modular Architecture**: Organized handlers in separate files

## Environment Variables

```env
WHATSAPP_ACCESS_TOKEN=your_access_token_here
WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id_here
WHATSAPP_BUSINESS_ACCOUNT_ID=your_business_account_id_here
WHATSAPP_WEBHOOK_VERIFICATION_TOKEN=your_webhook_verification_token_here
```

## Getting Started

1. **Install dependencies**: `pnpm install`
2. **Set up environment**: Copy `.env.example` to `.env.local`
3. **Fill in WhatsApp credentials** in `.env.local`
4. **Start development**: `pnpm dev`

Your webhook will be available at `http://localhost:3000/api/webhook`

## Customization

### Enable/Disable Handlers

Comment out handlers you don't need in `app/api/webhook/route.ts`:

```typescript
// Text message handler (enabled by default)
Whatsapp.processor.onText(handleTextMessage);

// Image message handler - uncomment to enable
// Whatsapp.processor.onImage(handleImageMessage);
```

### Modify Message Responses

Each handler in `src/lib/messageHandlers/` can be customized:

```typescript
// Customize text responses in text.ts
await whatsapp.messages.text({
    to: message.from,
    body: `Custom response: ${message.text.body}`,
    previewUrl: true,
});
```

## Deployment

### Vercel (Recommended for Next.js)

1. **Connect your repository** to Vercel
2. **Add environment variables** in your Vercel dashboard:
   ```
   WHATSAPP_ACCESS_TOKEN=your_access_token
   WHATSAPP_PHONE_NUMBER_ID=your_phone_number_id  
   WHATSAPP_WEBHOOK_VERIFICATION_TOKEN=your_verification_token
   ```
3. **Deploy** and use your Vercel domain for webhook configuration

### Other Platforms

**Netlify:**
- Configure environment variables in site settings
- Deploy using Git integration

**Railway/Render:**
- Set environment variables in dashboard
- Configure HTTPS domain for webhook

### Local Development

```bash
# Start development server
pnpm dev

# Expose locally with ngrok
ngrok http 3000

# Use the HTTPS ngrok URL for Meta webhook configuration
```

## Architecture Advantages

### vs Page Router
- **Web Standards**: Native `Request`/`Response` objects
- **Better Performance**: Optimized runtime with App Router
- **Cleaner Code**: No custom req/res interfaces needed
- **Future-proof**: Built on web standards

### vs Express
- **Zero Config**: No server setup required
- **Serverless Ready**: Works with any serverless platform
- **Next.js Integration**: Seamless integration with Next.js features
- **TypeScript**: Built-in TypeScript support

## Troubleshooting

### Common Issues

1. **Webhook verification failing**
   - Ensure environment variables are set in `.env.local`
   - Check that your webhook URL uses HTTPS
   - Verify the verification token matches Meta app settings

2. **Messages not processing**
   - Check browser network tab for POST request errors
   - Verify all required environment variables are set
   - Check console logs for handler errors

3. **Build errors**
   - Ensure all dependencies are installed: `pnpm install`
   - Check that TypeScript types are correct
   - Verify import paths are correct with path aliases