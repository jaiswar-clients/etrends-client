// client/src/components/common/FileField.tsx
"use client";

import { useRef } from "react";
import Link from "next/link";
import { File as FileIcon, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getFileUrl } from "@/lib/file-url";

/** Name shown to users: the part after the "<uuid>___" upload prefix. */
export const displayFileName = (value?: string | null): string => {
  if (!value) return "";
  const last = value.split("/").pop() || "";
  let name = last;
  try {
    name = decodeURIComponent(last);
  } catch {
    // keep the raw name
  }
  const parts = name.split("___");
  return parts.length > 1 ? parts.slice(1).join("___") : name;
};

interface FileFieldProps {
  value?: string | null;
  disabled?: boolean;
  /** Uploads the chosen file and returns its stored key (undefined on failure). */
  onUpload: (file: File) => Promise<string | undefined>;
  /** Receives the new key, or "" when the file is removed. */
  onChange: (key: string) => void;
  placeholder?: string;
}

export default function FileField({ value, disabled, onUpload, onChange, placeholder }: FileFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const key = await onUpload(file);
    if (key) onChange(key);
  };

  if (!value) {
    if (disabled) return <span className="text-sm text-gray-400">No document</span>;
    return <Input type="file" className="bg-white" placeholder={placeholder} onChange={pick} />;
  }

  const name = displayFileName(value);
  return (
    <div className="flex items-center gap-2 min-w-0">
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
}
