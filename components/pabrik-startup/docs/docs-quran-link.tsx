"use client";

interface DocsQuranLinkProps {
  surah: string | number;
  ayat: string | number;
  children: React.ReactNode;
}

export default function DocsQuranLink({
  surah,
  ayat,
  children,
}: DocsQuranLinkProps) {
  const handleClick = () => {
    // Open in new tab to quran.com
    const url = `https://quran.com/id/${surah}/${ayat}`;
    window.open(url, "_blank");
  };

  return (
    <button
      onClick={handleClick}
      className="text-primary hover:underline cursor-pointer bg-primary/10 px-1.5 py-0.5 rounded text-sm"
      title={`Buka QS. ${surah}:${ayat} di Quran.com`}
    >
      {children}
    </button>
  );
}
