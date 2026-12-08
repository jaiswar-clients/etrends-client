// client/src/components/common/FileField.tsx
"use client";

import * as React from "react";
import Link from "next/link";
import { File as FileIcon, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { displayFileName, getFileUrl } from "@/lib/file-url";

interface FileFieldProps
  extends Omit<React.HTMLAttributes<HTMLElement>, "onChange" | "className" | "children"> {
  value?: string | null;
  disabled?: boolean;
  /** Uploads the chosen file and returns its stored key (undefined on failure). */
  onUpload: (file: File) => Promise<string | undefined>;
  /** Receives the new key, or "" when the file is removed. */
  onChange: (key: string) => void;
  placeholder?: string;
}

/**
 * Remaining props (id, aria-*, data-*, ...) are the ones shadcn's FormControl
 * injects through its Slot; they and the ref go to the element that should
 * take focus: the file input when empty, the root element otherwise.
 */
const FileField = React.forwardRef<HTMLElement, FileFieldProps>(function FileField(
  { value, disabled, onUpload, onChange, placeholder, ...rest },
  ref,
) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const key = await onUpload(file);
    if (key) onChange(key);
  };

  if (!value) {
    if (disabled) {
      return (
        <span ref={ref as React.Ref<HTMLSpanElement>} className="text-sm text-gray-400" {...rest}>
          No document
        </span>
      );
    }
    return (
      <Input
        ref={ref as React.Ref<HTMLInputElement>}
        type="file"
        className="bg-white"
        placeholder={placeholder}
        onChange={pick}
        {...rest}
      />
    );
  }

  const name = displayFileName(value);
  return (
    <div ref={ref as React.Ref<HTMLDivElement>} className="flex flex-wrap items-center gap-2 min-w-0" {...rest}>
      <Link href={getFileUrl(value)} target="_blank" passHref>
        <Button type="button" variant={disabled ? "default" : "outline"} size="sm" className="gap-1">
          <FileIcon className="h-3.5 w-3.5" /> View
        </Button>
      </Link>
      <span className="text-sm text-gray-600 truncate" title={name}>{name}</span>
      {!disabled && (
        <>
          <input ref={inputRef} type="file" className="hidden" onChange={pick} />
          <Button type="button" variant="ghost" size="sm" className="gap-1" onClick={() => inputRef.current?.click()}>
            <Upload className="h-3.5 w-3.5" /> Replace
          </Button>
          <Button type="button" variant="ghost" size="sm" className="gap-1 text-red-600" onClick={() => onChange("")}>
            <X className="h-3.5 w-3.5" /> Remove
          </Button>
        </>
      )}
    </div>
  );
});

export default FileField;
