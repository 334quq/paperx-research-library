import { AlignLeft, Bookmark, Calendar, GitFork, ScrollText, Tag, Tags, User } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';

import { useGraph } from '@/contexts/currentGraph';
import { getRefGraph, getTopicGraph } from '@/services/graph';
import { getPaper, type Paper } from '@/services/papers';
import type { NodeData } from '@/types/graph';

type Selection = { kind: 'paper'; id: string } | { kind: 'node'; data: NodeData } | null;

/**
 * Shown when a paper has *neither* abstract nor topics.
 *
 * Both fields are optional in the pipeline (Gemini enrichment may fail or
 * return nothing). Rather than showing two empty "—" placeholders, we
 * replace that entire section with this illustration to make the missing
 * data obvious and friendly rather than silently blank.
 */
const CryingFace = () => (
  <div className="flex flex-col items-center gap-2 py-4">
    <svg width="64" height="78" viewBox="0 0 64 78" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Paper body */}
      <rect x="2" y="2" width="60" height="74" fill="white" stroke="#383838" strokeWidth="2" />
      {/* Dog-ear */}
      <path
        d="M42 2 L62 22 L42 22 Z"
        fill="#f4efea"
        stroke="#383838"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Sad closed eyes (^ arcs = scrunched shut from crying) */}
      <path
        d="M14 28 Q20 22 26 28"
        stroke="#383838"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M36 28 Q42 22 48 28"
        stroke="#383838"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />

      {/* Tears (cyan teardrops below each eye) */}
      <ellipse cx="18" cy="36" rx="3" ry="5" fill="#6fc2ff" />
      <ellipse cx="44" cy="36" rx="3" ry="5" fill="#6fc2ff" />
      {/* Teardrop tip */}
      <path d="M15 40 Q18 46 21 40" fill="#6fc2ff" stroke="none" />
      <path d="M41 40 Q44 46 47 40" fill="#6fc2ff" stroke="none" />

      {/* Blush (still cute even while crying) */}
      <ellipse cx="11" cy="42" rx="6" ry="3.5" fill="#ff7169" opacity="0.25" />
      <ellipse cx="53" cy="42" rx="6" ry="3.5" fill="#ff7169" opacity="0.25" />

      {/* Sad mouth (downward curve) */}
      <path
        d="M20 52 Q32 44 44 52"
        stroke="#383838"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Paper lines */}
      <rect x="10" y="62" width="24" height="2.5" rx="1.25" fill="#ddd5cc" />
      <rect x="10" y="69" width="16" height="2.5" rx="1.25" fill="#ddd5cc" />
    </svg>
    <div className="text-[9px] uppercase tracking-widest text-[#a09890] text-center leading-relaxed">
      No abstract or topics
      <br />
      extracted for this paper
    </div>
  </div>
);

const BookmarkIllustration = () => (
  <div className="flex flex-col items-center gap-3 py-6">
    {/* Bookmark floats gently */}
    <svg
      className="anim-float-slow"
      width="52"
      height="64"
      viewBox="0 0 52 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Bookmark shape */}
      <path
        d="M6 4 L46 4 L46 58 L26 46 L6 58 Z"
        fill="white"
        stroke="#383838"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Cute eyes */}
      <circle cx="19" cy="22" r="4" fill="#383838" />
      <circle cx="33" cy="22" r="4" fill="#383838" />
      <circle cx="21" cy="20" r="1.5" fill="white" />
      <circle cx="35" cy="20" r="1.5" fill="white" />
      {/* Blush */}
      <ellipse cx="13" cy="28" rx="5" ry="3" fill="#ff7169" opacity="0.3" />
      <ellipse cx="39" cy="28" rx="5" ry="3" fill="#ff7169" opacity="0.3" />
      {/* Smile */}
      <path
        d="M17 32 Q26 40 35 32"
        stroke="#383838"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      {/* Accent stripe at top */}
      <rect x="6" y="4" width="40" height="5" fill="#ffde00" />
    </svg>
    <div className="text-[9px] uppercase tracking-widest text-[#a09890] text-center leading-relaxed">
      Select a paper
      <br />
      to view details
    </div>
  </div>
);

type Props = {
  selection: Selection;
};

type FetchErr = { id: string; message: string };

const Field = ({ label, value, icon }: { label: string; value: ReactNode; icon?: ReactNode }) => (
  <div className="space-y-1">
    <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#a09890]">
      {icon}
      {label}
    </div>
    <div className="text-xs text-[#383838] break-words">{value}</div>
  </div>
);

const RightSidebar = ({ selection }: Props) => {
  const [paper, setPaper] = useState<Paper | null>(null);
  const [err, setErr] = useState<FetchErr | null>(null);
  const [graphLoading, setGraphLoading] = useState<'ref' | 'topic' | null>(null);
  const [graphErr, setGraphErr] = useState<{ id: string; message: string } | null>(null);
  const { setNodes, setLinks } = useGraph();

  const paperId = selection?.kind === 'paper' ? selection.id : null;

  useEffect(() => {
    if (!paperId) return;

    let cancelled = false;

    getPaper(paperId)
      .then((p) => {
        if (cancelled) return;
        setPaper(p);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setErr({
          id: paperId,
          message: e instanceof Error ? e.message : 'Unknown error',
        });
        setPaper(null);
      });

    return () => {
      cancelled = true;
    };
  }, [paperId]);

  const currentPaper = paperId && paper && paper.id === paperId ? paper : null;
  const currentErr = paperId && err?.id === paperId ? err.message : null;
  const isLoading = Boolean(paperId && !currentPaper && !currentErr);

  return (
    <aside className="w-[20rem] bg-[#f4efea] border-l-2 border-[#383838] flex flex-col p-3 shrink-0 overflow-y-auto">
      <div className="border-2 border-[#383838] bg-white p-4">
        <div className="flex items-center gap-1.5 mb-4">
          <ScrollText size={13} strokeWidth={2.5} className="text-[#383838] shrink-0" />
          <div className="text-xs font-bold uppercase tracking-widest text-[#383838]">
            Paper Details
          </div>
        </div>

        {!selection && <BookmarkIllustration />}

        {/* ── Node mode: show data already in the graph node ── */}
        {selection?.kind === 'node' && (
          <div className="space-y-4">
            <Field
              label="Title"
              icon={<ScrollText size={10} strokeWidth={2.5} />}
              value={selection.data.data.title || '—'}
            />
            <Field
              label="Author"
              icon={<User size={10} strokeWidth={2.5} />}
              value={selection.data.data.author || '—'}
            />
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Year"
                icon={<Calendar size={10} strokeWidth={2.5} />}
                value={selection.data.data.year || '—'}
              />
              <Field
                label="Citations"
                icon={<Bookmark size={10} strokeWidth={2.5} />}
                value={selection.data.data.citations}
              />
            </div>
            {selection.data.data.topics.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#a09890]">
                  <Tags size={10} strokeWidth={2.5} />
                  Topics
                </div>
                <div className="flex flex-wrap gap-1">
                  {selection.data.data.topics.map((t) => (
                    <span
                      key={t}
                      className="inline-block text-[9px] font-bold uppercase tracking-wide bg-[#53dbc9] text-[#383838] border border-[#383838] px-1.5 py-0.5 hover:scale-110 hover:bg-[#ffde00] transition-all duration-150 cursor-default"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Paper mode: fetch from DB ── */}
        {selection?.kind === 'paper' && isLoading && (
          <div className="text-[10px] uppercase tracking-widest text-[#a09890]">Loading…</div>
        )}
        {selection?.kind === 'paper' && currentErr && (
          <div className="text-[10px] uppercase tracking-widest text-[#ff7169]">{currentErr}</div>
        )}

        {selection?.kind === 'paper' && currentPaper && (
          <div className="space-y-4">
            <Field
              label="Title"
              icon={<ScrollText size={10} strokeWidth={2.5} />}
              value={currentPaper.title}
            />

            <Field
              label="Authors"
              icon={<User size={10} strokeWidth={2.5} />}
              value={currentPaper.authors?.length ? currentPaper.authors.join(', ') : '—'}
            />

            <Field
              label="Year"
              icon={<Calendar size={10} strokeWidth={2.5} />}
              value={currentPaper.publishedYear ?? '—'}
            />

            {!currentPaper.abstract && !currentPaper.topics?.length ? (
              <CryingFace />
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#a09890]">
                    <Tags size={10} strokeWidth={2.5} />
                    Topics
                  </div>
                  {currentPaper.topics?.length ? (
                    <div className="flex flex-wrap gap-1">
                      {currentPaper.topics.map((t) => (
                        <span
                          key={t}
                          className="inline-block text-[9px] font-bold uppercase tracking-wide bg-[#53dbc9] text-[#383838] border border-[#383838] px-1.5 py-0.5 hover:scale-110 hover:bg-[#ffde00] transition-all duration-150 cursor-default"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-[#a09890]">—</div>
                  )}
                </div>

                {currentPaper.abstract && (
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#a09890]">
                      <AlignLeft size={10} strokeWidth={2.5} />
                      Abstract
                    </div>
                    <div className="text-xs text-[#383838] leading-relaxed border-l-2 border-[#ffde00] pl-2">
                      {currentPaper.abstract}
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="pt-1 border-t-2 border-[#ede7e0]">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-[#a09890] mb-2">
                <GitFork size={10} strokeWidth={2.5} />
                Paper Networking
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={graphLoading !== null}
                  className="text-left border-2 border-[#383838] bg-[#f4efea] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-[#383838] hover:bg-[#6fc2ff] hover:translate-x-1 active:scale-95 transition-all duration-150 flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-x-0"
                  onClick={() => {
                    setGraphErr(null);
                    setGraphLoading('ref');
                    void getRefGraph(currentPaper.doi)
                      .then(({ nodes, links }) => {
                        setNodes(nodes);
                        setLinks(links);
                      })
                      .catch((e: unknown) => {
                        const msg = e instanceof Error ? e.message : 'Unknown error';
                        setGraphErr({
                          id: currentPaper.id,
                          message: msg === 'NO_DOI' ? 'No DOI found for this paper.' : msg,
                        });
                      })
                      .finally(() => setGraphLoading(null));
                  }}
                >
                  <GitFork size={10} strokeWidth={2.5} />
                  {graphLoading === 'ref' ? 'Loading…' : 'Reference Graph'}
                </button>
                <button
                  type="button"
                  disabled={graphLoading !== null}
                  className="text-left border-2 border-[#383838] bg-[#f4efea] px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-[#383838] hover:bg-[#6fc2ff] hover:translate-x-1 active:scale-95 transition-all duration-150 flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-x-0"
                  onClick={() => {
                    setGraphErr(null);
                    setGraphLoading('topic');
                    void getTopicGraph(currentPaper.doi)
                      .then(({ nodes, links }) => {
                        setNodes(nodes);
                        setLinks(links);
                      })
                      .catch((e: unknown) => {
                        const msg = e instanceof Error ? e.message : 'Unknown error';
                        setGraphErr({
                          id: currentPaper.id,
                          message: msg === 'NO_DOI' ? 'No DOI found for this paper.' : msg,
                        });
                      })
                      .finally(() => setGraphLoading(null));
                  }}
                >
                  <Tag size={10} strokeWidth={2.5} />
                  {graphLoading === 'topic' ? 'Loading…' : 'Topics Graph'}
                </button>
                {graphErr && graphErr.id === paperId && (
                  <div className="text-[10px] uppercase tracking-widest text-[#ff7169]">
                    {graphErr.message}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

export default RightSidebar;
