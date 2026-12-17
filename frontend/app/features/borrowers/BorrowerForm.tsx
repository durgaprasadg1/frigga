import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Borrower } from "./borrowerApi";
import { Button, Input, Modal, Textarea } from "../../components/ui";

const borrowerSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(100),
  phone: z.string().trim().max(30, "Phone must be at most 30 characters"),
  email: z.union([z.literal(""), z.string().trim().email("Enter a valid email").max(254)]),
  notes: z.string().trim().max(1000, "Notes must be at most 1000 characters"),
});

export type BorrowerFormValues = z.infer<typeof borrowerSchema>;

export function BorrowerForm({ borrower, onClose, onSave }: {
  borrower?: Borrower;
  onClose: () => void;
  onSave: (values: BorrowerFormValues) => Promise<void>;
}) {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<BorrowerFormValues>({
    resolver: zodResolver(borrowerSchema),
    defaultValues: {
      name: borrower?.name ?? "",
      phone: borrower?.phone ?? "",
      email: borrower?.email ?? "",
      notes: borrower?.notes ?? "",
    },
  });

  return (
    <Modal title={borrower ? "Edit borrower" : "Add borrower"} onClose={onClose}>
      <form onSubmit={handleSubmit(onSave)}>
        <Input id="borrower-name" label="Name" autoComplete="name" error={errors.name?.message} {...register("name")} />
        <Input id="borrower-phone" label="Phone (optional)" type="tel" autoComplete="tel" error={errors.phone?.message} {...register("phone")} />
        <Input id="borrower-email" label="Email (optional)" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Textarea id="borrower-notes" label="Notes (optional)" error={errors.notes?.message} {...register("notes")} />
        <div className="button-row">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save borrower"}</Button>
        </div>
      </form>
    </Modal>
  );
}
