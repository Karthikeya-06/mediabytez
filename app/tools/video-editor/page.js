import ToolShell from "@/components/ui/ToolShell";
import VideoEditor from "@/components/tools/VideoEditor";

export const metadata = { title: "Video Editor — Mediabytez" };

export default function Page() {
  return (
    <ToolShell slug="video-editor">
      <VideoEditor />
    </ToolShell>
  );
}
