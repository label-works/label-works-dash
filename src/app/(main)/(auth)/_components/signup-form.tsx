"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { authErrorMessage, registerWithEmail } from "@/lib/firebase/session";
import { normalizePhone } from "@/lib/phone";

import { TextField } from "./text-field";

const schema = z.object({
  email: z.email({ message: "Please enter a valid email address." }),
  password: z
    .string()
    .min(8, { message: "Use at least 8 characters." })
    .regex(/(?=.*[a-z])(?=.*\d)/, { message: "Include a lowercase letter and a number." }),
  name: z.string().trim().min(2, { message: "Please enter your name." }).max(60),
  phone: z.string().refine((value) => normalizePhone(value) !== null, "Enter a valid number, e.g. 03001234567."),
});

export function SignupForm() {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", name: "", phone: "" },
  });

  const onSubmit = form.handleSubmit(async ({ name, email, password, phone }) => {
    try {
      await registerWithEmail(name, email, password, phone);
    } catch (error) {
      toast.error(authErrorMessage(error));
    }
  });

  return (
    <form noValidate onSubmit={onSubmit}>
      <FieldGroup className="gap-4">
        <TextField control={form.control} name="email" label="Email" type="email" autoComplete="email" />
        <TextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters, with a number and a lowercase letter."
        />
        <TextField control={form.control} name="name" label="Name" autoComplete="name" />
        <TextField
          control={form.control}
          name="phone"
          label="WhatsApp number"
          type="tel"
          autoComplete="tel"
          placeholder="03001234567"
          hint="Your verification code will be sent here."
        />
        <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </FieldGroup>
    </form>
  );
}
