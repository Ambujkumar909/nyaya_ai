import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion } from "framer-motion";
import { Upload, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onFile: (file: File) => void;
  maxSizeMb?: number;
}

export function UploadDropzone({ onFile, maxSizeMb = 200 }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const onDrop = useCallback(
    (accepted: File[]) => {
      const f = accepted[0];
      if (f) {
        setFile(f);
        onFile(f);
      }
    },
    [onFile],
  );
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"], "application/vnd.ms-excel": [".csv"] },
    maxSize: maxSizeMb * 1024 * 1024,
    multiple: false,
  });

  return (
    <motion.div
      {...(getRootProps() as Record<string, unknown>)}
      whileHover={{ scale: 1.005 }}
      className={cn(
        "group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-12 cursor-pointer transition-colors",
        "dot-pattern",
        isDragActive ? "border-primary bg-primary/5" : "border-border-strong hover:border-primary/60",
      )}
    >
      <input {...getInputProps()} />
      <div className="relative">
        <div className="absolute inset-0 animate-pulse-ring rounded-full" />
        <div className="relative grid h-16 w-16 place-items-center rounded-full bg-saffron-dawn text-primary-fg">
          {file ? <FileText className="h-7 w-7" /> : <Upload className="h-7 w-7" />}
        </div>
      </div>
      <div className="mt-6 text-center">
        {file ? (
          <>
            <div className="font-medium text-fg">{file.name}</div>
            <div className="text-sm text-fg-muted">{(file.size / 1024 / 1024).toFixed(2)} MB · click to replace</div>
          </>
        ) : (
          <>
            <div className="font-display text-xl italic text-fg">Drop your CSV here</div>
            <div className="mt-1 text-sm text-fg-muted">or click to browse · up to {maxSizeMb} MB</div>
          </>
        )}
      </div>
    </motion.div>
  );
}
