"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { UserRound } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { authClient } from "@/lib/auth-client"

type AuthMode = "signin" | "signup"

const TABS: Array<{
  mode: AuthMode
  label: string
  href: string
}> = [
  { mode: "signin", label: "Sign In", href: "/sign-in" },
  { mode: "signup", label: "Sign Up", href: "/sign-up" },
]

// Admin role is not available during public signup.
const ROLES = [
  { value: "seeker", label: "Job Seeker" },
  { value: "recruiter", label: "Recruiter" },
] as const

type Role = (typeof ROLES)[number]["value"]

export function AuthForm({
  mode,
  redirectTo: requestedRedirect,
}: {
  mode: AuthMode
  /** Sanitised by the page from `?redirectTo=`; defaults to the home page. */
  redirectTo?: string
}) {
  const isSignIn = mode === "signin"

  const router = useRouter()

  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const [avatarFile, setAvatarFile] = React.useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null)

  const avatarPreviewUrl = React.useRef<string | null>(null)

  // Only allow same-origin paths so `redirectTo` cannot become an open redirect.
  const redirectTo =
    requestedRedirect &&
    requestedRedirect.startsWith("/") &&
    !requestedRedirect.startsWith("//")
      ? requestedRedirect
      : "/"

  // Handle profile photo selection.
  const handleAvatarChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null

    setError(null)

    if (!file) {
      setAvatarFile(null)
      setAvatarPreview(null)
      return
    }

    // Only allow image files.
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file.")
      event.target.value = ""
      return
    }

    // Maximum image size: 5 MB.
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.")
      event.target.value = ""
      return
    }

    setAvatarFile(file)

    // Remove previous preview URL.
    if (avatarPreviewUrl.current) {
      URL.revokeObjectURL(avatarPreviewUrl.current)
      avatarPreviewUrl.current = null
    }

    // Create new preview URL.
    const previewUrl = URL.createObjectURL(file)

    avatarPreviewUrl.current = previewUrl
    setAvatarPreview(previewUrl)
  }

  // Clean up preview URL when component unmounts.
  React.useEffect(() => {
    return () => {
      if (avatarPreviewUrl.current) {
        URL.revokeObjectURL(avatarPreviewUrl.current)
      }
    }
  }, [])

  // Upload image to ImgBB.
  async function uploadImage(file: File): Promise<string> {
    const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY

    if (!apiKey) {
      throw new Error("ImgBB API key is missing.")
    }

    const formData = new FormData()
    formData.append("image", file)

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${apiKey}`,
      {
        method: "POST",
        body: formData,
      }
    )

    if (!response.ok) {
      throw new Error("Image upload failed. Please try again.")
    }

    const result = await response.json()

    if (!result.success || !result.data?.url) {
      throw new Error(
        result.error?.message ?? "Unable to upload profile photo."
      )
    }

    return result.data.url
  }

  // Handle Sign In and Sign Up.
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (pending) return

    const formData = new FormData(event.currentTarget)
    const data = Object.fromEntries(formData)

    setError(null)
    setPending(true)

    try {
      if (isSignIn) {
        const { error } = await authClient.signIn.email({
          email: data.email as string,
          password: data.password as string,
          callbackURL: redirectTo,
        })

        if (error) {
          setError(error.message ?? "Unable to sign in. Please try again.")
          return
        }

        router.push(redirectTo)
      } else {
        let avatarUrl: string | undefined

        // Upload profile photo only if selected.
        if (avatarFile) {
          avatarUrl = await uploadImage(avatarFile)
        }

        const { error } = await authClient.signUp.email({
          name: data.fullName as string,
          email: data.email as string,
          password: data.password as string,
          role: data.role as Role,
          image: avatarUrl,
          callbackURL: "/",
        })

        if (error) {
          setError(
            error.message ?? "Unable to create account. Please try again."
          )
          return
        }

        router.push("/")
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="w-full max-w-md rounded-[12px] border bg-[#141418] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
      {/* Sign In / Sign Up tabs */}
      <div
        role="tablist"
        aria-label="Authentication"
        className="mb-6 grid grid-cols-2 gap-1 rounded-lg border bg-[#1a1a1f] p-1"
      >
        {TABS.map((tab) => (
          <Link
            key={tab.mode}
            role="tab"
            aria-selected={mode === tab.mode}
            href={tab.href}
            className={cn(
              "flex h-9 items-center justify-center rounded-md text-sm font-medium transition-colors",
              mode === tab.mode
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Heading */}
      <div className="mb-6 flex flex-col gap-1 text-center">
        <h1 className="font-heading text-2xl font-semibold text-foreground">
          {isSignIn ? "Welcome back" : "Create your account"}
        </h1>

        <p className="text-sm text-muted-foreground">
          {isSignIn
            ? "Sign in to continue your job hunt."
            : "Start finding your next role on HireLoop."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Full Name */}
        {!isSignIn && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="fullName">Full Name</Label>

            <Input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Jane Doe"
              required
            />
          </div>
        )}

        {/* Profile Photo */}
        {!isSignIn && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="avatar">Profile Photo</Label>

            <div className="flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-input bg-[#0c0c0f]">
                {avatarPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarPreview}
                    alt="Selected profile preview"
                    className="size-full object-cover"
                  />
                ) : (
                  <UserRound
                    className="size-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </span>

              <Input
                id="avatar"
                name="avatar"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarChange}
                className="cursor-pointer file:cursor-pointer"
              />
            </div>

            <p className="text-[12px] text-muted-foreground">
              {avatarFile ? avatarFile.name : "JPG, PNG or WEBP. Maximum 5 MB."}
            </p>
          </div>
        )}

        {/* Email */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Email Address</Label>

          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="jane.doe@example.com"
            required
          />
        </div>

        {/* Password */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Password</Label>

          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={isSignIn ? "current-password" : "new-password"}
            placeholder="••••••••"
            minLength={8}
            required
          />

          {isSignIn && (
            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-[13px] text-muted-foreground transition-colors hover:text-foreground"
              >
                Forgot password?
              </Link>
            </div>
          )}
        </div>

        {/* Role selection */}
        {!isSignIn && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="role">I am a</Label>

            <div className="grid grid-cols-2 gap-2">
              {ROLES.map((role, index) => (
                <label
                  key={role.value}
                  className="relative flex h-11 cursor-pointer items-center justify-center rounded-lg border border-input bg-[#0c0c0f] px-2 text-center text-sm text-foreground transition-colors has-checked:border-ring has-checked:bg-primary/15 has-checked:text-foreground"
                >
                  <input
                    type="radio"
                    id={index === 0 ? "role" : undefined}
                    name="role"
                    value={role.value}
                    defaultChecked={index === 0}
                    className="sr-only"
                  />

                  {role.label}
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        {/* Submit button */}
        <Button
          type="submit"
          disabled={pending}
          className="mt-2 h-11 w-full rounded-lg text-[15px]"
        >
          {pending
            ? isSignIn
              ? "Signing in…"
              : "Creating account…"
            : isSignIn
              ? "Sign In"
              : "Create Account"}
        </Button>
      </form>

      {/* Footer */}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {isSignIn ? (
          <>
            Don&apos;t have an account?{" "}
            <Link
              href="/sign-up"
              className="font-medium text-foreground hover:underline"
            >
              Sign Up
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-foreground hover:underline"
            >
              Sign In
            </Link>
          </>
        )}
      </p>
    </div>
  )
}
