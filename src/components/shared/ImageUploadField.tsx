"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSafeImageSrc } from "@/lib/utils";
import { ApiClientError, uploadsApi } from "@/services/api";

interface ImageUploadFieldProps {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  placeholder?: string;
  disabled?: boolean;
}

export function ImageUploadField({
  value,
  onChange,
  folder = "general",
  placeholder = "Paste an image URL or upload via Cloudinary",
  disabled = false,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPEG, PNG, or WebP images are supported");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image file must be 5 MB or smaller");
      return;
    }

    setUploading(true);
    try {
      const res = await uploadsApi.uploadImage(file, folder);
      onChange(res.data.url);
      toast.success("Image uploaded to Cloudinary");
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Image upload failed. You can also paste an image URL.";
      toast.error(message);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled || uploading}
          className="flex-1"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleFileSelect}
        />
        <Button
          type="button"
          variant="outline"
          disabled={disabled || uploading}
          onClick={() => inputRef.current?.click()}
          className="shrink-0"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              Upload Image
            </>
          )}
        </Button>
      </div>

      {value ? (
        <div className="relative flex items-center gap-3 rounded-xl border border-border bg-secondary/50 p-2">
          <img
            src={getSafeImageSrc(value)}
            alt="Preview"
            className="h-14 w-20 rounded-lg object-cover border border-border"
          />
          <span className="truncate text-xs text-muted-foreground flex-1">
            {value}
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ImagePlus className="h-3.5 w-3.5" />
          <span>Supports Cloudinary upload (JPG/PNG/WebP up to 5 MB) or direct URL.</span>
        </div>
      )}
    </div>
  );
}
