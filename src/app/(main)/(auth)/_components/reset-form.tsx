"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { authErrorMessage, resetPassword } from "@/lib/firebase/session";

import { TextField } from "./text-field";

const schema = z.object({ email: z.email({ message: "Please enter a valid email address." }) });

export function ResetForm() {
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: "" } });

  const onSubmit = form.handleSubmit(async ({ email }) => {
    try {
      await resetPassword(email);
      toast.success("If an account exists for that email, a reset link is on its way.");
    } catch (error) {
      toast.error(authErrorMessage(error));
    }
  });

  return (
    <form noValidate onSubmit={onSubmit}>
      <FieldGroup className="gap-4">
        <TextField control={form.control} name="email" label="Email address" type="email" autoComplete="email" />
        <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>
          Send reset link
        </Button>
      </FieldGroup>
    </form>
  );
}
