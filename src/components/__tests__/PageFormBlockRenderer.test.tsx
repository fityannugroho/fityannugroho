import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PageFormBlockRenderer from "@/components/PageFormBlockRenderer";
import { countryOptions } from "@/lib/countries";
import type { PageFormBlock, PageRichText } from "@/lib/pages";
import type { Form } from "@/lib/payload-types";

type FormBlockProps = ComponentProps<typeof PageFormBlockRenderer>;

function richText(value: string): PageRichText {
  return {
    root: {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "text",
              detail: 0,
              format: 0,
              mode: "normal",
              style: "",
              text: value,
              version: 1,
            },
          ],
          direction: "ltr",
          format: "",
          indent: 0,
          version: 1,
        },
      ],
      direction: "ltr",
      format: "",
      indent: 0,
      version: 1,
    },
  } as unknown as PageRichText;
}

function createForm(overrides: Partial<Form> = {}): Form {
  return {
    id: 42,
    title: "Contact form",
    fields: [
      {
        blockType: "text",
        name: "name",
        label: "Name",
        required: true,
        width: 100,
      },
      {
        blockType: "select",
        name: "topic",
        label: "Topic",
        required: true,
        options: [
          { label: "Support", value: "support" },
          { label: "Sales", value: "sales" },
        ],
      },
    ],
    submitButtonLabel: "Send message",
    ...overrides,
  } as Form;
}

function createBlock(
  form = createForm(),
  overrides: Partial<Omit<PageFormBlock, "form">> = {},
): FormBlockProps {
  return {
    blockType: "formBlock",
    form,
    layout: "centered",
    enableIntro: false,
    ...overrides,
  };
}

function successfulResponse(body: unknown = {}) {
  return {
    ok: true,
    json: async () => body,
  } as Response;
}

function validationError(path: string, message: string) {
  return {
    ok: false,
    json: async () => ({
      errors: [
        {
          name: "ValidationError",
          data: { errors: [{ path, message }] },
        },
      ],
    }),
  } as Response;
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("PageFormBlockRenderer", () => {
  it("renders deterministic country options in stable order", () => {
    const form = createForm({
      fields: [{ blockType: "country", name: "country", label: "Country" }],
    });
    render(<PageFormBlockRenderer {...createBlock(form)} />);

    expect(countryOptions[0]).toEqual({ label: "Afghanistan", value: "AF" });
    expect(countryOptions.at(-1)).toEqual({ label: "Zimbabwe", value: "ZW" });

    const select = screen.getByRole("combobox", { name: "Country" });
    const options = Array.from(select.querySelectorAll("option"));
    expect(options[0]?.textContent).toBe("");
    expect(options[0]?.getAttribute("value")).toBe("");
    expect(options).toHaveLength(countryOptions.length + 1);
    expect(options[1]?.textContent).toBe(countryOptions[0]?.label);
    expect(options[1]?.getAttribute("value")).toBe(countryOptions[0]?.value);
    expect(options.at(-1)?.textContent).toBe(countryOptions.at(-1)?.label);
    expect(options.at(-1)?.getAttribute("value")).toBe(
      countryOptions.at(-1)?.value,
    );
    expect(screen.queryByText("Choose an option")).toBeNull();
  });

  it("renders state options in fixed order and labels", () => {
    const form = createForm({
      fields: [{ blockType: "state", name: "state", label: "State" }],
    });
    render(<PageFormBlockRenderer {...createBlock(form)} />);

    const select = screen.getByRole("combobox", { name: "State" });
    const options = Array.from(select.querySelectorAll("option"));
    const rendered = options.slice(1).map((option) => ({
      label: option.textContent,
      value: option.getAttribute("value"),
    }));

    const expected = [
      { label: "Alabama", value: "AL" },
      { label: "Alaska", value: "AK" },
      { label: "Arizona", value: "AZ" },
      { label: "Arkansas", value: "AR" },
      { label: "California", value: "CA" },
      { label: "Colorado", value: "CO" },
      { label: "Connecticut", value: "CT" },
      { label: "Delaware", value: "DE" },
      { label: "Florida", value: "FL" },
      { label: "Georgia", value: "GA" },
      { label: "Hawaii", value: "HI" },
      { label: "Idaho", value: "ID" },
      { label: "Illinois", value: "IL" },
      { label: "Indiana", value: "IN" },
      { label: "Iowa", value: "IA" },
      { label: "Kansas", value: "KS" },
      { label: "Kentucky", value: "KY" },
      { label: "Louisiana", value: "LA" },
      { label: "Maine", value: "ME" },
      { label: "Maryland", value: "MD" },
      { label: "Massachusetts", value: "MA" },
      { label: "Michigan", value: "MI" },
      { label: "Minnesota", value: "MN" },
      { label: "Mississippi", value: "MS" },
      { label: "Missouri", value: "MO" },
      { label: "Montana", value: "MT" },
      { label: "Nebraska", value: "NE" },
      { label: "Nevada", value: "NV" },
      { label: "New Hampshire", value: "NH" },
      { label: "New Jersey", value: "NJ" },
      { label: "New Mexico", value: "NM" },
      { label: "New York", value: "NY" },
      { label: "North Carolina", value: "NC" },
      { label: "North Dakota", value: "ND" },
      { label: "Ohio", value: "OH" },
      { label: "Oklahoma", value: "OK" },
      { label: "Oregon", value: "OR" },
      { label: "Pennsylvania", value: "PA" },
      { label: "Rhode Island", value: "RI" },
      { label: "South Carolina", value: "SC" },
      { label: "South Dakota", value: "SD" },
      { label: "Tennessee", value: "TN" },
      { label: "Texas", value: "TX" },
      { label: "Utah", value: "UT" },
      { label: "Vermont", value: "VT" },
      { label: "Virginia", value: "VA" },
      { label: "Washington", value: "WA" },
      { label: "West Virginia", value: "WV" },
      { label: "Wisconsin", value: "WI" },
      { label: "Wyoming", value: "WY" },
    ];

    expect(options[0]?.textContent).toBe("");
    expect(options[0]?.getAttribute("value")).toBe("");
    expect(rendered).toEqual(expected);
    expect(screen.queryByText("Choose an option")).toBeNull();
  });

  it("renders CMS-provided select options in supplied order and labels", () => {
    const form = createForm({
      fields: [
        {
          blockType: "select",
          name: "gender",
          label: "Gender",
          required: true,
          options: [
            { label: "Prefer not to say", value: "na" },
            { label: "Woman", value: "woman" },
            { label: "Man", value: "man" },
            { label: "Non-binary", value: "nonbinary" },
            { label: "Self-described", value: "self" },
          ],
        },
      ],
    });
    render(<PageFormBlockRenderer {...createBlock(form)} />);

    const select = screen.getByRole("combobox", { name: "Gender" });
    const options = Array.from(select.querySelectorAll("option"));
    expect(options.map((option) => option.textContent)).toEqual([
      "",
      "Prefer not to say",
      "Woman",
      "Man",
      "Non-binary",
      "Self-described",
    ]);
    expect(options[0]?.getAttribute("value")).toBe("");
    expect(
      options.slice(1).map((option) => option.getAttribute("value")),
    ).toEqual(["na", "woman", "man", "nonbinary", "self"]);
    expect(screen.queryByText("Choose an option")).toBeNull();
  });

  it("renders CMS-provided placeholder for select, country, and state", () => {
    const form = createForm({
      fields: [
        {
          blockType: "select",
          name: "topic",
          label: "Topic",
          placeholder: "Pick a topic",
          options: [{ label: "Support", value: "support" }],
        },
        {
          blockType: "country",
          name: "country",
          label: "Country",
          placeholder: "Pick a country",
        },
        {
          blockType: "state",
          name: "state",
          label: "State",
          placeholder: "Pick a state",
        },
      ] as unknown as NonNullable<Form["fields"]>,
    });
    render(<PageFormBlockRenderer {...createBlock(form)} />);

    const topic = screen.getByRole("combobox", { name: "Topic" });
    const country = screen.getByRole("combobox", { name: "Country" });
    const state = screen.getByRole("combobox", { name: "State" });

    expect(topic.querySelector("option")?.textContent).toBe("Pick a topic");
    expect(topic.querySelector("option")?.getAttribute("value")).toBe("");
    expect(country.querySelector("option")?.textContent).toBe("Pick a country");
    expect(country.querySelector("option")?.getAttribute("value")).toBe("");
    expect(state.querySelector("option")?.textContent).toBe("Pick a state");
    expect(state.querySelector("option")?.getAttribute("value")).toBe("");
  });

  it("renders option lists without runtime locale computation", () => {
    const displayNamesSpy = vi.spyOn(Intl, "DisplayNames");

    const form = createForm({
      fields: [
        { blockType: "country", name: "country", label: "Country" },
        { blockType: "state", name: "state", label: "State" },
        {
          blockType: "select",
          name: "topic",
          label: "Topic",
          options: [
            { label: "Support", value: "support" },
            { label: "Sales", value: "sales" },
          ],
        },
      ],
    });
    render(<PageFormBlockRenderer {...createBlock(form)} />);

    // Option lists come from static module/constants, not runtime locale APIs.
    expect(displayNamesSpy).not.toHaveBeenCalled();

    const country = screen.getByRole("combobox", { name: "Country" });
    const state = screen.getByRole("combobox", { name: "State" });
    const topic = screen.getByRole("combobox", { name: "Topic" });

    expect(country.querySelectorAll("option")).toHaveLength(
      countryOptions.length + 1,
    );
    expect(state.querySelectorAll("option")[1]?.textContent).toBe("Alabama");
    expect(state.querySelectorAll("option").item(50).textContent).toBe(
      "Wyoming",
    );
    expect(
      Array.from(topic.querySelectorAll("option"))
        .slice(1)
        .map((option) => [option.textContent, option.getAttribute("value")]),
    ).toEqual([
      ["Support", "support"],
      ["Sales", "sales"],
    ]);
  });

  it("renders every registered field type with its canonical control", () => {
    const form = createForm({
      fields: [
        { blockType: "checkbox", name: "consent", label: "Consent" },
        { blockType: "country", name: "country", label: "Country" },
        { blockType: "date", name: "date", label: "Date" },
        { blockType: "datetime", name: "datetime", label: "Date and time" },
        { blockType: "email", name: "email", label: "Email" },
        { blockType: "message", message: richText("Form note") },
        { blockType: "number", name: "number", label: "Number" },
        {
          blockType: "select",
          name: "select",
          label: "Select",
          options: [{ label: "First option", value: "first" }],
        },
        { blockType: "state", name: "state", label: "State" },
        { blockType: "text", name: "text", label: "Text" },
        { blockType: "textarea", name: "textarea", label: "Textarea" },
      ] as unknown as NonNullable<Form["fields"]>,
    });
    const { container } = render(
      <PageFormBlockRenderer {...createBlock(form)} />,
    );

    expect(screen.getByRole("checkbox", { name: "Consent" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Country" })).toBeTruthy();
    expect(screen.getByLabelText("Date").getAttribute("type")).toBe("date");
    expect(screen.getByLabelText("Date and time").getAttribute("type")).toBe(
      "datetime-local",
    );
    expect(screen.getByLabelText("Email").getAttribute("type")).toBe("email");
    expect(screen.getByText("Form note")).toBeTruthy();
    expect(screen.getByLabelText("Number").getAttribute("type")).toBe("number");
    expect(screen.getByRole("combobox", { name: "Select" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "State" })).toBeTruthy();
    expect(screen.getByLabelText("Text").getAttribute("type")).toBe("text");
    expect(screen.getByLabelText("Textarea").tagName).toBe("TEXTAREA");
    expect(
      container.querySelector('[data-form-layout="centered"]'),
    ).not.toBeNull();
  });

  it("renders enabled intro content and layout class for split forms", () => {
    const form = createForm();
    const { container } = render(
      <PageFormBlockRenderer
        {...createBlock(form, {
          layout: "split",
          enableIntro: true,
          introContent: richText("Tell us what you need"),
        })}
      />,
    );

    expect(screen.getByText("Tell us what you need")).toBeTruthy();
    expect(
      container.querySelector('[data-form-layout="split"]'),
    ).not.toBeNull();
  });

  it("blocks missing required values and rejects values outside configured choices", async () => {
    const fetchMock = vi.mocked(fetch);
    const initialForm = createForm();
    const { rerender } = render(
      <PageFormBlockRenderer {...createBlock(initialForm)} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findAllByRole("alert")).toHaveLength(2);
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Name/), {
      target: { value: "Ada" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Topic" }), {
      target: { value: "support" },
    });
    rerender(
      <PageFormBlockRenderer
        {...createBlock(
          createForm({
            fields: [
              {
                blockType: "text",
                name: "name",
                label: "Name",
                required: true,
                width: 100,
              },
              {
                blockType: "select",
                name: "topic",
                label: "Topic",
                required: true,
                options: [{ label: "Sales", value: "sales" }],
              },
            ],
          }),
        )}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText("Choose a valid option.")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("submits named field values to the same-origin proxy and renders confirmation", async () => {
    const fetchMock = vi.mocked(fetch).mockResolvedValue(successfulResponse());
    const form = createForm({
      confirmationType: "message",
      confirmationMessage: richText(
        "We received your message",
      ) as unknown as NonNullable<Form["confirmationMessage"]>,
    });
    render(<PageFormBlockRenderer {...createBlock(form)} />);

    fireEvent.change(screen.getByLabelText(/Name/), {
      target: { value: "Ada Lovelace" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Topic" }), {
      target: { value: "support" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/form-submissions");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      form: 42,
      submissionData: [
        { field: "name", value: "Ada Lovelace" },
        { field: "topic", value: "support" },
      ],
      turnstileToken: null,
    });
    expect(await screen.findByText("We received your message")).toBeTruthy();
  });

  it("normalizes checked checkbox and untouched numeric default to strings", async () => {
    const fetchMock = vi.mocked(fetch).mockResolvedValue(successfulResponse());
    const form = createForm({
      fields: [
        { blockType: "checkbox", name: "consent", label: "Consent" },
        {
          blockType: "number",
          name: "age",
          label: "Age",
          defaultValue: 30,
        },
        { blockType: "text", name: "name", label: "Name" },
      ] as unknown as NonNullable<Form["fields"]>,
    });
    render(<PageFormBlockRenderer {...createBlock(form)} />);

    fireEvent.click(screen.getByRole("checkbox", { name: "Consent" }));
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(
      JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)),
    ).toMatchObject({
      submissionData: [
        { field: "consent", value: "true" },
        { field: "age", value: "30" },
        { field: "name", value: "" },
      ],
    });
  });

  it("normalizes unchecked checkbox and edited number to strings", async () => {
    const fetchMock = vi.mocked(fetch).mockResolvedValue(successfulResponse());
    const form = createForm({
      fields: [
        { blockType: "checkbox", name: "consent", label: "Consent" },
        {
          blockType: "number",
          name: "age",
          label: "Age",
          defaultValue: 30,
        },
        { blockType: "text", name: "name", label: "Name" },
      ] as unknown as NonNullable<Form["fields"]>,
    });
    render(<PageFormBlockRenderer {...createBlock(form)} />);

    fireEvent.change(screen.getByLabelText("Age"), {
      target: { value: "42" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(
      JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)),
    ).toMatchObject({
      submissionData: [
        { field: "consent", value: "" },
        { field: "age", value: "42" },
        { field: "name", value: "" },
      ],
    });
  });

  it("maps server validation errors to their field", async () => {
    const fetchMock = vi
      .mocked(fetch)
      .mockResolvedValue(
        validationError("fields.0.value", "Name is already used."),
      );
    render(<PageFormBlockRenderer {...createBlock()} />);

    fireEvent.change(screen.getByLabelText(/Name/), {
      target: { value: "Ada" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Topic" }), {
      target: { value: "support" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText("Name is already used.")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("shows root errors from failed submissions", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      json: async () => ({ errors: [{ message: "Submission unavailable." }] }),
    } as Response);
    render(<PageFormBlockRenderer {...createBlock()} />);

    fireEvent.change(screen.getByLabelText(/Name/), {
      target: { value: "Ada" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Topic" }), {
      target: { value: "support" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText("Submission unavailable.")).toBeTruthy();
  });

  it("requires and forwards a Turnstile token when a site key is configured", async () => {
    const fetchMock = vi.mocked(fetch).mockResolvedValue(successfulResponse());
    let turnstileOptions: TurnstileOptions | undefined;
    const turnstile = {
      render: vi.fn((_container: HTMLElement, options: TurnstileOptions) => {
        turnstileOptions = options;
        return "widget-id";
      }),
      reset: vi.fn(),
      remove: vi.fn(),
    };
    Object.defineProperty(window, "turnstile", {
      configurable: true,
      value: turnstile,
    });
    render(
      <PageFormBlockRenderer {...createBlock()} turnstileSiteKey="site-key" />,
    );
    await waitFor(() => expect(turnstile.render).toHaveBeenCalledOnce());

    fireEvent.change(screen.getByLabelText(/Name/), {
      target: { value: "Ada" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Topic" }), {
      target: { value: "support" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(
      await screen.findByText(
        "Complete the Turnstile verification before submitting.",
      ),
    ).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => turnstileOptions?.callback("challenge-token"));
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(
      JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)),
    ).toMatchObject({
      turnstileToken: "challenge-token",
    });
    expect(turnstile.render).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ sitekey: "site-key" }),
    );
    expect(turnstileOptions?.language).toBeUndefined();
    expect(turnstile.reset).toHaveBeenCalledWith("widget-id");
  });

  it("forwards page locale to Turnstile when provided", async () => {
    let turnstileOptions: TurnstileOptions | undefined;
    const turnstile = {
      render: vi.fn((_container: HTMLElement, options: TurnstileOptions) => {
        turnstileOptions = options;
        return "widget-id";
      }),
      reset: vi.fn(),
      remove: vi.fn(),
    };
    Object.defineProperty(window, "turnstile", {
      configurable: true,
      value: turnstile,
    });

    render(
      <PageFormBlockRenderer
        {...createBlock()}
        turnstileSiteKey="site-key"
        locale="id"
      />,
    );

    await waitFor(() => expect(turnstile.render).toHaveBeenCalledOnce());
    expect(turnstile.render).toHaveBeenCalledWith(
      expect.any(HTMLElement),
      expect.objectContaining({ sitekey: "site-key", language: "id" }),
    );
    expect(turnstileOptions?.language).toBe("id");
  });

  it("redirects after a successful submission when configured", async () => {
    vi.mocked(fetch).mockResolvedValue(successfulResponse());
    const onRedirect = vi.fn();
    const form = createForm({
      confirmationType: "redirect",
      redirect: { url: "/thank-you" },
    });
    render(
      <PageFormBlockRenderer {...createBlock(form)} onRedirect={onRedirect} />,
    );

    fireEvent.change(screen.getByLabelText(/Name/), {
      target: { value: "Ada" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Topic" }), {
      target: { value: "support" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(onRedirect).toHaveBeenCalledWith("/thank-you"));
  });
});

type TurnstileOptions = {
  sitekey: string;
  language?: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};
