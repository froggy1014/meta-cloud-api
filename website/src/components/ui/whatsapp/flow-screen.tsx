"use client";

import * as React from "react";
import { Button } from "@base-ui/react/button";
import { cn } from "@/lib/utils";

// ─── Flow JSON ────────────────────────────────────────────────────────────────

export interface FlowOption {
  id: string;
  title: string;
  description?: string;
  metadata?: string;
  enabled?: boolean;
}

export interface FlowAction {
  name: "navigate" | "complete" | "data_exchange" | "open_url" | "update_data" | (string & {});
  next?: { type?: string; name: string };
  payload?: Record<string, unknown>;
  url?: string;
}

/** One entry of a layout's `children`, with the property names Meta uses. */
export interface FlowComponent {
  type: string;
  name?: string;
  label?: string;
  text?: string | string[];
  required?: boolean;
  visible?: boolean | string;
  "helper-text"?: string;
  "input-type"?: string;
  "data-source"?: FlowOption[] | string;
  "on-click-action"?: FlowAction;
  children?: FlowComponent[];
  [property: string]: unknown;
}

export interface FlowScreenDefinition {
  id: string;
  title?: string;
  terminal?: boolean;
  data?: Record<string, { __example__?: unknown; [key: string]: unknown }>;
  layout: { type: string; children: FlowComponent[] };
}

export interface FlowDefinition {
  version?: string;
  screens: FlowScreenDefinition[];
  [property: string]: unknown;
}

export interface FlowScreenProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onSubmit"> {
  /** A Flow JSON document, as published to Meta. */
  flow: FlowDefinition;
  /** Shown under the button: "Managed by …". */
  businessName: string;
  /** Id of the open screen. Leave it out to let the component move between screens itself. */
  screen?: string;
  onScreenChange?: (id: string) => void;
  /** Called with the resolved payload when the last screen's button is tapped. */
  onComplete?: (payload: Record<string, unknown>) => void;
  onClose?: () => void;
  /**
   * Plays the endpoint of the Flow: gets each `data_exchange` request and returns the screen to show, or
   * `SUCCESS` to finish. `data.error_message` is shown on the screen. Without it `data_exchange` does nothing.
   */
  onDataExchange?: (request: { screen: string; data: Record<string, unknown> }) => FlowExchange | Promise<FlowExchange>;
}

export interface FlowExchange {
  screen: string;
  data?: Record<string, unknown>;
}

type Value = string | string[] | boolean;
type Values = Record<string, Record<string, Value>>;

// ─── Expressions ──────────────────────────────────────────────────────────────

/** Fields of a screen, including the ones wrapped in a `Form`. */
function flatten(children: FlowComponent[] = []): FlowComponent[] {
  return children.flatMap((c) => (c.type === "Form" ? flatten(c.children) : [c]));
}

/** The answer to a field. One left by another field that had the same name before the Flow changed does not count. */
function answerTo(screen: FlowScreenDefinition | undefined, values: Values, name?: string): Value | undefined {
  const answers = screen && values[screen.id];
  if (!name || !answers || !Object.hasOwn(answers, name)) return undefined;
  const type = flatten(screen.layout.children).find((c) => c.name === name)?.type;
  const value = answers[name];
  if (type === "CheckboxGroup" || type === "ChipsSelector") return Array.isArray(value) ? value : undefined;
  return typeof value === (type === "OptIn" ? "boolean" : "string") ? value : undefined;
}

/** Resolves `${form.name}`, `${data.name}` and `${screen.ID.form.name}`. Other values pass through. */
function createResolver(flow: FlowDefinition, screen: FlowScreenDefinition, values: Values, data: Record<string, unknown>) {
  const lookup = (path: string): unknown => {
    const [scope, ...rest] = path.split(".");
    if (scope === "form") return answerTo(screen, values, rest[0]);
    if (scope === "data") return data[rest[0]] ?? screen.data?.[rest[0]]?.__example__;
    if (scope === "screen" && rest[1] === "form") return answerTo(flow.screens.find((s) => s.id === rest[0]), values, rest[2]);
    return undefined;
  };
  const resolve = (value: unknown): unknown => {
    if (typeof value === "string") {
      const whole = value.match(/^\$\{([^}]+)\}$/);
      if (whole) return lookup(whole[1]);
      return value.replace(/\$\{([^}]+)\}/g, (_, path: string) => String(lookup(path) ?? ""));
    }
    if (Array.isArray(value)) return value.map(resolve);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v)]));
    }
    return value;
  };
  return resolve;
}

const isEmpty = (value: Value | undefined) => value === undefined || value === "" || value === false || (Array.isArray(value) && value.length === 0);

// ─── Fields ───────────────────────────────────────────────────────────────────

const FIELD = "w-full rounded-lg border border-solid border-wa-icon-lighter bg-transparent px-3 text-[16px] text-wa-text-primary outline-none placeholder:text-wa-text-secondary focus:border-wa-emerald-600 focus:shadow-[inset_0_0_0_1px_var(--wa-emerald-600)]";

// Drawn here because native controls ignore the theme tokens.
const RADIO = "m-0 size-5 flex-none cursor-pointer appearance-none rounded-full border-2 border-solid border-wa-icon-default bg-transparent checked:border-[6px] checked:border-wa-emerald-600 disabled:opacity-40";

function Checkbox({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className={cn("relative grid size-5 flex-none", className)}>
      <input
        type="checkbox"
        className="peer m-0 size-5 cursor-pointer appearance-none rounded border-2 border-solid border-wa-icon-default bg-transparent checked:border-wa-emerald-600 checked:bg-wa-emerald-600 disabled:opacity-40"
        {...props}
      />
      <svg viewBox="0 0 20 20" className="pointer-events-none absolute inset-0 hidden text-wa-always-white peer-checked:block" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m5 10.5 3.5 3.5L15 7" />
      </svg>
    </span>
  );
}

const INPUT_TYPES: Record<string, string> = { number: "number", email: "email", password: "password", phone: "tel" };

function FieldLabel({ label, required, ...props }: { label?: string; required?: boolean } & React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className="text-[14px] font-medium text-wa-text-primary" {...props}>
      {label}
      {required === false && <span className="font-normal text-wa-text-secondary"> (optional)</span>}
    </label>
  );
}

interface FieldProps {
  field: FlowComponent;
  value: Value | undefined;
  onChange: (value: Value) => void;
  resolve: (value: unknown) => unknown;
  onAction: (action?: FlowAction) => void;
}

function Choices({ field, value, onChange, resolve }: FieldProps) {
  const id = React.useId();
  const options = (resolve(field["data-source"]) ?? []) as FlowOption[];
  const many = field.type !== "RadioButtonsGroup";
  const chosen = many ? ((value as string[]) ?? []) : [value as string];
  const max = Number(field["max-selected-items"] ?? Infinity);

  const toggle = (option: string) => {
    if (!many) return onChange(option);
    if (chosen.includes(option)) return onChange(chosen.filter((o) => o !== option));
    if (chosen.length < max) onChange([...chosen, option]);
  };

  const heading = (
    <legend className="mb-1 p-0 text-[15px] font-medium text-wa-text-primary">
      {String(resolve(field.label) ?? "")}
      {field.required === false && <span className="font-normal text-wa-text-secondary"> (optional)</span>}
    </legend>
  );
  const description = typeof field.description === "string" && (
    <p className="mb-1 text-[13px] leading-[18px] text-wa-text-secondary">{String(resolve(field.description))}</p>
  );

  if (field.type === "ChipsSelector") {
    return (
      <fieldset className="m-0 min-w-0 border-0 p-0">
        {heading}
        {description}
        <div className="mt-2 flex flex-wrap gap-2">
          {options.map((o) => (
            <label
              key={o.id}
              className={cn(
                "cursor-pointer rounded-full border border-solid border-wa-border px-3.5 py-1.5 text-[14px] text-wa-text-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-wa-emerald-600",
                chosen.includes(o.id) && "border-transparent bg-[var(--wa-filter-bg-active)] font-medium"
              )}
            >
              <input type="checkbox" className="sr-only" checked={chosen.includes(o.id)} onChange={() => toggle(o.id)} />
              {o.title}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <fieldset className="m-0 min-w-0 border-0 p-0">
      {heading}
      {description}
      {options.map((o) => (
        <label key={o.id} className="flex cursor-pointer items-center gap-4 border-0 border-b border-solid border-wa-border py-3 last:border-b-0">
          <span className="min-w-0 flex-1">
            <span className="block text-[16px] leading-[21px] text-wa-text-primary">{o.title}</span>
            {o.description && <span className="block text-[13px] leading-[18px] text-wa-text-secondary">{o.description}</span>}
          </span>
          {o.metadata && <span className="text-[13px] text-wa-text-secondary">{o.metadata}</span>}
          {many ? (
            <Checkbox disabled={o.enabled === false} checked={chosen.includes(o.id)} onChange={() => toggle(o.id)} />
          ) : (
            <input type="radio" name={id} disabled={o.enabled === false} checked={chosen.includes(o.id)} onChange={() => toggle(o.id)} className={RADIO} />
          )}
        </label>
      ))}
    </fieldset>
  );
}

function Field(props: FieldProps) {
  const { field, value, onChange, resolve, onAction } = props;
  const id = React.useId();
  const text = (v: unknown) => {
    const resolved = resolve(v);
    return Array.isArray(resolved) ? resolved.join("\n") : String(resolved ?? "");
  };
  const helper = field["helper-text"] && (
    <p id={`${id}-help`} className="mt-1 text-[13px] leading-[18px] text-wa-text-secondary">{text(field["helper-text"])}</p>
  );
  const input = {
    id,
    required: Boolean(field.required),
    value: (value as string) ?? "",
    "aria-describedby": helper ? `${id}-help` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => onChange(e.target.value),
  };
  const label = <FieldLabel htmlFor={id} label={text(field.label)} required={field.required ?? false} />;

  switch (field.type) {
    case "TextHeading":
      return <h3 className="m-0 text-[22px] font-semibold leading-[28px] text-wa-text-primary">{text(field.text)}</h3>;
    case "TextSubheading":
      return <h4 className="m-0 text-[17px] font-semibold leading-[23px] text-wa-text-primary">{text(field.text)}</h4>;
    case "TextBody":
      return <p className="whitespace-pre-line text-[15px] leading-[21px] text-wa-text-primary">{text(field.text)}</p>;
    case "TextCaption":
      return <p className="whitespace-pre-line text-[13px] leading-[18px] text-wa-text-secondary">{text(field.text)}</p>;
    case "Image": {
      const src = text(field.src);
      return src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src.startsWith("data:") || src.startsWith("http") || src.startsWith("/") ? src : `data:image/jpeg;base64,${src}`}
          alt={text(field["alt-text"])}
          className={cn("w-full rounded-lg", field["scale-type"] === "contain" ? "object-contain" : "object-cover")}
          style={{ height: Number(field.height) || undefined }}
        />
      ) : null;
    }
    case "TextInput":
      return (
        <div className="grid gap-1.5">
          {label}
          <input {...input} type={INPUT_TYPES[field["input-type"] ?? ""] ?? "text"} maxLength={Number(field["max-chars"]) || 80} className={cn(FIELD, "h-12")} />
          {helper}
        </div>
      );
    case "TextArea":
      return (
        <div className="grid gap-1.5">
          {label}
          <textarea {...input} rows={3} maxLength={Number(field["max-length"]) || 600} className={cn(FIELD, "resize-none py-2.5")} />
          {helper}
        </div>
      );
    case "DatePicker":
      return (
        <div className="grid gap-1.5">
          {label}
          <input {...input} type="date" min={text(field["min-date"]) || undefined} max={text(field["max-date"]) || undefined} className={cn(FIELD, "h-12")} />
          {helper}
        </div>
      );
    case "Dropdown":
      return (
        <div className="grid gap-1.5">
          {label}
          <span className="relative grid">
          <select {...input} className={cn(FIELD, "h-12 appearance-none bg-wa-panel-bg pr-10")}>
            <option value="" disabled>Select</option>
            {((resolve(field["data-source"]) ?? []) as FlowOption[]).map((o) => (
              <option key={o.id} value={o.id} disabled={o.enabled === false}>{o.title}</option>
            ))}
          </select>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-3 top-3 size-6 text-wa-icon-default" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m7 10 5 5 5-5" />
          </svg>
          </span>
          {helper}
        </div>
      );
    case "RadioButtonsGroup":
    case "CheckboxGroup":
    case "ChipsSelector":
      return <Choices {...props} />;
    case "OptIn":
      return (
        <div className="flex items-start gap-3">
          <Checkbox id={id} checked={value === true} onChange={(e) => onChange(e.target.checked)} />
          <span className="text-[14px] leading-[20px] text-wa-text-primary">
            <label htmlFor={id}>{text(field.label)}</label>
            {field["on-click-action"] && (
              <Button onClick={() => onAction(field["on-click-action"])} className="ml-1 text-wa-text-action">Read more</Button>
            )}
          </span>
        </div>
      );
    case "EmbeddedLink":
      return (
        <Button onClick={() => onAction(field["on-click-action"])} className="justify-self-start text-[15px] text-wa-text-action">
          {text(field.text)}
        </Button>
      );
    default:
      return (
        <p className="rounded-lg border border-dashed border-wa-border px-3 py-2 text-[13px] text-wa-text-secondary">
          {field.type} is not previewed here
        </p>
      );
  }
}

// ─── Main component ───────────────────────────────────────────────────────────

/**
 * A WhatsApp Flow, drawn from its Flow JSON: fields can be filled in, `navigate`
 * opens the next screen, and `complete` returns the payload your webhook would get.
 * `onDataExchange` stands in for the endpoint of Flows that need one.
 *
 * @example
 * <FlowScreen flow={flowJson} businessName="Vale Clinic" onComplete={(answers) => console.log(answers)} />
 */
const FlowScreen = React.forwardRef<HTMLDivElement, FlowScreenProps>(
  ({ className, flow, businessName, screen: screenId, onScreenChange, onComplete, onClose, onDataExchange, ...props }, ref) => {
    const [opened, setOpened] = React.useState<string>();
    const [values, setValues] = React.useState<Values>({});
    const [data, setData] = React.useState<Record<string, Record<string, unknown>>>({});

    const [waiting, setWaiting] = React.useState(false);
    const [error, setError] = React.useState("");

    const titleId = React.useId();
    const wanted = screenId ?? opened;
    /** The request being answered. Closing, changing the Flow or opening another screen drops it. */
    const pending = React.useRef<object>(null);
    // biome-ignore lint/correctness/useExhaustiveDependencies: these end a request, they are not read
    React.useEffect(
      () => () => {
        pending.current = null;
        setWaiting(false);
        setError("");
      },
      [flow, wanted]
    );
    const screen = flow.screens.find((s) => s.id === wanted) ?? flow.screens[0];
    if (!screen) return null;

    const resolve = createResolver(flow, screen, values, data[screen.id] ?? {});
    const fields = flatten(screen.layout.children).filter((f) => f.visible === undefined || resolve(f.visible) !== false);
    const body = fields.filter((f) => f.type !== "Footer");
    const footer = fields.find((f) => f.type === "Footer");
    const incomplete = body.some((f) => {
      if (!f.name) return false;
      const value = answerTo(screen, values, f.name);
      if (f.required && isEmpty(value)) return true;
      return Array.isArray(value) && value.length > 0 && value.length < Number(f["min-selected-items"] ?? 0);
    });
    const routes = flow.routing_model as Record<string, string[]> | undefined;
    const previous = flow.screens.find((s) =>
      routes?.[s.id]?.includes(screen.id) || flatten(s.layout.children).some((f) => f["on-click-action"]?.next?.name === screen.id && s.id !== screen.id)
    );

    const open = (id: string) => {
      setError("");
      setOpened(id);
      onScreenChange?.(id);
    };

    const exchange = async (data: Record<string, unknown>) => {
      if (!onDataExchange || waiting) return;
      const request = {};
      pending.current = request;
      setWaiting(true);
      setError("");
      try {
        const answer = await onDataExchange({ screen: screen.id, data });
        if (pending.current !== request) return;
        const { error_message: message, ...rest } = answer.data ?? {};
        if (answer.screen === "SUCCESS") {
          const response = rest.extension_message_response as { params?: Record<string, unknown> } | undefined;
          return onComplete?.(response?.params ?? {});
        }
        setData((d) => ({ ...d, [answer.screen]: rest }));
        if (answer.screen !== screen.id) open(answer.screen);
        if (message) setError(String(message));
      } catch {
        if (pending.current === request) setError("Something went wrong. Try again.");
      } finally {
        if (pending.current === request) setWaiting(false);
      }
    };

    const run = (action?: FlowAction) => {
      if (!action) return;
      const payload = (resolve(action.payload ?? {}) ?? {}) as Record<string, unknown>;
      if (action.name === "navigate" && action.next) {
        const next = action.next.name;
        setData((d) => ({ ...d, [next]: payload }));
        open(next);
      } else if (action.name === "complete") {
        onComplete?.(payload);
      } else if (action.name === "data_exchange") {
        void exchange(payload);
      } else if (action.name === "open_url" && action.url) {
        window.open(action.url, "_blank", "noopener,noreferrer");
      }
    };

    return (
      <section
        ref={ref}
        aria-labelledby={titleId}
        className={cn("font-wa flex h-full min-h-0 outline-none flex-col bg-wa-panel-bg text-wa-text-primary [:is(.dark,[data-theme=dark])_&]:[color-scheme:dark]", className)}
        {...props}
      >
        <header className="flex h-14 flex-none items-center gap-2 border-0 border-b border-solid border-wa-border px-2">
          <Button
            aria-label={previous ? "Back" : "Close"}
            onClick={() => (previous ? open(previous.id) : onClose?.())}
            className="grid size-10 flex-none place-items-center rounded-full text-wa-icon-default hover:bg-wa-hover"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={previous ? "M19 12H5m6-6-6 6 6 6" : "M6 6l12 12M18 6 6 18"} />
            </svg>
          </Button>
          <h2 id={titleId} className="m-0 min-w-0 flex-1 truncate text-[17px] font-medium leading-normal">
            {String(resolve(screen.title) ?? "")}
          </h2>
        </header>

        <div key={screen.id} inert={waiting} className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-4 py-4">
          {body.map((field, i) => (
            <Field
              key={field.name ?? `${field.type}-${i}`}
              field={field}
              value={answerTo(screen, values, field.name)}
              resolve={resolve}
              onAction={run}
              onChange={(value) =>
                field.name && setValues((all) => ({ ...all, [screen.id]: { ...all[screen.id], [field.name as string]: value } }))
              }
            />
          ))}
        </div>

        <footer className="flex-none border-0 border-t border-solid border-wa-border px-4 pb-3 pt-3 text-center">
          {error && (
            <p role="alert" className="mb-3 rounded-lg bg-wa-hover px-3 py-2 text-left text-[14px] leading-[20px] text-wa-text-primary">
              {error}
            </p>
          )}
          {footer && (
            <Button
              disabled={incomplete || waiting}
              aria-busy={waiting}
              onClick={() => run(footer["on-click-action"])}
              className="h-11 w-full rounded-full bg-wa-emerald-600 px-4 text-[15px] font-medium text-wa-always-white transition-colors data-[disabled]:cursor-not-allowed data-[disabled]:bg-wa-hover data-[disabled]:text-wa-text-secondary"
            >
              {waiting ? "Loading…" : String(resolve(footer.label) ?? "")}
            </Button>
          )}
          <p className="mt-2 text-[12px] leading-[16px] text-wa-text-secondary">Managed by {businessName}</p>
        </footer>
      </section>
    );
  }
);
FlowScreen.displayName = "FlowScreen";

export { FlowScreen };
