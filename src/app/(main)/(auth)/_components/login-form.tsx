"use client";

import Link from "next/link";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { authErrorMessage, loginWithEmail } from "@/lib/firebase/session";

import { TextField } from "./text-field";

const schema = z.object({
  email: z.email({ message: "Please enter a valid email address." }),
  password: z.string().min(1, { message: "Please enter your password." }),
});

export function LoginForm() {
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = form.handleSubmit(async ({ email, password }) => {
    try {
      await loginWithEmail(email, password);
    } catch (error) {
      toast.error(authErrorMessage(error));
    }
  });

  return (
    <form noValidate onSubmit={onSubmit}>
      <FieldGroup className="gap-4">
        <TextField control={form.control} name="email" label="Email address" type="email" autoComplete="email" />
        <TextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          action={
            <Link href="/forgot-password" className="text-xs underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          }
        />
        <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
        </Button>
      </FieldGroup>
    </form>
  );
}
