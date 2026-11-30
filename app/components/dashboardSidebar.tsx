"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { House } from "lucide-react"

import { UserAvatar } from "@/components/user-avatar"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useSession } from "@/lib/auth-client"
import {
  isNavItemActive,
  menuItemByRole,
  type DashboardRole,
} from "@/lib/dashboard-nav"

/** Human-readable labels for the role stored on the Better Auth user. */
const ROLE_LABELS: Record<DashboardRole, string> = {
  seeker: "Job Seeker",
  recruiter: "Recruiter",
  admin: "Admin",
}

export function DashboardSidebar() {
  const { data: session } = useSession()
  const pathname = usePathname()
  const role: DashboardRole = session?.user?.role ?? "seeker"

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-3 px-2 py-2">
          <UserAvatar
            image={session?.user?.image}
            name={session?.user?.name}
            className="size-9"
          />
          <div className="min-w-0 flex-1">
            {session?.user ? (
              <>
                <p className="truncate text-sm font-semibold text-sidebar-foreground">
                  {session.user.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {ROLE_LABELS[role]}
                </p>
              </>
            ) : (
              // The session resolves on the client; show neutral placeholders
              // instead of flashing a wrong name or role.
              <div className="flex flex-col gap-1.5" aria-hidden="true">
                <span className="h-3 w-24 animate-pulse rounded bg-white/10" />
                <span className="h-2.5 w-16 animate-pulse rounded bg-white/10" />
              </div>
            )}
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup />
        <SidebarGroup />
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={pathname === "/"}
                render={<Link href="/" />}
              >
                <House />
                <span>Home</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {menuItemByRole[role].map((item) => (
              <SidebarMenuItem key={item.id}>
                <SidebarMenuButton
                  isActive={isNavItemActive(item, pathname)}
                  render={<Link href={item.url} />}
                >
                  <item.icon />
                  <span>{item.name}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter />
    </Sidebar>
  )
}
