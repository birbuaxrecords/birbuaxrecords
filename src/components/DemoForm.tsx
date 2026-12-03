"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { DragEvent, FormEvent, RefObject } from "react";
import { MailtoStatus, useMailto } from "@/components/MailtoStatus";
import { Honeypot, SubmissionStatus } from "@/components/SubmissionStatus";
import { useSubmission } from "@/components/useSubmission";
import { contact } from "@/data/site";
import {
  AUDIO_HINT,
  checkDemoAudio,
  DemoUploadError,
  formatBytes,
  uploadDemoAudio,
} from "@/lib/demo-upload-client";
import { DEMO_AUDIO_EXTS, type DemoUploadMode } from "@/lib/submission-types";

const AUDIO_ACCEPT = [...DEMO_AUDIO_EXTS.map((e) => `.${e}`), "audio/*"].join(",");

const inputClass =
  "w-full rounded-md border border-white/50 bg-white/[0.04] px-4 py-3 text-base text-ink outline-none transition placeholder:text-white/55 hover:border-white/70 focus:border-white focus:bg-white/[0.07]";

type FieldProps = {
  id: string;
  label: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "url" | "text";
  multiline?: boolean;
  maxLength?: number;
  hint?: string;
  wide?: boolean;
};

function Field({
  id,
  label,
  required,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  multiline,
  maxLength,
  hint,
  wide,
}: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const common = {
    id,
    name: id,
    required,
    placeholder,
    maxLength,
    "aria-describedby": hintId,
  };
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={id} className="mb-2 block text-sm text-ink">
        {label}
        {required ? <span className="text-ink-muted"> *</span> : null}
      </label>
      {multiline ? (
        <textarea rows={4} className={`${inputClass} resize-y`} {...common} />
      ) : (
        <input
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          className={inputClass}
          {...common}
        />
      )}
      {hint ? (
        <p id={hintId} className="mt-2 text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Accept "soundcloud.com/..." as well as full URLs. */
function withScheme(link: string) {
  return link && !/^[a-z]+:\/\//i.test(link) ? `https://${link}` : link;
}

type Mode = "link" | "upload";

const modeOptions: { value: Mode; label: string }[] = [
  { value: "link", label: "Share a link" },
  { value: "upload", label: "Upload a file" },
];

const focusOutline =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

function AudioPicker({
  file,
  error,
  disabled,
  zoneRef,
  onPick,
  onClear,
}: {
  file: File | null;
  error: string | null;
  disabled: boolean;
  zoneRef: RefObject<HTMLButtonElement | null>;
  onPick: (file: File) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLButtonElement>(null);
  const prevFile = useRef<File | null>(file);
  const [dragging, setDragging] = useState(false);
  const hintId = useId();
  const errorId = useId();

  // Move focus to where the visitor's next action is after a pick or remove.
  useEffect(() => {
    if (file && file !== prevFile.current) replaceRef.current?.focus();
    else if (!file && prevFile.current) zoneRef.current?.focus();
    prevFile.current = file;
  }, [file, zoneRef]);

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) onPick(dropped);
  };

  const outer =
    "rounded-md border bg-white/[0.04] transition " +
    (error
      ? "border-red-300"
      : dragging
        ? "border-white bg-white/[0.09]"
        : "border-white/50");

  return (
    <div
      className="sm:col-span-2"
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={onDrop}
    >
      <p className="mb-2 block text-sm text-ink">
        Audio file{" "}
        <span aria-hidden="true" className="text-ink-muted">
          *
        </span>
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={AUDIO_ACCEPT}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const picked = e.target.files?.[0];
          if (picked) onPick(picked);
          e.target.value = "";
        }}
      />
      <p aria-live="polite" className="sr-only">
        {file ? `Selected: ${file.name}, ${formatBytes(file.size)}` : ""}
      </p>
      {file ? (
        <div
          className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 ${outer}`}
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm text-ink">{file.name}</p>
            <p className="text-xs text-ink-muted">{formatBytes(file.size)}</p>
          </div>
          <div className="flex gap-2">
            <button
              ref={replaceRef}
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className={`min-h-11 rounded-md border border-white/50 px-4 text-sm text-ink transition hover:border-white/70 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50 ${focusOutline}`}
            >
              Replace
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onClear}
              className={`min-h-11 rounded-md border border-white/50 px-4 text-sm text-ink transition hover:border-white/70 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50 ${focusOutline}`}
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          ref={zoneRef}
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          aria-label="Choose an audio file"
          aria-describedby={`${hintId} ${error ? errorId : ""}`.trim()}
          className={`flex w-full flex-col items-center justify-center gap-1 border-dashed px-4 py-8 text-center disabled:cursor-not-allowed disabled:opacity-50 hover:bg-white/[0.07] ${focusOutline} ${outer}`}
        >
          <span className="text-sm text-ink">
            <span className="inline sm:hidden pointer-coarse:sm:inline!">
              Choose an audio file
            </span>
            <span className="hidden sm:inline pointer-coarse:sm:hidden!">
              Drop your audio file here or{" "}
              <span className="underline underline-offset-4">
                choose a file
              </span>
            </span>
          </span>
        </button>
      )}
      <p id={hintId} className="mt-2 text-xs text-ink-muted">
        {AUDIO_HINT}
      </p>
      {error ? (
        <p id={errorId} role="alert" className="mt-2 text-sm text-red-200">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/**
 * Posts the demo to /api/submissions. The music is a link, an uploaded audio file,
 * or both. The audio is uploaded first and its pathname is sent with the form.
 * If the server cannot take the submission (network failure, rate limit,
 * storage error) the visitor's email app is opened with the details filled
 * in instead. Email cannot carry the audio file, so in upload mode the visitor is
 * asked to reply with a link.
 */
export function DemoForm({ uploadMode }: { uploadMode: DemoUploadMode }) {
  const { result, send } = useMailto();
  const { state, submit, reset: resetSubmission } = useSubmission("demo");
  const to = contact.emails[0];
  const formRef = useRef<HTMLFormElement>(null);
  const zoneRef = useRef<HTMLButtonElement>(null);
  const [uploadNote, setUploadNote] = useState("");
  const modeId = useId();
  const [mode, setMode] = useState<Mode>("link");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  // Pathname of the last successful upload, so a retry does not upload twice.
  const uploaded = useRef<{ file: File; pathname: string } | null>(null);
  const submitting = state.kind === "submitting";
  const busy = uploading || submitting;

  // A missed drop must not make the browser open the file.
  useEffect(() => {
    const stop = (e: Event) => e.preventDefault();
    window.addEventListener("dragover", stop);
    window.addEventListener("drop", stop);
    return () => {
      window.removeEventListener("dragover", stop);
      window.removeEventListener("drop", stop);
    };
  }, []);

  const pick = (next: File) => {
    setUploadError(null);
    const problem = checkDemoAudio(next);
    if (problem) {
      // Keep the previous valid file, if any.
      setFileError(problem);
      return;
    }
    uploaded.current = null;
    setFileError(null);
    setFile(next);
  };

  const clearFile = () => {
    uploaded.current = null;
    setFile(null);
    setFileError(null);
    setUploadError(null);
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const d = new FormData(form);
    const get = (k: string) => String(d.get(k) || "").trim();
    const withAudio = mode === "upload";
    const fields: Record<string, string> = {
      name: get("name"),
      email: get("email"),
      phone: get("phone"),
      artist: get("artist"),
      genre: get("genre"),
      link: withScheme(get("link")),
      socials: get("socials"),
      story: get("story"),
    };

    if (withAudio) {
      if (!file) {
        setFileError(fileError || "Please choose an audio file.");
        zoneRef.current?.focus();
        return;
      }
      if (uploaded.current?.file === file) {
        fields.audioPath = uploaded.current.pathname;
      } else {
        setUploadError(null);
        setUploadNote("Uploading audio");
        setUploading(true);
        try {
          const pathname = await uploadDemoAudio(file, uploadMode, setProgress);
          uploaded.current = { file, pathname };
          fields.audioPath = pathname;
          setUploadNote("Upload finished");
        } catch (err) {
          setUploadNote("");
          setUploadError(
            err instanceof DemoUploadError
              ? err.message
              : "The audio file could not be uploaded. Please try again.",
          );
          return;
        } finally {
          setUploading(false);
        }
      }
      fields.audioName = file.name;
    }

    const outcome = await submit(fields, get("website"));
    if (outcome.kind === "success") {
      form.reset();
      uploaded.current = null;
      setMode("link");
      setFile(null);
      setFileError(null);
      setProgress(0);
      setUploadNote("");
    } else if (outcome.kind === "error" && fields.audioPath) {
      // The server may have lost the upload: upload again on the next try.
      if (/could not be found/i.test(outcome.message)) uploaded.current = null;
    } else if (outcome.kind === "fallback") {
      const lines: [string, string][] = [
        ["Full name", fields.name],
        ["Email", fields.email],
        ["Phone", fields.phone],
        ["Artist / band", fields.artist],
        ["Genre or style", fields.genre],
        ["Demo link", fields.link],
        ["Social links", fields.socials],
        ["About the track", fields.story],
      ];
      if (withAudio) {
        lines.push([
          "Demo audio",
          `${file?.name ?? "The audio file"} could not be attached to this email. Please reply with a link to the demo (SoundCloud, Google Drive, Dropbox or YouTube).`,
        ]);
      }
      const body = lines
        .filter(([, v]) => v)
        .map(([k, v]) => (v.includes("\n") ? `${k}:\n${v}` : `${k}: ${v}`))
        .join("\n\n");
      send(to, `Demo: ${fields.artist || fields.name}`, body);
    }
  };

  const buttonText = uploading
    ? `Uploading ${progress}%...`
    : submitting
      ? "Sending..."
      : "Send Demo";

  return (
    <form ref={formRef} onSubmit={onSubmit} className="space-y-8">
      <Honeypot />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Full name" required autoComplete="name" />
        <Field id="artist" label="Artist or band name" required />
        <Field
          id="email"
          label="Email"
          type="email"
          required
          autoComplete="email"
        />
        <Field
          id="phone"
          label="Phone"
          type="tel"
          required
          autoComplete="tel"
        />
        <Field
          id="genre"
          label="Genre or style"
          required
          placeholder="Ethio-jazz, experimental folk..."
        />
        <Field
          id="socials"
          label="Social links"
          placeholder="Instagram, YouTube..."
        />

        <fieldset className="min-w-0 sm:col-span-2" disabled={busy}>
          <legend className="mb-2 block text-sm text-ink">
            How should we hear it?
          </legend>
          <div className="grid grid-cols-2 gap-1 rounded-md border border-white/50 bg-white/[0.04] p-1">
            {modeOptions.map((o) => (
              <label key={o.value} className="relative block">
                <input
                  type="radio"
                  name={`${modeId}-mode`}
                  value={o.value}
                  checked={mode === o.value}
                  onChange={() => {
                    setMode(o.value);
                    setUploadError(null);
                  }}
                  className="peer sr-only"
                />
                <span className="flex min-h-11 cursor-pointer items-center justify-center rounded px-3 text-center text-sm text-ink-muted transition hover:text-ink peer-checked:bg-white peer-checked:font-medium peer-checked:text-black peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white peer-disabled:cursor-not-allowed peer-disabled:opacity-60">
                  {o.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {mode === "upload" ? (
          <AudioPicker
            file={file}
            error={fileError}
            disabled={busy}
            zoneRef={zoneRef}
            onPick={pick}
            onClear={clearFile}
          />
        ) : (
          <Field
            id="link"
            label="Link to your demo"
            required
            inputMode="url"
            placeholder="soundcloud.com/your-track"
            hint="SoundCloud, Google Drive, Dropbox or YouTube. Make sure anyone with the link can open it."
            wide
          />
        )}
        <Field
          id="story"
          label="About the track"
          multiline
          maxLength={600}
          placeholder="The story behind it, where it was recorded, who is on it."
          wide
        />
      </div>

      <div className="space-y-4">
        {uploading ? (
          <div>
            <div
              role="progressbar"
              aria-label="Audio upload progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="h-2 w-full overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full bg-white transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : null}
        <button
          type="submit"
          aria-disabled={busy}
          onClick={(e) => {
            if (busy) e.preventDefault();
          }}
          className={`inline-flex w-full items-center justify-center rounded-md bg-white px-6 py-3.5 text-sm font-medium text-black transition hover:bg-neutral-200 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${focusOutline} sm:w-auto`}
        >
          {buttonText}
        </button>
        <p aria-live="polite" className="sr-only">
          {uploadNote}
        </p>
        {uploadError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-md border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <span className="min-w-0 flex-1">{uploadError}</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                resetSubmission();
                formRef.current?.requestSubmit();
              }}
              className={`min-h-11 rounded-md border border-red-300/60 px-4 text-sm text-red-100 transition hover:bg-red-500/15 disabled:opacity-50 ${focusOutline}`}
            >
              Try again
            </button>
          </div>
        ) : null}
        <SubmissionStatus
          state={state}
          successText="Thanks, your demo is in. We listen to every submission and will reach out if it is a fit."
        />
        {state.kind === "fallback" ? (
          <MailtoStatus
            result={result}
            to={to}
            openedText={
              mode === "upload"
                ? "Your email app should now be open with your demo details. Your audio file could not be attached, so please add a link to it there and press send."
                : "Your email app should now be open with your demo details. Press send there to finish."
            }
          />
        ) : null}
      </div>
    </form>
  );
}
