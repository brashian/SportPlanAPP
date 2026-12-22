import { ExternalLink, X } from "lucide-react";
import ModalShell from "../../shared/ModalShell";
import { getYouTubeEmbedUrl } from "../../../utils/youtube";
import type { GlossaryPick } from "../../../types/glossary";

export default function VideoModal({ video, onClose }: { video: GlossaryPick; onClose: () => void }) {
  const embedUrl = getYouTubeEmbedUrl(video.videoUrl);
  return (
    <ModalShell onClose={onClose} labelledBy="glossary-video-title" panelClassName="max-w-2xl p-5" zIndexClassName="z-[120]">
      {(close) => (
        <>
          <div className="flex justify-between items-center gap-4 mb-4">
            <h2 id="glossary-video-title" className="font-display font-bold text-xl text-[var(--mist-100)]">{video.name}</h2>
            <button type="button" onClick={close} aria-label="Cerrar video" className="p-2 bg-[var(--ink-800)] hover:bg-[var(--line-800)] rounded-full text-[var(--mist-100)]"><X size={18} /></button>
          </div>
          {embedUrl && (
            <iframe src={embedUrl} title={`Video de ${video.name}`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="w-full aspect-video rounded-xl bg-black" />
          )}
          <a href={video.videoUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[var(--signal-500)] hover:underline">
            <ExternalLink size={16} /> {embedUrl ? "Abrir en YouTube" : "Abrir el video"}
          </a>
        </>
      )}
    </ModalShell>
  );
}
