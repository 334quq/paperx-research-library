import { BookOpen, CalendarRange, FilePlus2, Search, Trash2, Upload, Zap } from 'lucide-react';
import { type DragEvent, useEffect, useMemo, useRef, useState } from 'react';

import {
  formatUploadMessage,
  isDuplicateUploadError,
} from '@/components/LeftSideBar/upload-results';
import { deletePaper, listPapers, type Paper, uploadPaper } from '@/services/papers';

type Props = {
  selectedPaperId: string | null;
  onSelectPaper: (id: string | null) => void;
};

const EmptyState = () => (
  <div className="flex flex-col items-center gap-2 py-4">
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="20" cy="20" r="13" fill="white" stroke="#383838" strokeWidth="2" />
      <line
        x1="29"
        y1="29"
        x2="42"
        y2="42"
        stroke="#383838"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="16" cy="19" r="2.5" fill="#383838" />
      <circle cx="24" cy="19" r="2.5" fill="#383838" />
      <path
        d="M16 25 Q20 22 24 25"
        stroke="#383838"
        strokeWidth="1.5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
    <div className="text-[9px] uppercase tracking-widest text-[#a09890] text-center">
      No papers found
    </div>
  </div>
);

const LeftSideBar = ({ selectedPaperId, onSelectPaper }: Props) => {
  const [query, setQuery] = useState('');
  const [yearFrom, setYearFrom] = useState<string>('');
  const [yearTo, setYearTo] = useState<string>('');
  const [files, setFiles] = useState<File[]>([]);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [items, setItems] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteMsg, setDeleteMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filters = useMemo(
    () => ({ query, yearFrom, yearTo, reloadTick }),
    [query, yearFrom, yearTo, reloadTick]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErr(null);

    listPapers({
      query: filters.query || undefined,
      yearFrom: filters.yearFrom ? Number(filters.yearFrom) : undefined,
      yearTo: filters.yearTo ? Number(filters.yearTo) : undefined,
      limit: 50,
      offset: 0,
    })
      .then((res) => {
        if (!cancelled) setItems(res.items);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setErr(e instanceof Error ? e.message : 'Unknown error');
          setItems([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [filters]);

  const normalizePickedFiles = (picked: File[]) => {
    if (!picked.length) return;
    const allowed = picked.filter((f) => {
      const name = f.name.toLowerCase();
      return name.endsWith('.pdf') || name.endsWith('.doc') || name.endsWith('.docx');
    });
    if (allowed.length !== picked.length) {
      setUploadMsg('Some files were skipped (only PDF/DOC/DOCX are supported).');
    } else {
      setUploadMsg(null);
    }
    setFiles(allowed);
  };

  const onPickFiles = (picked: FileList | null) => {
    if (!picked || picked.length === 0) return;
    normalizePickedFiles(Array.from(picked));
  };

  const onDropFiles = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files?.length) {
      normalizePickedFiles(Array.from(e.dataTransfer.files));
    }
  };

  const ingestAndAnalyse = async () => {
    if (!files.length) {
      setUploadMsg('Please choose at least one file (PDF/DOC/DOCX).');
      return;
    }
    setUploading(true);
    setUploadMsg(null);

    const created: Paper[] = [];
    const duplicateFiles: string[] = [];
    const errorMessages: string[] = [];
    let uploadedCount = 0;

    try {
      for (const currentFile of files) {
        try {
          const uploaded = await uploadPaper(currentFile);
          created.push(...uploaded);
          uploadedCount += 1;
        } catch (e: unknown) {
          if (isDuplicateUploadError(e)) {
            duplicateFiles.push(currentFile.name);
            continue;
          }
          errorMessages.push(
            e instanceof Error ? e.message : `Upload failed for ${currentFile.name}.`
          );
        }
      }

      setUploadMsg(
        formatUploadMessage({
          uploadedCount,
          duplicateFiles,
          errorMessages,
        })
      );
      setFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (uploadedCount > 0) {
        setReloadTick((x) => x + 1);
        const last = created[created.length - 1];
        if (last?.id) onSelectPaper(last.id);
      }
    } catch (e: unknown) {
      setUploadMsg(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePaper = async (paper: Paper) => {
    const label = paper.originalFilename ?? paper.title;

    if (!window.confirm(`Delete "${label}"?`)) return;

    setDeletingId(paper.id);
    setDeleteMsg(null);
    setErr(null);

    try {
      await deletePaper(paper.id);

      setItems((prev) => prev.filter((item) => item.id !== paper.id));

      if (selectedPaperId === paper.id) {
        onSelectPaper(null);
      }

      setDeleteMsg('Paper deleted.');
    } catch (e: unknown) {
      setDeleteMsg(e instanceof Error ? e.message : 'Delete failed.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <aside className="w-[18rem] bg-[#f4efea] border-r-2 border-[#383838] flex flex-col p-3 shrink-0 overflow-y-auto gap-3">
      {/* ── Add Source ─────────────────────────────────────── */}
      <section className="border-2 border-[#383838] bg-white p-3">
        <div className="flex items-center gap-1.5 mb-3">
          <FilePlus2 size={13} strokeWidth={2.5} className="text-[#383838] shrink-0" />
          <div className="text-xs font-bold uppercase tracking-widest text-[#383838]">
            Add Source
          </div>
        </div>

        {/* Drop zone — group so upload icon bounces on hover */}
        <label
          className="group block border-2 border-dashed border-[#383838] bg-[#f4efea] px-3 py-5 text-center text-xs text-[#383838] cursor-pointer hover:bg-[#ede7e0] transition-colors"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDropFiles}
        >
          <input
            ref={fileInputRef}
            className="hidden"
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple
            onChange={(e) => onPickFiles(e.target.files)}
          />
          <div className="flex justify-center mb-2 anim-group-bounce">
            <Upload size={26} strokeWidth={2} className="text-[#383838]" />
          </div>
          <div className="font-bold uppercase tracking-wide text-[11px]">
            Click or drag to upload
          </div>
          <div className="text-[10px] text-[#a09890] mt-1 uppercase tracking-wider">
            {files.length ? `${files.length} file(s) selected` : 'PDF / DOC / DOCX'}
          </div>
        </label>

        <button
          type="button"
          className="mt-3 w-full border-2 border-[#383838] bg-[#ffde00] text-[#383838] text-[10px] font-bold uppercase tracking-widest py-2 flex items-center justify-center gap-1.5 hover:bg-[#f5d300] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-150"
          onClick={ingestAndAnalyse}
          disabled={!files.length || uploading}
        >
          <Zap size={12} strokeWidth={2.5} />
          {uploading ? 'Uploading...' : 'Ingest & Analyse'}
        </button>

        {uploadMsg && (
          <div className="text-[10px] text-[#383838] mt-2 uppercase tracking-wide">{uploadMsg}</div>
        )}
      </section>

      {/* ── All Papers ─────────────────────────────────────── */}
      <section className="border-2 border-[#383838] bg-white p-3 flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
          <BookOpen size={13} strokeWidth={2.5} className="text-[#383838] shrink-0" />
          <div className="text-xs font-bold uppercase tracking-widest text-[#383838]">
            All Papers
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            size={12}
            strokeWidth={2.5}
            className="absolute left-2 top-1/2 -translate-y-1/2 text-[#a09890] pointer-events-none"
          />
          <input
            className="w-full border-2 border-[#383838] bg-[#f4efea] pl-6 pr-2 py-1 text-xs placeholder:text-[#a09890] focus:outline-none focus:bg-white"
            placeholder="keyword, title, author"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* Year range */}
        <div>
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#a09890] mb-1">
            <CalendarRange size={10} strokeWidth={2.5} />
            Year range
          </div>
          <div className="flex gap-2">
            <input
              className="w-1/2 border-2 border-[#383838] bg-[#f4efea] px-2 py-1 text-xs placeholder:text-[#a09890] focus:outline-none focus:bg-white"
              placeholder="from"
              inputMode="numeric"
              value={yearFrom}
              onChange={(e) => setYearFrom(e.target.value.replace(/[^0-9]/g, ''))}
            />
            <input
              className="w-1/2 border-2 border-[#383838] bg-[#f4efea] px-2 py-1 text-xs placeholder:text-[#a09890] focus:outline-none focus:bg-white"
              placeholder="to"
              inputMode="numeric"
              value={yearTo}
              onChange={(e) => setYearTo(e.target.value.replace(/[^0-9]/g, ''))}
            />
          </div>
        </div>

        {/* Paper list */}
        <div className="mt-1">
          {loading && (
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-[#a09890] mb-2">
              <svg className="animate-spin" width="10" height="10" viewBox="0 0 10 10" fill="none">
                <circle cx="5" cy="5" r="4" stroke="#c8c0b8" strokeWidth="1.5" />
                <path
                  d="M5 1 A4 4 0 0 1 9 5"
                  stroke="#383838"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
              Loading
            </div>
          )}
          {err && (
            <div className="text-[10px] uppercase tracking-widest text-[#ff7169] mb-2">{err}</div>
          )}

          {deleteMsg && (
            <div className="text-[10px] uppercase tracking-widest text-[#383838] mb-2">
              {deleteMsg}
            </div>
          )}

          <div className="flex flex-col gap-2">
            {!loading && !err && items.length === 0 && <EmptyState />}

            {items.map((p) => (
              <div
                key={p.id}
                className={`w-full border-2 transition-all duration-150 hover:-translate-y-0.5 ${
                  selectedPaperId === p.id
                    ? 'border-[#383838] bg-[#6fc2ff]'
                    : 'border-[#383838] bg-[#f4efea] hover:bg-[#ede7e0]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectPaper(p.id)}
                  className="w-full text-left p-2 active:translate-y-0"
                >
                  <div className="text-xs font-bold text-[#383838] line-clamp-2 leading-snug">
                    {p.originalFilename ?? p.title}
                  </div>
                  <div className="text-[10px] text-[#383838] mt-1 uppercase tracking-wide">
                    {p.authors?.length ? p.authors.join(', ') : 'Unknown'} •{' '}
                    {p.publishedYear ?? '—'}
                  </div>
                  {p.topics?.length ? (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {p.topics.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="inline-block text-[9px] font-bold uppercase tracking-wide bg-[#53dbc9] text-[#383838] px-1 py-0.5 hover:scale-110 transition-transform duration-100 cursor-default"
                        >
                          {t}
                        </span>
                      ))}
                      {p.topics.length > 3 && (
                        <span className="text-[9px] font-bold uppercase tracking-wide text-[#a09890]">
                          +{p.topics.length - 3}
                        </span>
                      )}
                    </div>
                  ) : null}
                </button>

                <div className="px-2 pb-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleDeletePaper(p)}
                    disabled={deletingId === p.id}
                    className="border-2 border-[#383838] bg-[#ff7169] text-[#383838] text-[9px] font-bold uppercase tracking-widest px-2 py-1 flex items-center gap-1 hover:bg-[#ff5c53] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Trash2 size={11} strokeWidth={2.5} />
                    {deletingId === p.id ? 'Deleting' : 'Delete'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </aside>
  );
};

export default LeftSideBar;
