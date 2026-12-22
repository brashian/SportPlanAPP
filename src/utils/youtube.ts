// Acepta youtube.com/watch, /shorts, /embed y youtu.be. null si no es un video de YouTube.
export function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url || url.trim() === "") return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([^&\n?#]+)/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=1&rel=0&modestbranding=1` : null;
}
