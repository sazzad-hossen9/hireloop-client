import { cn } from "cn"

type UserAvatarProps = {
  /** Profile image URL stored on the Better Auth user, when one exists. */
  image?: string | null
  /** Used for the `alt` text so screen readers announce whose photo it is. */
  name?: string | null
  className?: string
}

/**
 * Circular profile photo with a local placeholder fallback.
 *
 * A plain `<img>` is used instead of `next/image` because profile URLs can
 * come from any host (Google today, the upload service later) and remote
 * hosts would otherwise have to be listed in `next.config`.
 */
export function UserAvatar({ image, name, className }: UserAvatarProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image || "/avatar-placeholder.svg"}
      alt={name ? `${name}'s profile photo` : "Profile photo placeholder"}
      className={cn(
        "size-8 shrink-0 rounded-full border border-white/10 object-cover",
        className
      )}
    />
  )
}
