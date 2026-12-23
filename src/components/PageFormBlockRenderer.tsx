import { useEffect, useRef, useState } from "react";
import RichText from "@/components/RichText";
import { countryOptions } from "@/lib/countries";
import type { PageFormBlock, PageRichText } from "@/lib/pages";
import type { Form } from "@/lib/payload-types";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

type FormField = NonNullable<Form["fields"]>[number];
type FieldValues = Record<string, string | number | boolean>;
type TurnstileOptions = {
  sitekey: string;
  language?: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};
type TurnstileApi = {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const stateOptions = [
  ["Alabama", "AL"],
  ["Alaska", "AK"],
  ["Arizona", "AZ"],
  ["Arkansas", "AR"],
  ["California", "CA"],
  ["Colorado", "CO"],
  ["Connecticut", "CT"],
  ["Delaware", "DE"],
  ["Florida", "FL"],
  ["Georgia", "GA"],
  ["Hawaii", "HI"],
  ["Idaho", "ID"],
  ["Illinois", "IL"],
  ["Indiana", "IN"],
  ["Iowa", "IA"],
  ["Kansas", "KS"],
  ["Kentucky", "KY"],
  ["Louisiana", "LA"],
  ["Maine", "ME"],
  ["Maryland", "MD"],
  ["Massachusetts", "MA"],
  ["Michigan", "MI"],
  ["Minnesota", "MN"],
  ["Mississippi", "MS"],
  ["Missouri", "MO"],
  ["Montana", "MT"],
  ["Nebraska", "NE"],
  ["Nevada", "NV"],
  ["New Hampshire", "NH"],
  ["New Jersey", "NJ"],
  ["New Mexico", "NM"],
  ["New York", "NY"],
  ["North Carolina", "NC"],
  ["North Dakota", "ND"],
  ["Ohio", "OH"],
  ["Oklahoma", "OK"],
  ["Oregon", "OR"],
  ["Pennsylvania", "PA"],
  ["Rhode Island", "RI"],
  ["South Carolina", "SC"],
  ["South Dakota", "SD"],
  ["Tennessee", "TN"],
  ["Texas", "TX"],
  ["Utah", "UT"],
  ["Vermont", "VT"],
  ["Virginia", "VA"],
  ["Washington", "WA"],
  ["West Virginia", "WV"],
  ["Wisconsin", "WI"],
  ["Wyoming", "WY"],
].map(([label, value]) => ({ label, value }));

function getInitialValues(fields: Form["fields"]): FieldValues {
  const values: FieldValues = {};
  for (const field of fields ?? []) {
    if (!("name" in field)) {
      continue;
    }
    if (field.blockType === "checkbox") {
      values[field.name] = Boolean(field.defaultValue);
    } else if ("defaultValue" in field && field.defaultValue != null) {
      values[field.name] = field.defaultValue;
    } else {
      values[field.name] = "";
    }
  }
  return values;
}

function hasRichTextContent(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }
  if (
    "text" in value &&
    typeof value.text === "string" &&
    value.text.trim().length > 0
  ) {
    return true;
  }
  return Object.values(value).some(hasRichTextContent);
}

function getChoiceOptions(field: FormField) {
  if (field.blockType === "select") {
    return field.options ?? [];
  }
  if (field.blockType === "country") {
    return countryOptions;
  }
  if (field.blockType === "state") {
    return stateOptions;
  }
  return null;
}

function isEmpty(value: string | number | boolean | undefined) {
  return value === undefined || value === "" || value === false;
}

function validateFields(fields: Form["fields"], values: FieldValues) {
  const errors: Record<string, string> = {};
  for (const field of fields ?? []) {
    if (!("name" in field)) {
      continue;
    }
    const value = values[field.name];
    if (field.required && isEmpty(value)) {
      errors[field.name] = "This field is required.";
      continue;
    }
    if (isEmpty(value)) {
      continue;
    }

    if (field.blockType === "email") {
      if (
        !/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(String(value))
      ) {
        errors[field.name] = "Enter a valid email address.";
      }
    } else if (field.blockType === "number") {
      if (!/^[0-9]+$/.test(String(value))) {
        errors[field.name] = "Enter a number.";
      }
    }

    if ("validation" in field && field.validation?.regex) {
      const flags = field.validation.flags?.global ? "g" : "";
      const regex = new RegExp(
        field.validation.regex,
        flags + (field.validation.flags?.ignoreCase ? "i" : ""),
      );
      if (!regex.test(String(value))) {
        errors[field.name] =
          field.validation.errorMessage || "Enter a valid value.";
      }
    }

    const choices = getChoiceOptions(field);
    if (choices && !choices.some((choice) => choice.value === String(value))) {
      errors[field.name] = "Choose a valid option.";
    }
  }
  return errors;
}

function getDefaultErrorMessage(payload: unknown) {
  if (!payload || typeof payload !== "object" || !("errors" in payload)) {
    return "Form submission failed. Please try again.";
  }
  const errors = payload.errors;
  if (!Array.isArray(errors)) {
    return "Form submission failed. Please try again.";
  }
  const firstError = errors[0];
  if (
    firstError &&
    typeof firstError === "object" &&
    "message" in firstError &&
    typeof firstError.message === "string"
  ) {
    return firstError.message;
  }
  return "Form submission failed. Please try again.";
}

function getServerFieldErrors(payload: unknown, names: string[]) {
  if (!payload || typeof payload !== "object" || !("errors" in payload)) {
    return {};
  }
  const errors = payload.errors;
  if (!Array.isArray(errors)) {
    return {};
  }
  const fieldErrors: Record<string, string> = {};
  for (const error of errors) {
    if (
      !error ||
      typeof error !== "object" ||
      !("name" in error) ||
      error.name !== "ValidationError" ||
      !("data" in error) ||
      !error.data ||
      typeof error.data !== "object" ||
      !("errors" in error.data) ||
      !Array.isArray(error.data.errors)
    ) {
      continue;
    }
    for (const validationError of error.data.errors) {
      if (
        !validationError ||
        typeof validationError !== "object" ||
        !("path" in validationError) ||
        typeof validationError.path !== "string" ||
        !("message" in validationError) ||
        typeof validationError.message !== "string"
      ) {
        continue;
      }
      const fieldIndex = Number.parseInt(
        validationError.path.split(".")[1] ?? "",
        10,
      );
      const fieldName = names[fieldIndex];
      if (fieldName) {
        fieldErrors[fieldName] = validationError.message;
      }
    }
  }
  return fieldErrors;
}

function FieldControl({
  field,
  id,
  value,
  error,
  onChange,
}: {
  field: FormField;
  id: string;
  value: string | number | boolean | undefined;
  error?: string;
  onChange: (value: string | number | boolean) => void;
}) {
  if (field.blockType === "message") {
    return field.message ? (
      <div className="w-full">
        <RichText data={field.message as PageRichText} enableGutter={false} />
      </div>
    ) : null;
  }

  const fieldId = id;
  const errorId = `${id}-error`;
  const label = field.label || field.name;
  const requiredMark = field.required ? (
    <span aria-hidden="true"> *</span>
  ) : null;
  const controlClassName = cn(
    "w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
    "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
    error && "border-destructive",
  );
  const helperText = "helperText" in field ? field.helperText : null;
  const choices = getChoiceOptions(field);
  const selectPlaceholder =
    "placeholder" in field && field.placeholder ? field.placeholder : "";

  return (
    <div className="w-full">
      {field.blockType === "checkbox" ? (
        <div className="flex items-center gap-2">
          <input
            id={fieldId}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => onChange(event.currentTarget.checked)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className="size-4 rounded border-input accent-primary"
          />
          <label htmlFor={fieldId} className="text-sm font-medium">
            {label}
            {requiredMark}
          </label>
        </div>
      ) : (
        <>
          <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium">
            {label}
            {requiredMark}
          </label>
          {field.blockType === "textarea" ? (
            <textarea
              id={fieldId}
              name={field.name}
              placeholder={field.placeholder || undefined}
              value={String(value ?? "")}
              required={Boolean(field.required)}
              onChange={(event) => onChange(event.currentTarget.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              className={cn(controlClassName, "min-h-28 resize-y")}
            />
          ) : choices ? (
            <select
              id={fieldId}
              name={field.name}
              value={String(value ?? "")}
              required={Boolean(field.required)}
              onChange={(event) => onChange(event.currentTarget.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              className={controlClassName}
            >
              <option value="">{selectPlaceholder}</option>
              {choices.map((choice) => (
                <option key={choice.value} value={choice.value}>
                  {choice.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={fieldId}
              name={field.name}
              type={
                field.blockType === "date"
                  ? "date"
                  : field.blockType === "datetime"
                    ? "datetime-local"
                    : field.blockType
              }
              placeholder={field.placeholder || undefined}
              value={String(value ?? "")}
              required={Boolean(field.required)}
              min={
                field.blockType === "date"
                  ? field.minDate?.slice(0, 10) || undefined
                  : field.blockType === "datetime"
                    ? field.minTime?.slice(0, 16) || undefined
                    : undefined
              }
              max={
                field.blockType === "date"
                  ? field.maxDate?.slice(0, 10) || undefined
                  : field.blockType === "datetime"
                    ? field.maxTime?.slice(0, 16) || undefined
                    : undefined
              }
              onChange={(event) => onChange(event.currentTarget.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? errorId : undefined}
              className={controlClassName}
            />
          )}
        </>
      )}
      {helperText ? (
        <RichText
          data={helperText as PageRichText}
          enableGutter={false}
          className="mt-1 text-sm text-muted-foreground"
        />
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export type PageFormBlockRendererProps = Omit<PageFormBlock, "form"> & {
  form: Form;
  /** Cloudflare Turnstile site key. Pass only when site verification is enabled. */
  turnstileSiteKey?: string;
  /** Locale forwarded to Turnstile widget so UI matches page locale. */
  locale?: string;
  /** Override browser navigation for a successful confirmation redirect. */
  onRedirect?: (url: string) => void;
};

export default function PageFormBlockRenderer({
  form,
  layout = "centered",
  enableIntro,
  introContent,
  turnstileSiteKey,
  locale,
  onRedirect,
}: PageFormBlockRendererProps) {
  const [values, setValues] = useState<FieldValues>(() =>
    getInitialValues(form.fields),
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [rootError, setRootError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const turnstileContainer = useRef<HTMLDivElement>(null);
  const turnstileWidget = useRef<string | null>(null);

  useEffect(() => {
    if (!turnstileSiteKey) {
      return;
    }
    let cancelled = false;
    let script = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_URL}"]`,
    );
    const renderWidget = () => {
      if (cancelled || !window.turnstile || !turnstileContainer.current) {
        return;
      }
      turnstileWidget.current = window.turnstile.render(
        turnstileContainer.current,
        {
          sitekey: turnstileSiteKey,
          ...(locale ? { language: locale } : {}),
          callback: (token) => {
            setTurnstileToken(token);
            setRootError("");
          },
          "expired-callback": () => setTurnstileToken(null),
          "error-callback": () => {
            setTurnstileToken(null);
            setRootError("Turnstile verification failed. Please try again.");
          },
        },
      );
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const onLoad = () => renderWidget();
      if (!script) {
        script = document.createElement("script");
        script.src = TURNSTILE_SCRIPT_URL;
        script.async = true;
        script.defer = true;
        script.addEventListener("load", onLoad, { once: true });
        document.head.append(script);
      } else {
        script.addEventListener("load", onLoad, { once: true });
      }
      return () => {
        cancelled = true;
        script?.removeEventListener("load", onLoad);
        if (turnstileWidget.current && window.turnstile) {
          window.turnstile.remove(turnstileWidget.current);
          turnstileWidget.current = null;
        }
        setTurnstileToken(null);
      };
    }

    return () => {
      cancelled = true;
      if (turnstileWidget.current && window.turnstile) {
        window.turnstile.remove(turnstileWidget.current);
        turnstileWidget.current = null;
      }
      setTurnstileToken(null);
    };
  }, [turnstileSiteKey, locale]);

  const resetTurnstile = () => {
    if (turnstileWidget.current && window.turnstile) {
      window.turnstile.reset(turnstileWidget.current);
    }
    setTurnstileToken(null);
  };

  const updateField = (name: string, value: string | number | boolean) => {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!(name in current)) {
        return current;
      }
      const next = { ...current };
      delete next[name];
      return next;
    });
    setRootError("");
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRootError("");
    const validationErrors = validateFields(form.fields, values);
    setFieldErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      return;
    }
    if (turnstileSiteKey && !turnstileToken) {
      setRootError("Complete the Turnstile verification before submitting.");
      return;
    }

    const submissionData = (form.fields ?? []).flatMap((field) => {
      if (!("name" in field)) {
        return [];
      }

      const rawValue = values[field.name];
      const value =
        field.blockType === "checkbox"
          ? rawValue === true
            ? "true"
            : ""
          : String(rawValue ?? "");

      return [{ field: field.name, value }];
    });
    const fieldNames = submissionData.map(({ field }) => field);

    setSubmitting(true);
    try {
      const response = await fetch("/api/form-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          form: form.id,
          submissionData,
          turnstileToken,
        }),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const serverFieldErrors = getServerFieldErrors(payload, fieldNames);
        if (Object.keys(serverFieldErrors).length > 0) {
          setFieldErrors(serverFieldErrors);
        } else {
          setRootError(getDefaultErrorMessage(payload));
        }
        resetTurnstile();
        return;
      }

      if (form.confirmationType === "redirect" && form.redirect?.url) {
        if (onRedirect) {
          onRedirect(form.redirect.url);
        } else {
          window.location.assign(form.redirect.url);
        }
      }
      setSubmitted(true);
      resetTurnstile();
    } catch {
      setRootError("Form submission failed. Please try again.");
      resetTurnstile();
    } finally {
      setSubmitting(false);
    }
  };

  const showIntro = Boolean(enableIntro) && hasRichTextContent(introContent);
  const layoutClass =
    layout === "full"
      ? "lg:w-full"
      : layout === "split"
        ? "lg:max-w-7xl lg:grid lg:grid-cols-2 lg:gap-8"
        : "lg:max-w-3xl";
  const confirmationHasContent = hasRichTextContent(form.confirmationMessage);

  return (
    <section
      className={cn("container py-16", layoutClass)}
      data-form-layout={layout}
    >
      {showIntro ? (
        <RichText
          className={cn("mb-8 lg:mb-12", layout === "split" && "w-full")}
          data={introContent as PageRichText}
          enableGutter={false}
        />
      ) : null}
      <div className="rounded-[0.8rem] border border-border p-5">
        {submitted ? (
          form.confirmationType === "message" && confirmationHasContent ? (
            <RichText
              data={form.confirmationMessage as PageRichText}
              enableGutter={false}
              className="my-3"
            />
          ) : (
            <p role="status" className="my-3">
              Form submitted successfully.
            </p>
          )
        ) : (
          <form noValidate onSubmit={submit} className="flex flex-wrap gap-4">
            {(form.fields ?? []).map((field, index) => {
              const key = field.id ?? `${field.blockType}-${index}`;
              const width = "width" in field ? field.width : null;
              const widthStyle = width
                ? ({
                    "--field-width": `calc(${width}% - 0.5rem)`,
                  } as React.CSSProperties)
                : undefined;
              const fieldName = "name" in field ? field.name : undefined;
              return (
                <div
                  key={key}
                  className={cn(
                    "mb-2 w-full flex-none",
                    width && "md:w-[var(--field-width)]",
                  )}
                  style={widthStyle}
                >
                  <FieldControl
                    field={field}
                    id={`form-${form.id}-field-${index}`}
                    value={fieldName ? values[fieldName] : undefined}
                    {...(fieldName && fieldErrors[fieldName] !== undefined
                      ? { error: fieldErrors[fieldName] }
                      : {})}
                    onChange={(value) =>
                      fieldName && updateField(fieldName, value)
                    }
                  />
                </div>
              );
            })}
            {turnstileSiteKey ? (
              <div ref={turnstileContainer} className="w-full" />
            ) : null}
            {rootError ? (
              <p role="alert" className="w-full text-sm text-destructive">
                {rootError}
              </p>
            ) : null}
            <Button
              type="submit"
              className="mt-4 flex items-center gap-2"
              disabled={submitting}
            >
              {submitting ? "Submitting…" : form.submitButtonLabel || "Submit"}
            </Button>
          </form>
        )}
      </div>
    </section>
  );
}
