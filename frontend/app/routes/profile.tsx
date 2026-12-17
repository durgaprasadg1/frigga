import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Button, Card, Input, PageHeader } from "../components/ui";
import { useAuth } from "../features/auth/AuthProvider";
import { changePasswordRequest, updateNameRequest } from "../features/auth/authApi";
import {
  changePasswordSchema,
  updateNameSchema,
  type ChangePasswordInput,
  type UpdateNameInput,
} from "../features/auth/schemas";
import { notify } from "../lib/notify";

export default function ProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const nameForm = useForm<UpdateNameInput>({
    resolver: zodResolver(updateNameSchema),
    defaultValues: { name: user?.name ?? "" },
  });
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
          <form onSubmit={nameForm.handleSubmit(({ name }) => updateName.mutate(name))}>
            <Input id="profile-name" label="Name" autoComplete="name" error={nameForm.formState.errors.name?.message} {...nameForm.register("name")} />
            <Button type="submit" disabled={updateName.isPending}>{updateName.isPending ? "Saving…" : "Save changes"}</Button>
          </form>
        </Card>
        <Card>
          <h2>Change password</h2>
          <form onSubmit={passwordForm.handleSubmit((values) => updatePassword.mutate(values))}>
            <Input id="current-password" label="Current password" type="password" autoComplete="current-password" error={passwordForm.formState.errors.currentPassword?.message} {...passwordForm.register("currentPassword")} />
            <Input id="new-password" label="New password" type="password" autoComplete="new-password" error={passwordForm.formState.errors.newPassword?.message} {...passwordForm.register("newPassword")} />
            <Button type="submit" disabled={updatePassword.isPending}>{updatePassword.isPending ? "Saving…" : "Change password"}</Button>
          </form>
        </Card>
      </div>
    </>
  );
}
