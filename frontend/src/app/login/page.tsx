import { LoginForm } from "./login-form"

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] md:grid-cols-[2fr_3fr] md:grid-rows-1">
      <div className="flex items-center bg-shell px-6 py-10 sm:px-12 md:py-16">
        <h1 className="text-4xl font-bold text-white md:text-5xl">LociGraph</h1>
      </div>
      <div className="flex items-start bg-surface px-6 py-12 sm:px-12 md:items-center md:py-16">
        <LoginForm />
      </div>
    </main>
  )
}
