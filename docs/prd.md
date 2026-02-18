# Product Requirements Document (PRD)

## Informasi Dokumen

| Field        | Value                                         |
| ------------ | --------------------------------------------- |
| Nama Produk  | Khutbah - AI-Powered Islamic Sermon Generator |
| Versi PRD    | 1.0                                           |
| Status       | Draft                                         |
| Author       | Product Team                                  |
| Tanggal      | 18 Februari 2026                              |
| Stakeholders | Product, Engineering, Design                  |

---

## 1. Overview

### 1.1 Ringkasan Eksekutif

**Khutbah** adalah aplikasi AI-powered yang membantu khatib dan pengurus masjid menghasilkan khutbah Jumat dan khutbah Taraweh yang berkualitas dengan referensi langsung dari Al-Quran dan Hadits. Aplikasi ini menggabungkan kemampuan AI chat untuk brainstorming dan generasi konten dengan editor dokumen yang intuitif, memungkinkan user untuk menyempurnakan hasil khutbah sebelum diexport ke format PDF atau DOCX.

### 1.2 Problem Statement

Khatib masjid sering menghadapi kesulitan dalam menyiapkan khutbah yang berkualitas:

- Membutuhkan waktu lama untuk research ayat Al-Quran dan hadits yang relevan
- Kesulitan memastikan akurasi kutipan ayat dan hadits
- Tidak ada tools khusus yang membantu struktur khutbah sesuai sunnah
- Proses editing dan formatting dokumen khutbah manual dan repetitif

**Pain Points:**

- Khatib kesulitan menemukan ayat/hadits yang tepat untuk tema tertentu
- Risiko kesalahan dalam mengutip ayat Al-Quran (yang tidak boleh berubah)
- Waktu yang dihabiskan untuk formatting dokumen khutbah
- Tidak adanya tools yang mengintegrasikan AI dengan sumber Islam yang autentik

---

## 2. Goals & Success Metrics

### 2.1 Business Goals

| Goal                          | Deskripsi                                                                    |
| ----------------------------- | ---------------------------------------------------------------------------- |
| Mempermudah pembuatan khutbah | Mengurangi waktu pembuatan khutbah dari jam menjadi menit                    |
| Menjamin akurasi referensi    | Memastikan semua ayat Quran dan hadits yang dikutip akurat dan terverifikasi |
| Meningkatkan kualitas konten  | Membantu khatib menghasilkan khutbah yang lebih terstruktur dan bermakna     |

### 2.2 Success Metrics (KPIs)

| Metric                   | Target                                      | Cara Mengukur        |
| ------------------------ | ------------------------------------------- | -------------------- |
| Jumlah khutbah generated | 100+ khutbah/bulan di bulan pertama         | Database query       |
| User retention           | 60%+ user aktif setelah 30 hari             | Analytics            |
| Export rate              | 70%+ khutbah di-export ke PDF/DOCX          | Event tracking       |
| Ayat accuracy            | 100% ayat Quran sesuai dengan Quran.com API | Automated validation |

---

## 3. Target Users

### 3.1 User Personas

#### Persona 1: Ustadz Ahmad - Khatib Masjid

| Attribute    | Value                                                           |
| ------------ | --------------------------------------------------------------- |
| Demographics | Pria, 35-50 tahun, Indonesia, Pendidikan agama                  |
| Role         | Khatib tetap di masjid lingkungan                               |
| Goals        | Menyiapkan khutbah berkualitas setiap minggu dengan cepat       |
| Pain Points  | Waktu terbatas, perlu referensi ayat yang akurat                |
| Behaviors    | Saat ini mencari referensi dari buku dan internet secara manual |

#### Persona 2: Ustadz Farhan - Imam Taraweh

| Attribute    | Value                                                  |
| ------------ | ------------------------------------------------------ |
| Demographics | Pria, 25-40 tahun, Indonesia                           |
| Role         | Imam dan khatib selama Ramadhan                        |
| Goals        | Menyiapkan khutbah taraweh yang menarik selama 30 hari |
| Pain Points  | Harus menyiapkan banyak khutbah dalam waktu singkat    |
| Behaviors    | Sering persiapan menit-menit terakhir                  |

#### Persona 3: Pengurus Masjid

| Attribute    | Value                                                       |
| ------------ | ----------------------------------------------------------- |
| Demographics | Pria/Wanita, 30-60 tahun, Indonesia                         |
| Role         | Pengurus takmir masjid                                      |
| Goals        | Membantu khatib dengan administrasi dan dokumentasi khutbah |
| Pain Points  | Koordinasi dengan khatib, arsip khutbah tidak terorganisir  |
| Behaviors    | Mengelola jadwal dan dokumentasi masjid                     |

### 3.2 User Journey

```
1. Login → 2. Pilih/Buat Project → 3. Chat dengan AI → 4. Edit Dokumen → 5. Export → 6. Share ke Org
```

1. **Login**: User login ke akun mereka
2. **Pilih/Buat Project**: User memilih project khutbah yang ada atau membuat baru
3. **Chat dengan AI**: User berdiskusi dengan AI untuk generate khutbah dengan tema/surat tertentu
4. **Edit Dokumen**: User memilih paragraf untuk diedit via AI, atau manual edit di docs section
5. **Export**: User mengunduh dokumen dalam format PDF atau DOCX
6. **Share**: Anggota organisasi yang sama bisa melihat khutbah dalam project

---

## 4. User Stories & Requirements

### 4.1 User Stories

**Prioritas:**

- 🔴 Must Have (P0)
- 🟡 Should Have (P1)
- 🟢 Could Have (P2)
- ⚪ Won't Have (P3)

| ID     | User Story                                                                                                                        | Prioritas |
| ------ | --------------------------------------------------------------------------------------------------------------------------------- | --------- |
| US-001 | Sebagai khatib, saya ingin generate khutbah dengan tema tertentu, sehingga saya tidak perlu brainstorming dari nol                | 🔴        |
| US-002 | Sebagai khatib, saya ingin generate khutbah dari surat dan ayat Al-Quran tertentu, sehingga khutbah saya berbasis Quran           | 🔴        |
| US-003 | Sebagai khatib, saya ingin melihat ayat Al-Quran yang diklik bisa membuka Quran.com, sehingga saya bisa verifikasi kebenaran ayat | 🔴        |
| US-004 | Sebagai khatib, saya ingin memilih antara template khutbah Jumat atau Taraweh, sehingga struktur khutbah sesuai kebutuhan         | 🔴        |
| US-005 | Sebagai khatib, saya ingin memilih paragraf dan mengirim ke chat untuk diedit AI, sehingga editing lebih efisien                  | 🔴        |
| US-006 | Sebagai khatib, saya ingin melihat hasil generate di panel dokumen sebelah chat, sehingga saya bisa langsung review               | 🔴        |
| US-007 | Sebagai khatib, saya ingin export dokumen ke PDF, sehingga bisa dicetak atau dibawa ke masjid                                     | 🔴        |
| US-008 | Sebagai khatib, saya ingin export dokumen ke DOCX, sehingga bisa diedit lebih lanjut di Microsoft Word                            | 🔴        |
| US-009 | Sebagai khatib, saya ingin AI menyertakan hadits yang relevan, sehingga khutbah lebih kaya referensi                              | 🔴        |
| US-010 | Sebagai khatib, saya ingin custom struktur khutbah via chat, sehingga bisa menyesuaikan dengan kebutuhan                          | 🟡        |
| US-011 | Sebagai anggota organisasi, saya ingin melihat khutbah di project yang sama, sehingga bisa berkolaborasi                          | 🟡        |
| US-012 | Sebagai khatib, saya ingin melihat riwayat khutbah yang sudah dibuat, sehingga bisa referensi di kemudian hari                    | 🟢        |

### 4.2 Functional Requirements

| ID     | Requirement                                                                                | Priority | Notes                               |
| ------ | ------------------------------------------------------------------------------------------ | -------- | ----------------------------------- |
| FR-001 | System harus menampilkan chat section di kiri dan docs section di kanan dengan layout flex | 🔴       | Layout split-screen                 |
| FR-002 | System harus menyimpan khutbah yang di-generate ke database                                | 🔴       | Relasi ke project                   |
| FR-003 | System harus mendukung markdown rendering di docs section                                  | 🔴       | Bold, italic, heading, list         |
| FR-004 | System harus mengirim paragraf yang dipilih ke chat sebagai context                        | 🔴       | Seperti Windsurf/Trae IDE           |
| FR-005 | System harus generate link ke Quran.com untuk setiap ayat                                  | 🔴       | Format: quran.com/id/{surah}/{ayat} |
| FR-006 | System harus menyediakan template khutbah Jumat                                            | 🔴       | Khutbah 1 + Khutbah 2 + Doa         |
| FR-007 | System harus menyediakan template khutbah Taraweh                                          | 🔴       | Struktur khusus Taraweh             |
| FR-008 | System harus generate dokumen PDF dari markdown                                            | 🔴       | Export feature                      |
| FR-009 | System harus generate dokumen DOCX dari markdown                                           | 🔴       | Export feature                      |
| FR-010 | System harus memvalidasi user adalah anggota org untuk akses project                       | 🟡       | Access control                      |
| FR-011 | System harus menyimpan histori chat per project                                            | 🔴       | Sudah ada                           |

### 4.3 Non-Functional Requirements

| ID      | Requirement                          | Category    | Target            |
| ------- | ------------------------------------ | ----------- | ----------------- |
| NFR-001 | Response time untuk generate khutbah | Performance | < 30 detik        |
| NFR-002 | Availability                         | Uptime      | 99%               |
| NFR-003 | Authentication                       | Security    | Via Supabase Auth |
| NFR-004 | Data isolation                       | Security    | Per organization  |
| NFR-005 | Concurrent users per org             | Scalability | 10 users          |

---

## 5. Features & Scope

### 5.1 MVP Features (Must Have)

| Feature                   | Deskripsi                                                           | User Stories           |
| ------------------------- | ------------------------------------------------------------------- | ---------------------- |
| **Chat-to-Generate**      | User bisa generate khutbah via chat dengan tema atau surat tertentu | US-001, US-002, US-004 |
| **Docs Section**          | Panel sebelah kanan untuk menampilkan dan mengedit dokumen khutbah  | US-006                 |
| **Paragraph Selection**   | User bisa select paragraf dan kirim ke chat untuk AI edit           | US-005                 |
| **Markdown Editor**       | Editor yang support markdown dengan preview                         | US-006, FR-003         |
| **Quran Reference Links** | Ayat Al-Quran clickable ke Quran.com                                | US-003                 |
| **Hadits Integration**    | AI menyertakan hadits relevan dengan source                         | US-009                 |
| **Template Khutbah**      | Template Jumat dan Taraweh                                          | US-004, FR-006, FR-007 |
| **Export PDF**            | Download dokumen sebagai PDF                                        | US-007                 |
| **Export DOCX**           | Download dokumen sebagai DOCX                                       | US-008                 |
| **Organization Access**   | Khutbah tersimpan per project dalam org                             | US-011, FR-010         |

### 5.2 Future Features (Backlog)

| Feature             | Deskripsi                                | Priority |
| ------------------- | ---------------------------------------- | -------- |
| Custom branding     | Logo dan nama masjid di export           | P2       |
| Share link public   | Share khutbah via public link            | P2       |
| History & Archive   | Daftar semua khutbah yang pernah dibuat  | P2       |
| Print preview       | Preview sebelum print                    | P2       |
| Mobile responsive   | Optimized untuk mobile devices           | P2       |
| Hadits source links | Link ke hadits viewer seperti sunnah.com | P2       |
| Multiple language   | Khutbah dalam Bahasa Arab atau Inggris   | P3       |

### 5.3 Out of Scope

- ❌ Real-time collaboration (multiple users edit bersamaan)
- ❌ Image insertion dalam dokumen
- ❌ Voice-to-text input
- ❌ Public sharing links
- ❌ Custom branding/logo di export
- ❌ Mobile app native

---

## 6. Timeline & Milestones

### 6.1 Phases

| Phase                  | Timeline | Deliverables                                       |
| ---------------------- | -------- | -------------------------------------------------- |
| Phase 1: Foundation    | Week 1-2 | Docs section layout, markdown rendering            |
| Phase 2: Core Features | Week 3-4 | Paragraph selection, chat integration, Quran links |
| Phase 3: Templates     | Week 5   | Khutbah Jumat & Taraweh templates                  |
| Phase 4: Export        | Week 6   | PDF & DOCX export functionality                    |
| Phase 5: Polish        | Week 7   | Testing, bug fixes, optimization                   |

### 6.2 Key Milestones

| Milestone             | Target Date | Status |
| --------------------- | ----------- | ------ |
| PRD Approved          | Week 1      | ⏳     |
| UI Layout Complete    | Week 2      | ⏳     |
| Chat-Docs Integration | Week 4      | ⏳     |
| Export Ready          | Week 6      | ⏳     |
| MVP Ready             | Week 7      | ⏳     |

---

## 7. Dependencies & Risks

### 7.1 Dependencies

| Dependency        | Type     | Owner       | Status                |
| ----------------- | -------- | ----------- | --------------------- |
| Quran.com API     | External | Engineering | Perlu research        |
| Groq AI API       | External | Engineering | ✅ Already integrated |
| Supabase Database | External | Engineering | ✅ Already integrated |
| PDF/DOCX library  | Internal | Engineering | Perlu install         |

### 7.2 Risks & Mitigation

| Risk                                         | Impact | Probability | Mitigation                                        |
| -------------------------------------------- | ------ | ----------- | ------------------------------------------------- |
| Quran.com API rate limit atau tidak tersedia | High   | Medium      | Crawl dan cache data Quran lokal                  |
| AI generate ayat yang tidak akurat           | High   | Low         | Validasi ayat via Quran.com API sebelum tampilkan |
| Export formatting tidak sesuai               | Medium | Medium      | Extensive testing dengan berbagai template        |
| User bingung dengan UI split-screen          | Medium | Low         | Onboarding guide dan tooltips                     |

---

## 8. Technical Considerations (High-Level)

> **Note:** Bagian ini hanya overview. Detail teknis ada di Engineering Specification.

### 8.1 Platform

- [x] Web Application (Next.js 16)
- [ ] Mobile App (tidak untuk MVP)
- [ ] Desktop Application (tidak untuk MVP)

### 8.2 Current Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Project Detail Page (/project/[id])                    │
│  ┌─────────────────┬─────────────────────────────────┐  │
│  │  Chat Section   │  Docs Section (NEW)             │  │
│  │  (75% width)    │  (remaining width)              │  │
│  │                 │                                 │  │
│  │  - Chat history │  - Khutbah document             │  │
│  │  - Input field  │  - Markdown editor              │  │
│  │  - AI response  │  - Export buttons               │  │
│  │                 │  - Paragraph selection          │  │
│  └─────────────────┴─────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 8.3 Data Model

```
Organization
    └── Project (id, org_id, title)
            ├── Chat (id, project_id, role, content, ...)
            └── Document (NEW - id, project_id, content, type, ...)
```

### 8.4 Integration Requirements

- **Quran.com API**: Untuk validasi dan link ayat Al-Quran
- **Groq AI**: Untuk generasi konten khutbah (sudah ada)
- **PDF Library**: Untuk export ke PDF (opsi: jspdf, pdfmake)
- **DOCX Library**: Untuk export ke DOCX (opsi: docx, pizzip)

### 8.5 Constraints

- Budget: Menggunakan API yang sudah ada (Groq, Supabase)
- Technology: Next.js 16, React 19, TypeScript, Tailwind
- Compliance: Data user harus aman dan private per organization

---

## 9. Appendix

### 9.1 References

- [Quran.com API Documentation](https://quran.com/api)
- [Al-Quran Cloud API](https://alquran.cloud/api)
- Existing codebase: `C:\pabrik-startup\khutbah`

### 9.2 Glossary

| Term            | Definition                                                               |
| --------------- | ------------------------------------------------------------------------ |
| Khutbah Jumat   | Ceramah Islam yang disampaikan pada shalat Jumat, terdiri dari 2 khutbah |
| Khutbah Taraweh | Ceramah singkat setelah shalat Taraweh selama bulan Ramadhan             |
| Khatib          | Orang yang menyampaikan khutbah                                          |
| Surah/Surat     | Bab dalam Al-Quran (ada 114 surah)                                       |
| Ayat            | Kalimat dalam Al-Quran                                                   |
| Hadits          | Perkataan, perbuatan, atau ketetapan Nabi Muhammad SAW                   |

### 9.3 Struktur Khutbah Jumat (Reference)

```
KHUTBAH 1:
1. Hamdalah (Alhamdulillah...)
2. Syahadat
3. Shalawat
4. Ayat Al-Quran
5. Isi Khutbah (tema utama)
6. Hadits relevan
7. Nasihat
8. Doa penutup

KHUTBAH 2:
1. Hamdalah
2. Ayat Al-Quran
3. Nasihat lanjutan
4. Doa untuk umat Islam
5. Doa untuk pemimpin dan negara
6. Istighfar
```

### 9.4 Revision History

| Version | Date        | Author       | Changes         |
| ------- | ----------- | ------------ | --------------- |
| 1.0     | 18 Feb 2026 | Product Team | Initial version |

---

## Approval

| Role            | Name | Signature | Date |
| --------------- | ---- | --------- | ---- |
| Product Manager |      |           |      |
| Tech Lead       |      |           |      |
| Stakeholder     |      |           |      |
