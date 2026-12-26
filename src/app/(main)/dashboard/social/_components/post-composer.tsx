"use client";

import { type FormEvent, useState } from "react";

import { ImageIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const PLATFORMS = ["Facebook", "Instagram"];

export function PostComposer() {
  const [platforms, setPlatforms] = useState(PLATFORMS);
  const [message, setMessage] = useState("");
  const [image, setImage] = useState("");
  const [schedule, setSchedule] = useState("");
  const needsImage = platforms.includes("Instagram") && !image;

  // The preview stays in the browser; nothing is uploaded until publishing is connected.
  function pickImage(file?: File) {
    if (image) URL.revokeObjectURL(image);
    setImage(file ? URL.createObjectURL(file) : "");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    toast.info("Publishing is not connected yet. Nothing was posted.");
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <Card>
        <CardHeader>
          <CardTitle>New post</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit}>
            <FieldGroup className="gap-4">
              <div className="flex gap-6">
                {PLATFORMS.map((name) => (
                  <Field key={name} orientation="horizontal" className="w-auto">
                    <Checkbox
                      id={name}
                      checked={platforms.includes(name)}
                      onCheckedChange={(checked) =>
                        setPlatforms((current) => (checked ? [...current, name] : current.filter((p) => p !== name)))
                      }
                    />
                    <FieldLabel htmlFor={name}>{name}</FieldLabel>
                  </Field>
                ))}
              </div>
              <Field>
                <FieldLabel htmlFor="message">Caption</FieldLabel>
                <Textarea
                  id="message"
                  rows={6}
                  maxLength={2200}
                  placeholder="Write your post…"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <FieldDescription className="text-right text-xs">{message.length} / 2200</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="image">Image</FieldLabel>
                <Input id="image" type="file" accept="image/*" onChange={(e) => pickImage(e.target.files?.[0])} />
                {needsImage && <FieldDescription className="text-xs">Instagram posts need an image.</FieldDescription>}
              </Field>
              <Field>
                <FieldLabel htmlFor="schedule">Schedule (optional)</FieldLabel>
                <Input
                  id="schedule"
                  type="datetime-local"
                  value={schedule}
                  onChange={(e) => setSchedule(e.target.value)}
                />
              </Field>
              <Button type="submit" disabled={!platforms.length || needsImage || !(message.trim() || image)}>
                {schedule ? "Schedule post" : "Publish now"}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Preview</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-muted-foreground text-xs">{platforms.join(" · ") || "No platform selected"}</p>
          <div className="bg-muted flex aspect-square items-center justify-center overflow-hidden rounded-lg">
            {image ? (
              // biome-ignore lint/performance/noImgElement: local blob preview
              <img src={image} alt="Selected for this post" className="size-full object-cover" />
            ) : (
              <ImageIcon className="text-muted-foreground size-10" />
            )}
          </div>
          <p className="text-sm break-words whitespace-pre-wrap">{message || "Your caption appears here."}</p>
        </CardContent>
      </Card>
    </div>
  );
}
