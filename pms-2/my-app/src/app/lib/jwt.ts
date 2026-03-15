import { SignJWT } from "jose"

const getSecret = () =>
  new TextEncoder().encode(process.env.JWT_SECRET || "fallback_secret")

export async function signToken(payload: any, expiresIn = "1h") {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" }) // Symmetric signing with HMAC-SHA256
    .setExpirationTime(expiresIn)
    .sign(getSecret())
}
