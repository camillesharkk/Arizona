"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PublicAvatar } from "@/components/PublicAvatar";
import { trackAnalyticsEvent } from "@/lib/analytics";
import { AVATAR_MAX_BYTES, AVATAR_SIZE, AVATAR_TYPES, avatarImageType } from "@/lib/avatar-format";
import { notifyAccountProfileChanged } from "@/lib/client-account";
import { paths } from "@/lib/paths";
import styles from "./ProfilePhotoSettings.module.css";

type ProfilePhoto = { avatarUrl: string | null; nickname: string | null; enabled: boolean };
type Crop = { zoom: number; horizontal: number; vertical: number };
const defaultCrop: Crop = { zoom: 100, horizontal: 0, vertical: 0 };
const endpoint = "/api/account/avatar/";

async function openPhoto(file: File) {
  const format = avatarImageType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!format || (file.type && file.type !== format)) throw new Error("Choose a valid JPEG, PNG, or WebP image.");
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode().catch(() => { throw new Error("This photo could not be opened. Try another image."); });
    if (image.naturalWidth * image.naturalHeight > 32_000_000) {
      throw new Error("Choose a photo with smaller dimensions.");
    }
    return image;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function drawCrop(canvas: HTMLCanvasElement, photo: HTMLImageElement, crop: Crop) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { naturalWidth, naturalHeight } = photo;
  const cropSide = Math.min(naturalWidth, naturalHeight) * 100 / crop.zoom;
  const x = (naturalWidth - cropSide) * (crop.horizontal + 100) / 200;
  const y = (naturalHeight - cropSide) * (crop.vertical + 100) / 200;
  ctx.clearRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
  ctx.drawImage(photo, x, y, cropSide, cropSide, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
}

export function ProfilePhotoSettings() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const selection = useRef(0);
  const [profile, setProfile] = useState<ProfilePhoto | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "sign-in" | "unavailable">("loading");
  const [busy, setBusy] = useState<"save" | "remove" | null>(null);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState(defaultCrop);
  const [selectionError, setSelectionError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) return setStatus("sign-in");
        if (!response.ok) return setStatus("unavailable");
        setProfile(await response.json());
        setStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setStatus("unavailable"); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (photo && canvas.current) drawCrop(canvas.current, photo, crop);
  }, [photo, crop]);

  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const revision = ++selection.current;
    setPhoto(null);
    setSelectionError("");
    setError("");
    setNotice("");
    try {
      if (file.size > AVATAR_MAX_BYTES) throw new Error("Choose a photo with a file size of 5 MB or less.");
      const image = await openPhoto(file);
      if (revision !== selection.current) return;
      setCrop(defaultCrop);
      setPhoto(image);
    } catch (cause) {
      if (revision !== selection.current) return;
      setSelectionError(cause instanceof Error ? cause.message : "This photo could not be opened.");
      if (input.current) input.current.value = "";
    }
  }

  async function changeAvatar(action: "save" | "remove") {
    if (busy) return;
    setBusy(action);
    setError("");
    setNotice("");
    try {
      let body: Blob | undefined;
      if (action === "save") {
        const preview = canvas.current;
        if (!preview) throw new Error("Choose a photo before saving.");
        body = await new Promise<Blob>((resolve, reject) => {
          preview.toBlob((result) => result ? resolve(result) : reject(new Error("This crop could not be saved.")), "image/webp", .88);
        });
      }
      const response = await fetch(endpoint, {
        method: action === "save" ? "POST" : "DELETE",
        body,
        signal: AbortSignal.timeout(20000),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Your photo could not be changed. Please try again.");
      setProfile((current) => current && { ...current, avatarUrl: result.avatarUrl });
      setPhoto(null);
      if (input.current) input.current.value = "";
      setNotice(action === "save" ? "Profile photo saved." : "Profile photo removed.");
      notifyAccountProfileChanged();
      router.refresh();
      if (action === "save") trackAnalyticsEvent("avatar_upload_success");
    } catch (cause) {
      setError(cause instanceof TypeError || (cause instanceof DOMException && cause.name === "TimeoutError")
        ? "The connection was interrupted. Try again to save your change."
        : cause instanceof Error ? cause.message : "Your photo could not be changed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo) {
      setSelectionError("Choose a photo before saving.");
      input.current?.focus();
      return;
    }
    void changeAvatar("save");
  }

  return <section className={`card ${styles.panel}`} id="profile-photo" aria-labelledby="profile-photo-title">
    <h2 id="profile-photo-title">Profile photo</h2>
    {status === "loading" && <p className="notice" role="status">Loading profile photo settings…</p>}
    {status === "sign-in" && <p><Link href={`${paths.login}?next=${encodeURIComponent(`${paths.account}#profile-photo`)}`}>Sign in</Link> to manage your profile photo.</p>}
    {status === "unavailable" && <p className="notice" role="status">Profile photo settings are temporarily unavailable.</p>}
    {profile && <form className={styles.layout} onSubmit={submit}>
      <div className={styles.preview}>
        {photo ? <canvas ref={canvas} width={AVATAR_SIZE} height={AVATAR_SIZE} role="img" aria-label="Square crop preview" />
          : <>{!profile.avatarUrl && <img className={styles.emptyArt} src="/images/profile-photo-frame.webp" width={42} height={42} alt="" />}
              <PublicAvatar name={profile.nickname} src={profile.avatarUrl} size={profile.avatarUrl ? 86 : 30} loading="eager" /></>}
      </div>
      <div className={styles.fields}>
        <label htmlFor="profile-photo-file">Choose a photo</label>
        <span className="notice" id="profile-photo-hint">JPEG, PNG, or WebP. Up to 5 MB.</span>
        <input id="profile-photo-file" ref={input} type="file" accept={AVATAR_TYPES.join(",")} onChange={selectFile}
          aria-invalid={selectionError ? true : undefined}
          aria-describedby={`profile-photo-hint${selectionError ? " profile-photo-file-error" : ""}`}
          disabled={!profile.enabled || Boolean(busy)} />
        {selectionError && <p id="profile-photo-file-error" className={styles.error} role="alert">{selectionError}</p>}
        {!profile.enabled && <p className="notice" role="status">Photo uploads are unavailable because image storage is offline.</p>}
        {photo && <fieldset className={styles.crop} disabled={Boolean(busy)}>
          <legend>Adjust the square crop</legend>
          {([ ["zoom", "Zoom", 100, 300], ["horizontal", "Horizontal position", -100, 100], ["vertical", "Vertical position", -100, 100] ] as const).map(([key, label, min, max]) => (
            <label key={key}>{label}<input type="range" min={min} max={max} value={crop[key]}
              onChange={(event) => setCrop({ ...crop, [key]: event.target.valueAsNumber })} /></label>
          ))}
          <p className="notice">Saving makes this photo visible on your community posts and on reviews where you choose to show it.</p>
        </fieldset>}
        <div className={styles.buttons}>
          {photo && <button className="btn btn-primary" type="submit" disabled={Boolean(busy)}>{busy === "save" ? "Saving…" : "Save photo"}</button>}
          {profile.avatarUrl && <button className="btn btn-ghost" type="button" disabled={Boolean(busy)} onClick={() => void changeAvatar("remove")}>{busy === "remove" ? "Removing…" : "Remove photo"}</button>}
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <p className="notice" role="status">{notice}</p>
      </div>
    </form>}
  </section>;
}
