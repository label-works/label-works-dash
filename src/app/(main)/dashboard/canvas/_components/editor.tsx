"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Canvas } from "fabric";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  BUILT_IN_TEMPLATES,
  loadSavedTemplates,
  storeSavedTemplates,
  type Template,
  type TemplateItem,
} from "@/lib/templates";

const PRINT_SCALE = 300 / 96;
const ORIGIN = { originX: "left", originY: "top" } as const;

async function addItem(canvas: Canvas, item: TemplateItem) {
  const { Rect, Textbox } = await import("fabric");
  const object =
    item.type === "box"
      ? new Rect({
          ...ORIGIN,
          left: item.left,
          top: item.top,
          width: item.width,
          height: item.height,
          fill: "transparent",
          stroke: "#000",
          strokeWidth: 2,
          strokeUniform: true,
        })
      : new Textbox(item.text ?? "", {
          ...ORIGIN,
          left: item.left,
          top: item.top,
          width: item.width,
          fontSize: item.size ?? 14,
          fontWeight: item.bold ? "bold" : "normal",
          textAlign: item.center ? "center" : "left",
          fontFamily: "Arial",
          fill: "#000",
        });
  canvas.add(object);
  return object;
}

export function Editor({ templateId }: { templateId?: string }) {
  const element = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<Canvas | null>(null);
  const [template, setTemplate] = useState<Template | null>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    const found = [...loadSavedTemplates(), ...BUILT_IN_TEMPLATES].find((item) => item.id === templateId);
    const next = found ?? BUILT_IN_TEMPLATES[0];
    setTemplate(found ? next : { ...next, items: [] });
    setName(found ? next.name : "Untitled design");
  }, [templateId]);

  useEffect(() => {
    if (!template || !element.current) return;
    let cancelled = false;
    let canvas: Canvas | undefined;
    void (async () => {
      const { Canvas } = await import("fabric");
      if (cancelled || !element.current) return;
      canvas = new Canvas(element.current, { width: template.width, height: template.height, backgroundColor: "#fff" });
      canvasRef.current = canvas;
      if (template.data) await canvas.loadFromJSON(template.data);
      else for (const item of template.items ?? []) await addItem(canvas, item);
      canvas.requestRenderAll();
    })();
    return () => {
      cancelled = true;
      canvasRef.current = null;
      canvas?.dispose();
    };
  }, [template]);

  const add = useCallback(async (item: TemplateItem) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setActiveObject(await addItem(canvas, item));
    canvas.requestRenderAll();
  }, []);

  async function addImage(file?: File) {
    const canvas = canvasRef.current;
    if (!canvas || !file) return;
    const url = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
    const { FabricImage } = await import("fabric");
    const image = await FabricImage.fromURL(url);
    image.set({ ...ORIGIN, left: 20, top: 20 });
    image.scaleToWidth(Math.min(160, canvas.width - 40));
    canvas.add(image);
    canvas.setActiveObject(image);
  }

  function removeSelected() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.remove(...canvas.getActiveObjects());
    canvas.discardActiveObject();
    canvas.requestRenderAll();
  }

  function changeSize(id: string) {
    const size = BUILT_IN_TEMPLATES.find((item) => item.id === id);
    if (size) setTemplate({ ...size, items: [] });
  }

  function save() {
    const canvas = canvasRef.current;
    if (!canvas || !template) return;
    // Saving a built-in creates a copy; saving your own design updates it.
    const id = template.data ? template.id : crypto.randomUUID();
    const design: Template = {
      ...template,
      id,
      name: name.trim() || "Untitled design",
      items: undefined,
      data: canvas.toObject(),
    };
    try {
      storeSavedTemplates([design, ...loadSavedTemplates().filter((item) => item.id !== id)]);
      setTemplate(design);
      toast.success("Saved in this browser.");
    } catch {
      toast.error("Could not save. The images may be too large.");
    }
  }

  const exportImage = () => canvasRef.current?.toDataURL({ format: "png", multiplier: PRINT_SCALE });

  function download() {
    const url = exportImage();
    if (!url) return;
    const link = document.createElement("a");
    link.href = url;
    link.download = `${name || "design"}.png`;
    link.click();
  }

  function print() {
    const url = exportImage();
    if (!url || !template) return;
    const frame = document.createElement("iframe");
    frame.style.display = "none";
    const size = `${template.width / 96}in ${template.height / 96}in`;
    frame.srcdoc = `<style>@page{size:${size};margin:0}body{margin:0}img{width:100%;display:block}</style><img src="${url}">`;
    frame.onload = () => {
      frame.contentWindow?.addEventListener("afterprint", () => frame.remove());
      frame.contentWindow?.print();
    };
    document.body.append(frame);
  }

  const sizeId = BUILT_IN_TEMPLATES.find(
    (item) => item.width === template?.width && item.height === template?.height,
  )?.id;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-medium tracking-tight">Canvas</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled>
            Connect Canva (coming soon)
          </Button>
          <Button variant="secondary" onClick={download}>
            Download PNG
          </Button>
          <Button variant="secondary" onClick={print}>
            Print
          </Button>
          <Button onClick={save}>Save template</Button>
        </div>
      </div>
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2">
          <Input aria-label="Design name" className="w-56" value={name} onChange={(e) => setName(e.target.value)} />
          <NativeSelect
            aria-label="Size (changing it starts a blank design)"
            value={sizeId ?? ""}
            onChange={(e) => changeSize(e.target.value)}
          >
            {BUILT_IN_TEMPLATES.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {item.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button
            variant="outline"
            onClick={() => add({ type: "text", left: 30, top: 30, width: 200, text: "Your text", size: 20 })}
          >
            Add text
          </Button>
          <Button variant="outline" onClick={() => add({ type: "box", left: 30, top: 30, width: 140, height: 80 })}>
            Add box
          </Button>
          <Button variant="outline" asChild>
            <label>
              Add image
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={(e) => {
                  void addImage(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </Button>
          <Button variant="ghost" onClick={removeSelected}>
            Delete selected
          </Button>
        </CardContent>
      </Card>
      <div className="bg-muted flex justify-center overflow-auto rounded-xl border p-6">
        <div className="h-fit shadow-lg">
          <canvas ref={element} />
        </div>
      </div>
    </div>
  );
}
