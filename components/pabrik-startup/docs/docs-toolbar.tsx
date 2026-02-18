"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Download, FileText, FileDown, Loader2, RefreshCw, History, RotateCcw } from "lucide-react";
import axios from "axios";
import { Document, DocumentVersion } from "@/type/interface/document";

interface DocsToolbarProps {
  document: Document | null;
  onSave: () => void;
  isSaving?: boolean;
  onRefresh?: () => void;
  onRollback?: (version: number) => void;
}

export default function DocsToolbar({
  document,
  onSave,
  isSaving = false,
  onRefresh,
  onRollback,
}: DocsToolbarProps) {
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [rollbackDialog, setRollbackDialog] = useState<{
    open: boolean;
    version: number | null;
  }>({ open: false, version: null });
  const [rollingBack, setRollingBack] = useState(false);

  const paragraphCount = document?.content && Array.isArray(document.content)
    ? document.content.length
    : 0;

  const handleExportPdf = async () => {
    if (!document) return;

    setExportingPdf(true);
    try {
      const response = await axios.post(
        "/api/export/pdf",
        { document_id: document.id },
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(response.data);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = `${document.title || "khutbah"}.pdf`;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export PDF:", error);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportDocx = async () => {
    if (!document) return;

    setExportingDocx(true);
    try {
      const response = await axios.post(
        "/api/export/docx",
        { document_id: document.id },
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(response.data);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = `${document.title || "khutbah"}.docx`;
      window.document.body.appendChild(link);
      link.click();
      window.document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to export DOCX:", error);
    } finally {
      setExportingDocx(false);
    }
  };

  const handleOpenVersions = async () => {
    if (!document) return;

    setVersionsOpen(true);
    setLoadingVersions(true);

    try {
      const response = await axios.get(`/api/document/${document.id}/versions`);
      if (response.data.success) {
        setVersions(response.data.data);
      }
    } catch (error) {
      console.error("Failed to load versions:", error);
    } finally {
      setLoadingVersions(false);
    }
  };

  const handleRollbackClick = (version: number) => {
    setRollbackDialog({ open: true, version });
  };

  const handleRollbackConfirm = async () => {
    if (!document || !rollbackDialog.version) return;

    setRollingBack(true);
    try {
      await axios.post(`/api/document/${document.id}/rollback`, {
        version: rollbackDialog.version,
      });

      setRollbackDialog({ open: false, version: null });
      setVersionsOpen(false);

      if (onRollback) {
        onRollback(rollbackDialog.version);
      }
      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error("Failed to rollback:", error);
    } finally {
      setRollingBack(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium truncate max-w-[200px]">
            {document?.title || "Dokumen Khutbah"}
          </span>
          {paragraphCount > 0 && (
            <span className="text-xs bg-muted px-2 py-0.5 rounded">
              {paragraphCount} paragraf
            </span>
          )}
          {document?.version && (
            <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-2 py-0.5 rounded">
              v{document.version}
            </span>
          )}
          {document?.template && (
            <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded capitalize">
              {document.template}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {/* Version History Button */}
          {document && (
            <Sheet open={versionsOpen} onOpenChange={setVersionsOpen}>
              <SheetTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleOpenVersions}
                  className="gap-1"
                >
                  <History className="h-4 w-4" />
                  <span className="hidden sm:inline">Riwayat</span>
                </Button>
              </SheetTrigger>
              <SheetContent>
                <SheetHeader>
                  <SheetTitle>Riwayat Versi</SheetTitle>
                  <SheetDescription>
                    Lihat dan kembalikan ke versi sebelumnya
                  </SheetDescription>
                </SheetHeader>
                <div className="mt-4 space-y-2">
                  {loadingVersions ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : versions.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      Belum ada riwayat versi
                    </p>
                  ) : (
                    versions.map((v) => (
                      <div
                        key={v.id}
                        className={`p-3 rounded-lg border ${
                          v.version === document?.version
                            ? "bg-primary/5 border-primary/30"
                            : "hover:bg-muted/50"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">Versi {v.version}</span>
                              {v.version === document?.version && (
                                <span className="text-xs bg-primary text-primary-foreground px-1.5 py-0.5 rounded">
                                  Saat Ini
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {v.change_summary || "Tidak ada deskripsi"}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {formatDate(v.created_at)}
                            </p>
                          </div>
                          {v.version !== document?.version && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleRollbackClick(v.version)}
                            >
                              <RotateCcw className="h-3 w-3 mr-1" />
                              Kembalikan
                            </Button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </SheetContent>
            </Sheet>
          )}

          {onRefresh && (
            <Button
              size="sm"
              variant="ghost"
              onClick={onRefresh}
              className="gap-1"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                disabled={!document || exportingPdf || exportingDocx}
                className="gap-1"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">Export</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={handleExportPdf}
                disabled={exportingPdf}
                className="gap-2"
              >
                {exportingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileDown className="h-4 w-4" />
                )}
                Export PDF
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleExportDocx}
                disabled={exportingDocx}
                className="gap-2"
              >
                {exportingDocx ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileDown className="h-4 w-4" />
                )}
                Export DOCX
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Rollback Confirmation Dialog */}
      <Dialog
        open={rollbackDialog.open}
        onOpenChange={(open) => setRollbackDialog({ open, version: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kembalikan ke Versi {rollbackDialog.version}?</DialogTitle>
            <DialogDescription>
              Dokumen akan dikembalikan ke kondisi versi {rollbackDialog.version}.
              Perubahan ini akan membuat versi baru dengan konten dari versi tersebut.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRollbackDialog({ open: false, version: null })}
            >
              Batal
            </Button>
            <Button onClick={handleRollbackConfirm} disabled={rollingBack}>
              {rollingBack && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Kembalikan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
