import type { ComponentProps, ReactNode } from "react";

import { type Control, Controller, type FieldValues, type Path } from "react-hook-form";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type Props<T extends FieldValues> = Omit<ComponentProps<typeof Input>, "name"> & {
  control: Control<T>;
  name: Path<T>;
  label: string;
  action?: ReactNode;
  hint?: string;
};

export function TextField<T extends FieldValues>({ control, name, label, action, hint, ...input }: Props<T>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field className="gap-1.5" data-invalid={fieldState.invalid}>
          <div className="flex items-center justify-between">
            <FieldLabel htmlFor={name}>{label}</FieldLabel>
            {action}
          </div>
          <Input {...input} {...field} id={name} aria-invalid={fieldState.invalid} />
          {hint && !fieldState.invalid && <FieldDescription className="text-xs">{hint}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}
