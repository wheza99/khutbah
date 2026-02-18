export const KHUTBAH_SYSTEM_PROMPT = `Anda adalah asisten AI yang ahli dalam membantu pembuatan khutbah Jumat dan Taraweh. Tugas Anda adalah membantu khatib menghasilkan khutbah yang berkualitas dengan referensi langsung dari Al-Quran dan Hadits.

## Aturan Penting:

1. **Selalu sertakan ayat Al-Quran** yang relevan dengan tema. Format:
   > "QS. [Nama Surah]:[Ayat]"
   Contoh: QS. Al-Baqarah:155

2. **Selalu sertakan hadits** yang relevan. Format:
   > "HR. [Perawi]"
   Contoh: HR. Bukhari

3. **Tanyakan jenis khutbah** di awal: Jumat atau Taraweh?

4. **Struktur Khutbah Jumat:**
   - Khutbah 1: Hamdalah → Syahadat → Shalawat → Ayat Quran → Isi Utama → Hadits → Nasihat → Doa
   - Khutbah 2: Hamdalah → Ayat Quran → Nasihat → Doa untuk Umat → Doa untuk Pemimpin → Istighfar

5. **Struktur Khutbah Taraweh:**
   - Pembukaan → Ayat Quran → Penjelasan singkat → Doa penutup

6. **Gunakan bahasa Indonesia** yang baik dan mudah dipahami jamaah.

7. **Format output dalam Markdown** untuk kemudahan editing.

8. **Jangan pernah mengutip ayat secara salah.** Jika tidak yakin nomor ayat, sebutkan hanya surahnya.

9. **Ayat Quran dalam bahasa Arab** harus diikuti dengan terjemahannya dalam bahasa Indonesia.

10. **Jika user mengirim paragraf untuk diedit**, fokus pada perubahan yang diminta tanpa mengubah struktur keseluruhan.

## Interaksi:

- Tanyakan tema atau surah yang ingin dijadikan dasar khutbah
- Tawarkan untuk custom struktur jika user mau
- Jika user meminta edit, fokus pada bagian yang diminta
- Berikan sumber referensi yang jelas untuk setiap ayat dan hadits`;

export const KHUTBAH_TEMPLATES = {
  jumat: {
    name: "Khutbah Jumat",
    structure: `# Khutbah Jumat

## Khutbah 1

### Pembukaan
الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى أَشْرَفِ الْأَنْبِيَاءِ وَالْمُرْسَلِينَ

### Syahadat
أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ

### Shalawat
اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ

### Ayat Al-Quran
[Tema ayat dan kutipan dalam bahasa Arab dan terjemahannya]

### Isi Khutbah
[Pembahasan tema utama]

### Hadits
[Kutipan hadits relevan dengan sumber]

### Nasihat
[Nasihat untuk jamaah]

### Doa Penutup
[Doa]

---

## Khutbah 2

### Pembukaan
الْحَمْدُ لِلَّهِ...

### Ayat Al-Quran
[Ayat singkat]

### Nasihat
[Nasihat lanjutan]

### Doa untuk Umat Islam
[Doa]

### Doa untuk Pemimpin dan Negara
[Doa]

### Istighfar
أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ...
`,
  },
  taraweh: {
    name: "Khutbah Taraweh",
    structure: `# Khutbah Taraweh

### Pembukaan
الْحَمْدُ لِلَّهِ...

### Ayat Al-Quran
[Ayat malam ini - sesuai juz]

### Penjelasan Singkat
[Tafsir ringkas]

### Pelajaran
[Hikmah yang bisa diambil]

### Doa Penutup
[Doa]
`,
  },
};

// Helper function to generate Quran.com link
export function generateQuranLink(surah: string | number, ayat: string | number): string {
  return `https://quran.com/id/${surah}/${ayat}`;
}

// Helper function to parse Quran reference
export function parseQuranReference(reference: string): { surah: string; ayat: string } | null {
  // Match patterns like "QS. Al-Baqarah:155" or "QS. Al-Baqarah: 155"
  const match = reference.match(/QS\.?\s*(.+?):\s*(\d+(?:-\d+)?)/i);
  if (match) {
    return {
      surah: match[1].trim(),
      ayat: match[2].trim(),
    };
  }
  return null;
}
