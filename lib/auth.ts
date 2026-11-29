import { betterAuth, type BetterAuthPlugin } from "better-auth"
import { MongoClient } from "mongodb"
import { mongodbAdapter } from "@better-auth/mongo-adapter"
import { admin } from "better-auth/plugins"
import { adminAc, userAc } from "better-auth/plugins/admin/access"

import { USER_ROLES, type UserRole } from "@/lib/users/types"

const client = new MongoClient(process.env.BETTER_AUTH_DB_URI as string)
const db = client.db("hireloopdb")

/**
 * The admin plugin marks `role` as `input: false`, so Better Auth strips it
 * from the sign-up body and rejects it with "role is not allowed to be set".
 * Registering this plugin after `admin()` overrides that one field and lets
 * the sign-up form submit a role. The create hook below still sanitizes it.
 */
const signupRolePlugin = {
  id: "signup-role",
  schema: {
    user: {
      fields: {
        role: {
          type: [...USER_ROLES],
          required: false,
          input: true,
          defaultValue: "seeker",
        },
      },
    },
  },
} satisfies BetterAuthPlugin

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
  },

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  user: {
    additionalFields: {
      role: {
        type: [...USER_ROLES],
        required: false,
        input: true,
        defaultValue: "seeker",
      },
    },
  },
  plugins: [
    admin({
      // Match the custom `role` field above so admin endpoints and their types
      // understand seeker/recruiter/admin instead of the plugin's user/admin.
      defaultRole: "seeker",
      roles: {
        seeker: userAc,
        recruiter: userAc,
        admin: adminAc,
      },
    }),
    signupRolePlugin,
  ],
  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => {
          // Public sign-up may choose seeker or recruiter only. Admin is
          // assigned later by an existing admin in User Management. Requests
          // made through Better Auth's admin API keep their requested role.
          const requestedRole = user.role as UserRole | undefined
          const createdByAdmin = context?.path === "/admin/create-user"
          const role: UserRole =
            createdByAdmin && requestedRole && USER_ROLES.includes(requestedRole)
              ? requestedRole
              : requestedRole === "recruiter"
                ? "recruiter"
                : "seeker"

          return { data: { ...user, role } }
        },
      },
    },
  },
  database: mongodbAdapter(db, {
    client,
  }),
})
