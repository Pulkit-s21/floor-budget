import { NextResponse } from "next/server"
import { comparePassword, generateToken, setAuthCookie } from "../../lib/auth"
import { loginSchema } from "../../lib/validations/auth"
import { prisma } from "../../lib/prisma"

export async function POST(req: any) {
  const body = await req.json()

  //   if (!body.data.email || !body.data.password) {
  //     return NextResponse.json(
  //       { error: "Email and password are required" },
  //       { status: 401 },
  //     )
  //   }

  const result = loginSchema.safeParse(body)

  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0].message },
      { status: 500 },
    )
  }

  const { email, password } = result.data

  const user = await prisma.user.findUnique({ where: { email } })

  if (!user) {
    return NextResponse.json(
      { error: "Incorrect Password entered" },
      { status: 401 },
    )
  }

  const isValid = await comparePassword(user.password, password)

  if (!isValid) {
    return NextResponse.json(
      { error: "Incorrect Password entered" },
      { status: 401 },
    )
  }

  const token = generateToken(user)

  const { password: _, ...userWithoutPassword } = user

  const response = NextResponse.json(
    { message: "Login successful", user: userWithoutPassword },
    { status: 200 },
  )

  return setAuthCookie(response, token)
}
