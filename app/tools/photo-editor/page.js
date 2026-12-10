import ToolShell from "@/components/ui/ToolShell";
import PhotoEditor from "@/components/tools/PhotoEditor";

export default function Page() {
  return (
    <ToolShell slug="photo-editor">
      <PhotoEditor />
    </ToolShell>
  );
}
