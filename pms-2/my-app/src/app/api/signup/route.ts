import { NextResponse } from "next/server"
import { hashPassword } from "../../lib/auth"
import { signupSchema } from "../../lib/validations/auth"
import { prisma } from "../../lib/prisma"

export async function POST(req: any) {
  const body = await req.json()

  const result = signupSchema.safeParse(body)

  if (!result.success) {
    return NextResponse.json(
      {
        error: result.error.issues[0].message,
      },
      { status: 400 },
    )
  }

  const { username, email, password } = result.data

  const existingUser = await prisma.user.findUnique({ where: { email } })

  if (existingUser) {
    return NextResponse.json(
      { message: "User already exists" },
      { status: 401 },
    )
  }

  const hashedPassword = await hashPassword(password)

  if (!hashedPassword) {
    return NextResponse.json(
      {
        error: "Failed to hash password",
      },
      { status: 500 },
    )
  }

  const user = await prisma.user.create({
    data: {
      name: username,
      email,
      password: hashedPassword,
      joiningDate: new Date(),
    },
  })

  const { password: _, ...userWithoutPassword } = user

  return NextResponse.json(
    { message: "User created successfully", user: userWithoutPassword },
    { status: 201 },
  )
}
