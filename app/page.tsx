import ChatInput from "@/components/pabrik-startup/chat/chat-input";
import PabrikStartupChip from "@/components/pabrik-startup/marketing/chip";
import { Item, ItemDescription, ItemTitle } from "@/components/ui/item";
import { BookOpen } from "lucide-react";

export default function Home() {
  return (
    <Item className="flex flex-col justify-center items-center text-center p-2 h-full max-w-5xl mx-auto">
      <PabrikStartupChip />

      <ItemTitle className="text-4xl md:text-6xl font-bold">
        Generator Khutbah dengan AI
      </ItemTitle>

      <ItemDescription className="text-lg md:text-xl max-w-2xl">
        Buat khutbah Jumat dan Taraweh dengan referensi Al-Quran yang akurat.
        Cukup input tema, dan AI akan menyusun khutbah lengkap untuk Anda.
      </ItemDescription>

      <ChatInput />
    </Item>
  );
}
