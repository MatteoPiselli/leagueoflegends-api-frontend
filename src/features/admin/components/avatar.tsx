import Image from "next/image";

type AvatarProps = {
  name: string;
  /** A Discord avatar; without one the first letter of the name is shown. */
  url: string | null;
};

/** Decorative: the name is always written next to it. */
export function Avatar({ name, url }: AvatarProps) {
  if (url) {
    return <Image src={url} alt="" width={40} height={40} className="size-10 shrink-0 rounded-full bg-inset" />;
  }
  return (
    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-inset font-semibold text-ink-secondary">
      {Array.from(name)[0]?.toUpperCase() ?? "?"}
    </span>
  );
}
