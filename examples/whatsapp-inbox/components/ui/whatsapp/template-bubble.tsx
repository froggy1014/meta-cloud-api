"use client";

import * as React from "react";
import { Button } from "@base-ui/react/button";
import { Drawer } from "@base-ui/react/drawer";
import { cn } from "@/lib/utils";
import "@/components/ui/whatsapp/styles/whatsapp.css";
import { type MessageStatus, MessageStatusIcon } from "./message-status";
import { formatWhatsAppText } from "./message-text";
import {
  DocumentPlaceholderIcon,
  ExternalLinkIcon,
  FlowIcon,
  ImagePlaceholderIcon,
  LocationPlaceholderIcon,
  PhoneIcon,
  ReplyIcon,
  VideoPlaceholderIcon,
} from "./template-icons";

// ─── Types ────────────────────────────────────────────────────────────────────

type HeaderType = "text" | "image" | "video" | "document" | "location";

interface LocationHeader {
  name: string;
  address: string;
  imageUrl?: string;
}

interface TemplateHeader {
  type: HeaderType;
  text?: string;
  imageUrl?: string;
  videoUrl?: string;
  documentName?: string;
  location?: LocationHeader;
}

export type TemplateButton =
  // CTA — opens URL in browser
  | { type: "url";          label: string; url?: string }
  // CTA — initiates phone call
  | { type: "phone_number"; label: string; phone_number?: string }
  // User reply with pre-set text
  | { type: "quick_reply";  label: string }
  // Copies a coupon/promo code to clipboard
  | { type: "copy_code";    label?: string; code?: string }
  // Opens a WhatsApp Flow
  | { type: "flow";         label: string }
  // Opens a WhatsApp Catalog
  | { type: "catalog";      label?: string }
  // One-tap autofill OTP (authentication templates)
  | { type: "otp";          label?: string }
  // Calling permission request (custom display type)
  | { type: "call_permission"; bizName: string };

export interface TemplateBubbleProps
  extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "incoming" | "outgoing";
  header?: TemplateHeader;
  body: string;
  footer?: string;
  buttons?: TemplateButton[];
  timestamp?: string;
  /** Delivery status ticks, shown for outgoing templates */
  status?: MessageStatus;
  /** Bubble tail on the last message of a group (templates without buttons) */
  showTail?: boolean;
  /** Called when a button is tapped, with the button as passed in. Links and copying still work. */
  onButtonClick?: (button: TemplateButton) => void;
  /** Override the default `<a>` element for URL/phone buttons (e.g. Next.js Link) */
  renderAction?: (props: { href: string; children: React.ReactNode; className: string; target?: string; rel?: string }) => React.ReactElement;
}

// ─── Variable highlighting ─────────────────────────────────────────────────

function highlightVariables(text: string, key = "v") {
  return text.split(/(\{\{[^}]+\}\}|\{[^}]+\})/g).map((part, i) =>
    /^\{/.test(part) ? (
      <span key={`${key}-${i}`} className="text-wa-emerald-600">
        {part}
      </span>
    ) : (
      <React.Fragment key={`${key}-${i}`}>{part}</React.Fragment>
    )
  );
}

// ─── Header variants ──────────────────────────────────────────────────────────

function ImageHeader({ imageUrl }: { imageUrl?: string }) {
  return (
    <div className="h-[180px] w-full overflow-hidden rounded-t-lg" style={{ backgroundColor: "var(--wa-placeholder-bg)" }}>
      {imageUrl ? (
        <img src={imageUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center">
          <ImagePlaceholderIcon width={60} height={60} style={{ filter: "var(--wa-placeholder-icon)" }} />
        </div>
      )}
    </div>
  );
}

function VideoHeader({ videoUrl }: { videoUrl?: string }) {
  return (
    <div className="h-[180px] w-full overflow-hidden rounded-t-lg" style={{ backgroundColor: "var(--wa-placeholder-bg)" }}>
      {videoUrl ? (
        <video src={videoUrl} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center">
          <VideoPlaceholderIcon width={60} height={60} className="text-white" />
        </div>
      )}
    </div>
  );
}

function DocumentHeader({ documentName }: { documentName?: string }) {
  return (
    <div className="flex h-[130px] w-full flex-col items-center justify-center gap-2 rounded-t-lg" style={{ backgroundColor: "var(--wa-placeholder-bg)" }}>
      <DocumentPlaceholderIcon width={52} height={52} style={{ filter: "var(--wa-placeholder-icon)" }} />
      {documentName && (
        <span className="text-[12px]" style={{ color: "var(--wa-icon-lighter)" }}>{documentName}</span>
      )}
    </div>
  );
}

function LocationHeader({ location }: { location?: LocationHeader }) {
  return (
    <div className="relative h-[160px] w-full overflow-hidden rounded-t-lg" style={{ backgroundColor: "var(--wa-placeholder-bg)" }}>
      {location?.imageUrl ? (
        <img src={location.imageUrl} alt="" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full items-center justify-center">
          <LocationPlaceholderIcon width={60} height={60} style={{ filter: "var(--wa-placeholder-icon)" }} />
        </div>
      )}
      {(location?.name || location?.address) && (
        <div className="absolute bottom-0 left-0 right-0 bg-black/30 px-3 py-2">
          {location.name && (
            <p className="text-[13px] font-medium text-white">{highlightVariables(location.name)}</p>
          )}
          {location.address && (
            <p className="text-[12px] text-white/80">{highlightVariables(location.address)}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────

const ICONS: Partial<Record<TemplateButton["type"], React.ReactNode>> = {
  url:          <ExternalLinkIcon width={16} height={16} style={{ filter: "var(--wa-btn-icon-filter)" }} />,
  phone_number: <PhoneIcon width={16} height={16} style={{ filter: "var(--wa-btn-icon-filter)" }} />,
  quick_reply:  <ReplyIcon width={16} height={16} style={{ filter: "var(--wa-btn-icon-filter)" }} />,
  flow:         <FlowIcon width={16} height={16} style={{ filter: "var(--wa-btn-icon-filter)" }} />,
  catalog:      <ExternalLinkIcon width={16} height={16} style={{ filter: "var(--wa-btn-icon-filter)" }} />,
  // copy_code / otp — inline SVG clipboard icon
  copy_code: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style={{ filter: "var(--wa-btn-icon-filter)" }}>
      <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
    </svg>
  ),
  otp: (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style={{ filter: "var(--wa-btn-icon-filter)" }}>
      <path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>
    </svg>
  ),
};

// ─── Buttons ──────────────────────────────────────────────────────────────────

function TemplateButtonRow({ button, renderAction, onButtonClick }: { button: TemplateButton } & Pick<TemplateBubbleProps, "renderAction" | "onButtonClick">) {
  const [copied, setCopied] = React.useState(false);
  const base = "flex w-full items-center justify-center gap-1.5 py-[10px] text-[14px] font-medium text-wa-emerald-500";

  if (button.type === "call_permission") {
    return (
      <Button onClick={() => onButtonClick?.(button)} className={cn(base, "flex-col gap-0.5 py-3 text-wa-text-primary")}>
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-wa-emerald-500 text-white">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
            </svg>
          </div>
          <span className="text-[14px] font-medium">
            Can <span className="font-semibold">{button.bizName}</span> call you?
          </span>
        </div>
      </Button>
    );
  }

  const label =
    button.type === "copy_code" ? (button.label ?? "Copy offer code") :
    button.type === "otp"       ? (button.label ?? "Copy code") :
    button.type === "catalog"   ? (button.label ?? "View catalog") :
    "label" in button           ? button.label : "";

  const isCopyType = button.type === "copy_code" || button.type === "otp";
  const copyCode = isCopyType && "code" in button ? button.code : undefined;

  const handleClick = () => {
    if (copyCode) {
      navigator.clipboard.writeText(copyCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
    onButtonClick?.(button);
  };

  const buttonContent = (
    <>
      {copied ? (
        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" style={{ filter: "var(--wa-btn-icon-filter)" }}>
          <path d="M9 16.2l-3.5-3.5-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z"/>
        </svg>
      ) : (
        ICONS[button.type] ?? null
      )}
      {copied ? "Copied!" : label}
    </>
  );

  // Use renderAction if provided for link-type buttons
  const href = button.type === "url" && button.url ? button.url
    : button.type === "phone_number" && button.phone_number ? `tel:${button.phone_number}`
    : undefined;

  if (renderAction && href) {
    return renderAction({
      href,
      children: buttonContent,
      className: base,
      ...(button.type === "url" ? { target: "_blank", rel: "noopener noreferrer" } : {}),
    });
  }

  const renderEl = (() => {
    if (button.type === "url" && button.url)
      return <a href={button.url} target="_blank" rel="noopener noreferrer" />;
    if (button.type === "phone_number" && button.phone_number)
      return <a href={`tel:${button.phone_number}`} />;
    return undefined;
  })();

  return (
    <Button
      render={renderEl}
      nativeButton={renderEl == null}
      className={base}
      onClick={handleClick}
    >
      {buttonContent}
    </Button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

const TemplateBubble = React.forwardRef<HTMLDivElement, TemplateBubbleProps>(
  ({ className, variant = "incoming", header, body, footer, buttons = [], timestamp, status, showTail = false, renderAction, onButtonClick, ...props }, ref) => {
    const hasButtons = buttons.length > 0;
    const isOutgoing = variant === "outgoing";
    // Buttons hang below the body, so a tail would point at nothing there.
    const tail = showTail && !hasButtons;
    const [open, setOpen] = React.useState(false);
    // With 4 or more buttons, WhatsApp shows two and moves the whole set into a sheet.
    const collapsed = buttons.length > 3;

    return (
      <div
        ref={ref}
        className={cn("font-wa w-full min-w-[200px] max-w-[320px]", className)}
        {...props}
      >
        {/* Bubble */}
        <div className="relative">
        {tail && (
          <svg viewBox="0 0 8 13" width="8" height="13" className={cn("absolute bottom-0", isOutgoing ? "-right-[8px]" : "-left-[8px]")}>
            {isOutgoing
              ? <path d="M5.188 13H0V1.807l6.467 8.625C7.526 11.844 6.958 13 5.188 13z" className="fill-wa-bubble-outgoing" />
              : <path d="M1.533 10.432L8 1.807V13H2.812C1.042 13 .474 11.844 1.533 10.432z" className="fill-wa-bubble-incoming" />}
          </svg>
        )}
        <div className={cn("overflow-hidden rounded-lg shadow-sm", isOutgoing ? "bg-wa-bubble-outgoing" : "bg-wa-bubble-incoming", tail && (isOutgoing ? "rounded-br-[3px]" : "rounded-bl-[3px]"))}>
          {/* Header */}
          {header?.type === "image" && <ImageHeader imageUrl={header.imageUrl} />}
          {header?.type === "video" && <VideoHeader videoUrl={header.videoUrl} />}
          {header?.type === "document" && <DocumentHeader documentName={header.documentName} />}
          {header?.type === "location" && <LocationHeader location={header.location} />}

          {/* Body */}
          <div className="px-[9px] pb-[7px] pt-[6px]">
            {header?.type === "text" && header.text && (
              <p className="mb-1 text-[14.2px] font-bold leading-[19px] text-wa-text-primary">
                {highlightVariables(header.text)}
              </p>
            )}
            <p className="whitespace-pre-wrap break-words text-[14.2px] leading-[19px] text-wa-text-primary">
              {formatWhatsAppText(body, highlightVariables)}
            </p>
            {footer && (
              <p className="mt-1 text-[12px] leading-[16px] text-wa-text-secondary">
                {footer}
              </p>
            )}
            {timestamp && (
              <div className="mt-[2px] flex items-center justify-end gap-[3px]">
                <span className="text-[11px] leading-[15px] text-wa-bubble-meta">{timestamp}</span>
                {variant === "outgoing" && status && <MessageStatusIcon status={status} />}
              </div>
            )}
          </div>

          {/* Buttons */}
          {hasButtons && (
            <div className="border-t border-wa-border">
              {(collapsed ? buttons.slice(0, 2) : buttons).map((btn, i) => (
                <div key={i} className={cn(i > 0 && "border-t border-wa-border")}>
                  <TemplateButtonRow button={btn} renderAction={renderAction} onButtonClick={onButtonClick} />
                </div>
              ))}
              {collapsed && (
                <Button
                  onClick={() => setOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 border-t border-wa-border py-[10px] text-[14px] font-medium text-wa-emerald-500"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                    <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
                  </svg>
                  See all options
                </Button>
              )}
            </div>
          )}
        </div>
        </div>
        {collapsed && (
          <Drawer.Root open={open} onOpenChange={setOpen}>
            <Drawer.Portal>
              <Drawer.Backdrop className="fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
              <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
                <Drawer.Popup className="font-wa w-full max-h-[75vh] max-w-[480px] overflow-y-auto rounded-t-2xl bg-wa-panel-bg pb-6 outline-none transition-transform duration-300 ease-out data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full">
                  <Drawer.Title className="px-4 py-4 text-center text-[16px] font-semibold text-wa-text-primary">All options</Drawer.Title>
                  {buttons.map((btn, i) => (
                    <div key={i} className="border-t border-wa-border">
                      <TemplateButtonRow
                        button={btn}
                        renderAction={renderAction}
                        onButtonClick={(button) => {
                          setOpen(false);
                          onButtonClick?.(button);
                        }}
                      />
                    </div>
                  ))}
                </Drawer.Popup>
              </Drawer.Viewport>
            </Drawer.Portal>
          </Drawer.Root>
        )}
      </div>
    );
  }
);
TemplateBubble.displayName = "TemplateBubble";

export { TemplateBubble };
