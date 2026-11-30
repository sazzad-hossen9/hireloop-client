import type { Metadata } from "next"

import { AuthForm } from "@/components/auth-form"

export const metadata: Metadata = {
  title: "Sign In — HireLoop",
}

type SignInPageProps = {
  searchParams: Promise<{ redirectTo?: string | string[] }>
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const { redirectTo } = await searchParams

  return (
    <AuthForm
      mode="signin"
      redirectTo={Array.isArray(redirectTo) ? redirectTo[0] : redirectTo}
    />
  )
}
