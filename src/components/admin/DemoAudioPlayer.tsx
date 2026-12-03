"use client";

import { useState } from "react";

/** Native audio player with a readable message if the file cannot load. */
export function DemoAudioPlayer({
  src,
  label,
}: {
  src: string;
  label: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="mb-4">
      <audio
        controls
        preload="metadata"
        src={src}
        aria-label={label}
        onError={() => setFailed(true)}
        onLoadedMetadata={() => setFailed(false)}
        className="w-full [color-scheme:dark]"
      >
        Your browser cannot play this audio. Use the download button instead.
      </audio>
      {failed ? (
        <p role="alert" className="mt-2 text-sm text-red-200">
          The audio could not be loaded. Use Download instead. Some browsers cannot play some formats, for example Safari with OGG, but the download still works.
        </p>
      ) : null}
    </div>
  );
}
