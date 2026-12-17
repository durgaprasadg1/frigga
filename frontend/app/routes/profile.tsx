import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Button, Card, Input, PageHeader } from "../components/ui";
import { useAuth } from "../features/auth/AuthProvider";
import { changePasswordRequest, updateNameRequest } from "../features/auth/authApi";
import { changePasswordSchema, type ChangePasswordInput } from "../features/auth/schemas";
import { notify } from "../lib/notify";

export default function ProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const nameForm = useForm<{ name: string }>({ defaultValues: { name: user?.name ?? "" } });
  const passwordForm = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema) });
  const updateName = useMutation({
    mutationFn: updateNameRequest,
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["auth", "me"], updatedUser);
      notify.success("Profile updated.");
    },
  });
  const updatePassword = useMutation({
    mutationFn: changePasswordRequest,
    onSuccess: () => {
      passwordForm.reset();
      notify.success("Password changed.");
    },
  });

  return (
    <>
      <PageHeader title="Profile" description="Manage your account details and password." />
      <div className="profile-forms">
        <Card>
          <h2>Personal details</h2>
          <form onSubmit={nameForm.handleSubmit(async ({ name }) => updateName.mutateAsync(name))}>
            <Input id="profile-name" label="Name" autoComplete="name" error={nameForm.formState.errors.name?.message} {...nameForm.register("name", { required: "Enter your name", minLength: { value: 2, message: "Name must be at least 2 characters" }, maxLength: 80 })} />
            <Button disabled={nameForm.formState.isSubmitting}>{nameForm.formState.isSubmitting ? "Saving…" : "Save changes"}</Button>
          </form>
        </Card>
        <Card>
          <h2>Change password</h2>
          <form onSubmit={passwordForm.handleSubmit(async (values) => updatePassword.mutateAsync(values))}>
            <Input id="current-password" label="Current password" type="password" autoComplete="current-password" error={passwordForm.formState.errors.currentPassword?.message} {...passwordForm.register("currentPassword")} />
            <Input id="new-password" label="New password" type="password" autoComplete="new-password" error={passwordForm.formState.errors.newPassword?.message} {...passwordForm.register("newPassword")} />
            <Button disabled={passwordForm.formState.isSubmitting}>{passwordForm.formState.isSubmitting ? "Saving…" : "Change password"}</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
