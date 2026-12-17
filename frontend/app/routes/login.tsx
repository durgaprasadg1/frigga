import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { Button, Input } from "../components/ui";
import { useAuth } from "../features/auth/AuthProvider";
import { loginSchema, type LoginInput } from "../features/auth/schemas";

export default function LoginPage() {
  const { login } = useAuth();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  return (
    <main className="auth-page">
      <section className="auth-card card">
        <p className="eyebrow">Welcome back</p>
        <h1>Sign in to Lendbook</h1>
        <p className="auth-description">Keep track of everything you have lent.</p>
        <form onSubmit={handleSubmit(login)}>
          <Input id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <Input id="password" label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
          <Button type="submit" disabled={isSubmitting} className="auth-submit">{isSubmitting ? "Signing in…" : "Sign in"}</Button>
        </form>
        <p className="auth-switch">New to Lendbook? <Link to="/register">Create an account</Link></p>
      </section>
    </main>
  );
}
