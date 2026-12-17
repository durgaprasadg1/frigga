import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { Button, Input } from "../components/ui";
import { useAuth } from "../features/auth/AuthProvider";
import { registerSchema, type RegisterInput } from "../features/auth/schemas";

export default function RegisterPage() {
  const { register: createAccount } = useAuth();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  return (
    <main className="auth-page">
      <section className="auth-card card">
        <p className="eyebrow">Start your personal ledger</p>
        <h1>Create an account</h1>
        <p className="auth-description">Remember what you lend, and who has it.</p>
        <form onSubmit={handleSubmit(createAccount)}>
          <Input id="name" label="Your name" autoComplete="name" error={errors.name?.message} {...register("name")} />
          <Input id="email" label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
          <Input id="password" label="Password" type="password" autoComplete="new-password" error={errors.password?.message} {...register("password")} />
          <Button type="submit" disabled={isSubmitting} className="auth-submit">{isSubmitting ? "Creating account…" : "Create account"}</Button>
        </form>
        <p className="auth-switch">Already registered? <Link to="/login">Sign in</Link></p>
      </section>
    </main>
  );
}
