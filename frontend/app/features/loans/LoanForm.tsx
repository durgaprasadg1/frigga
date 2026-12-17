import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, Input, Modal, Select, Textarea } from "../../components/ui";
import type { Borrower } from "../borrowers/borrowerApi";
import type { Loan, LoanInput } from "./loanApi";

const loanSchema = z.object({
  borrowerId: z.string().min(1, "Choose a borrower"),
  itemName: z.string().trim().min(1, "Enter an item name").max(120),
  category: z.enum(["BOOK", "GADGET", "CLOTHING", "MONEY", "OTHER"]),
  description: z.string().max(1000).optional(),
  lentOn: z.string().min(1, "Choose the date you lent this"),
  dueOn: z.string().min(1, "Choose a due date"),
}).refine((value) => new Date(value.dueOn) >= new Date(value.lentOn), {
  path: ["dueOn"],
  message: "Due date must be on or after the lent date",
});

type FormValues = z.infer<typeof loanSchema>;
const dateInput = (value?: string) => value ? new Date(value).toISOString().slice(0, 10) : "";

export function LoanForm({ loan, borrowers, onClose, onSave }: {
  loan?: Loan;
  borrowers: Borrower[];
  onClose: () => void;
  onSave: (values: LoanInput) => Promise<void>;
}) {
  const borrowerValue = typeof loan?.borrowerId === "object" ? loan.borrowerId._id : loan?.borrowerId;
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(loanSchema),
    defaultValues: {
      borrowerId: borrowerValue ?? "",
      itemName: loan?.itemName ?? "",
      category: loan?.category ?? "BOOK",
      description: loan?.description ?? "",
      lentOn: dateInput(loan?.lentOn),
      dueOn: dateInput(loan?.dueOn),
    },
  });

  return (
    <Modal title={loan ? "Edit loan" : "Add a loan"} onClose={onClose}>
      <form onSubmit={handleSubmit(async (values) => onSave({
        ...values,
        lentOn: new Date(`${values.lentOn}T00:00:00`).toISOString(),
        dueOn: new Date(`${values.dueOn}T00:00:00`).toISOString(),
      }))}>
        <Select id="loan-borrower" label="Borrower" error={errors.borrowerId?.message} {...register("borrowerId")}>
          <option value="">Choose a borrower</option>
          {borrowers.map((borrower) => <option key={borrower._id} value={borrower._id}>{borrower.name}</option>)}
        </Select>
        <Input id="loan-item" label="Item" error={errors.itemName?.message} {...register("itemName")} />
        <Select id="loan-category" label="Category" error={errors.category?.message} {...register("category")}>
          <option value="BOOK">Book</option><option value="GADGET">Gadget</option><option value="CLOTHING">Clothing</option><option value="MONEY">Money</option><option value="OTHER">Other</option>
        </Select>
        <Textarea id="loan-description" label="Description (optional)" error={errors.description?.message} {...register("description")} />
        <div className="form-grid">
          <Input id="loan-lent-on" label="Lent on" type="date" error={errors.lentOn?.message} {...register("lentOn")} />
          <Input id="loan-due-on" label="Due on" type="date" error={errors.dueOn?.message} {...register("dueOn")} />
        </div>
        <div className="button-row">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save loan"}</Button>
        </div>
      </form>
    </Modal>
  );
}
