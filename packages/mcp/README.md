# meta-cloud-api-mcp

Tell your AI agent what you want to send on WhatsApp. It writes the template or Flow, checks it against Meta's rules, shows you a preview, submits it to your own account when you say so, and adds the TypeScript to your project.

> **You:** Make a booking form for my salon, and a reminder for the day before.
>
> **Agent:** Both drafts pass. Try them here: http://localhost:52114/flow/Book%20a%20visit
>
> **You:** Good. Submit them.

It is an [MCP](https://modelcontextprotocol.io) server for the official WhatsApp Cloud API, built on [meta-cloud-api](https://github.com/froggy1014/meta-cloud-api). It runs on your computer, and your access token goes only to Meta.

## Connect by address

Claude, ChatGPT and other chats can use `https://meta-cloud-api.site/mcp` as a custom connector without authentication. It designs, checks, previews and writes the code. It takes no credentials and does not save drafts; the preview link holds the draft itself, and opening it sends that link to the site.

To submit templates from there, also connect [Meta's own WhatsApp server](https://developers.facebook.com/documentation/mcp/whatsapp-business-tools-mcp), `https://mcp.facebook.com/whatsapp_business_tools`, and sign in with Meta. `get_code` with `all: true` writes `create_template.json`, the input for its `whatsapp_biz_create_template`; add the `waba_id` of your account. It is a beta and has no tools for Flows.

Everything below is about this package, which runs on your computer and can also submit and send.

## Install

**Claude Code**, with a skill that knows what Meta approves:

```bash
claude plugin marketplace add froggy1014/meta-cloud-api
claude plugin install whatsapp@meta-cloud-api
```

Or only the server:

```bash
claude mcp add whatsapp -- npx -y meta-cloud-api-mcp@2
```

**Cursor, Claude Desktop, VS Code and others**: add it to the client's MCP settings. VS Code calls the outer key `servers`.

```json
{
    "mcpServers": {
        "whatsapp": {
            "command": "npx",
            "args": ["-y", "meta-cloud-api-mcp@2"]
        }
    }
}
```

Needs Node.js 20.12 or later.

## Connect your account

Drafts, previews and code need no account. To submit and send, put these in the project's `.env.local` or `.env`, or in the server's environment:

| Variable | From App Dashboard > WhatsApp > API Setup | Needed to |
|---|---|---|
| `CLOUD_API_ACCESS_TOKEN` | Access token | Submit and send |
| `WA_BUSINESS_ACCOUNT_ID` | WhatsApp Business Account ID | Submit and list |
| `WA_PHONE_NUMBER_ID` | Phone number ID | Send |

Do not paste the token into the chat. Clients that start the server outside your project, such as Claude Desktop, need the values in the server's `env`.

## Tools

| Tool | What it does | Asks you first |
|---|---|---|
| `design_template`, `design_flow` | Check a draft and give a preview link | |
| `open_draft` | Read back a link you edited in the [builder](https://meta-cloud-api.site/builder/) | |
| `get_code` | TypeScript that sends the draft and handles the answers, and the endpoint of a Flow with live choices | |
| `check_setup` | Which credentials are set, and your phone numbers | |
| `list_templates`, `list_flows` | Review status and reasons for rejection | |
| `submit_template` | Send a template to Meta for review, or replace one | Yes |
| `submit_flow` | Create or update an unpublished Flow | Yes |
| `publish_flow` | Publish a Flow | Yes |
| `send_message` | Send one message to one number | Yes |

Clients that support MCP elicitation show you the question themselves. In the others, or if you close the question without answering, the call stops and the agent has to ask you; what it asks and what it sends cannot differ, but nothing proves that it asked, so keep your client's own approval on for these four tools.

## Coming from 1.x

2.0 is a rewrite around designing instead of one tool per endpoint. These are gone: deleting and deregistering, media, business profile, phone number and webhook subscription tools. Use the [SDK](https://meta-cloud-api.site) for them, or stay on `meta-cloud-api-mcp@1`.

## License

MIT
