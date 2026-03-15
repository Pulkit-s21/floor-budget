import bcrypt from "bcrypt"
import { signToken } from "./jwt"

export async function hashPassword(password: string) {
  try {
    const saltRounds = 10
    const hashedPassword = await bcrypt.hash(password, saltRounds)
    return hashedPassword
  } catch (err) {
    console.error("Failed to create user")
    return false
  }
}

export async function comparePassword(
  hashedPassword: string,
  password: string,
) {
  try {
    const isMatch = await bcrypt.compare(password, hashedPassword)
    return isMatch
  } catch (err) {
    console.error("Somethng went wrong")
    return false
  }
}

export async function generateToken(user: any) {
  return await signToken(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_EXPIRES_IN || "1h",
  )
}

export function setAuthCookie(response: any, token: any) {
  response.cookies.set("token", token, {
    httpOnly: true, // No JS access — prevents XSS token theft
    secure: process.env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax", // Allows normal navigation but blocks cross-site POST
    path: "/", // Cookie sent on all routes
    maxAge: 60 * 60, // 1 hour (3600 seconds) — matches token expiry
  })
  return response
}
