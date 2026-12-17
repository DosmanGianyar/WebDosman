'use client';

import React, { useEffect, useRef, useState } from 'react';
import { swalError, swalPrompt, swalWarning } from '@/lib/swal';
import {
  useEditor,
  EditorContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  type ReactNodeViewProps,
} from '@tiptap/react';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import { Table, TableRow, TableCell, TableHeader } from '@tiptap/extension-table';
import { Placeholder, CharacterCount } from '@tiptap/extensions';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Highlighter,
  Heading2,
  Heading3,
  Heading4,
  List,
  ListOrdered,
  Quote,
  Minus,
  Link2,
  Link2Off,
  ImagePlus,
  Images,
  Video,
  FileText,
  Globe,
  Table2,
  Undo2,
  Redo2,
  Eraser,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Loader2,
  Rows3,
  Columns3,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Pencil,
} from 'lucide-react';
import SlideshowBuilderModal from '@/components/SlideshowBuilderModal';
import {
  normalizeInterval,
  parseSlideshowSlides,
  type SlideshowConfig,
  type SlideshowSlide,
} from '@/lib/slideshow';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  /** Ganti nilai ini (mis. id berita) agar editor memuat ulang isi awal. */
  resetKey: string | number;
  onUploadImage?: (file: File) => Promise<string | null>;
  placeholder?: string;
  /** Batas maksimal foto (inline + slideshow) di artikel; null/undefined = tanpa batas. */
  maxPhotos?: number | null;
}

/** Node TipTap khusus agar <iframe> (PDF / Google Drive / YouTube) tetap utuh di Editor Visual. */
const IframeEmbed = Node.create({
  name: 'iframe',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      title: { default: 'Dokumen Embed' },
      width: { default: '100%' },
      height: { default: '720' },
      frameborder: { default: '0' },
      allowfullscreen: { default: 'true' },
      style: { default: 'width:100%;min-height:680px;border:1px solid #e2e8f0;border-radius:12px;' },
    };
  },
  parseHTML() {
    return [{ tag: 'iframe[src]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['iframe', mergeAttributes(HTMLAttributes)];
  },
});

const SlideshowNodeView: React.FC<ReactNodeViewProps> = ({
  node,
  extension,
  getPos,
  deleteNode,
  selected,
}) => {
  const slides = Array.isArray(node.attrs.slides)
    ? (node.attrs.slides as SlideshowSlide[])
    : parseSlideshowSlides(String(node.attrs.slides || ''));
  const autoplay = node.attrs.autoplay !== false;
  const interval = normalizeInterval(node.attrs.interval);
  const [idx, setIdx] = useState(0);

  const safeIdx = slides.length > 0 ? idx % slides.length : 0;
  const current = slides[safeIdx];

  const handleEdit = () => {
    const pos = typeof getPos === 'function' ? getPos() : undefined;
    if (typeof pos !== 'number') return;
    const opts = extension.options as {
      onEdit?: (payload: { pos: number; config: SlideshowConfig }) => void;
    };
    opts.onEdit?.({
      pos,
      config: { slides, autoplay, interval },
    });
  };

  return (
    <NodeViewWrapper
      className={`my-4 not-prose rounded-xl border bg-slate-50 overflow-hidden transition ${
        selected ? 'border-[#058fd3] ring-2 ring-[#058fd3]/25' : 'border-slate-300'
      }`}
      contentEditable={false}
    >
      <div className="px-3 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#058fd3]/10 text-[#015F91] px-2.5 py-0.5 text-[11px] font-bold">
            <Images className="w-3.5 h-3.5" />
            Slideshow Foto ({slides.length} Foto)
          </span>
          <span className="text-[11px] text-slate-500">
            {autoplay ? `Autoplay ${Math.round(interval / 1000)} dtk` : 'Manual'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleEdit}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
          >
            <Pencil className="w-3 h-3" />
            <span>Edit Slideshow</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => deleteNode()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[11px] font-semibold text-red-600"
          >
            <Trash2 className="w-3 h-3" />
            <span>Hapus</span>
          </button>
        </div>
      </div>

      {current ? (
        <div className="p-3 space-y-2">
          <div className="relative rounded-lg bg-slate-900 flex items-center justify-center h-56 overflow-hidden">
            <img
              src={current.src}
              alt={current.caption || `Slide ${safeIdx + 1}`}
              className="max-h-full max-w-full object-contain"
            />
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setIdx((p) => (p - 1 + slides.length) % slides.length)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-800 shadow flex items-center justify-center hover:bg-[#058fd3] hover:text-white"
                  aria-label="Slide sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setIdx((p) => (p + 1) % slides.length)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-800 shadow flex items-center justify-center hover:bg-[#058fd3] hover:text-white"
                  aria-label="Slide berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            <span className="absolute top-2 left-2 rounded-full bg-black/65 text-white text-[11px] font-bold px-2.5 py-0.5">
              {safeIdx + 1} / {slides.length}
            </span>
          </div>

          {current.caption && (
            <p className="text-xs text-slate-600 text-center font-medium">{current.caption}</p>
          )}

          {slides.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
              {slides.map((s, i) => (
                <button
                  key={`${s.src}-${i}`}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setIdx(i)}
                  className={`shrink-0 w-14 h-10 rounded border-2 overflow-hidden ${
                    i === safeIdx ? 'border-[#058fd3]' : 'border-slate-200 opacity-65 hover:opacity-100'
                  }`}
                >
                  <img src={s.src} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="p-6 text-center text-xs text-slate-500">
          Slideshow kosong. Klik <strong>Edit Slideshow</strong> untuk menambahkan foto.
        </div>
      )}
    </NodeViewWrapper>
  );
};

interface PhotoSlideshowOptions {
  onEdit?: (payload: { pos: number; config: SlideshowConfig }) => void;
}

const PhotoSlideshow = Node.create<PhotoSlideshowOptions>({
  name: 'photoSlideshow',
  group: 'block',
  atom: true,
  draggable: true,
  addOptions() {
    return {
      onEdit: undefined,
    };
  },
  addAttributes() {
    return {
      slides: {
        default: [],
        parseHTML: (el) => parseSlideshowSlides(el.getAttribute('data-slides')),
        renderHTML: (attrs) => ({
          'data-slides': JSON.stringify(Array.isArray(attrs.slides) ? attrs.slides : []),
        }),
      },
      autoplay: {
        default: true,
        parseHTML: (el) => el.getAttribute('data-autoplay') !== 'false',
        renderHTML: (attrs) => ({
          'data-autoplay': attrs.autoplay === false ? 'false' : 'true',
        }),
      },
      interval: {
        default: 4000,
        parseHTML: (el) => normalizeInterval(el.getAttribute('data-interval')),
        renderHTML: (attrs) => ({
          'data-interval': String(normalizeInterval(attrs.interval)),
        }),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'div[data-dosman-slideshow]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-dosman-slideshow': 'true' })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(SlideshowNodeView);
  },
});

const VideoNodeView: React.FC<ReactNodeViewProps> = ({ node, deleteNode, selected }) => {
  const src = String(node.attrs.src || '');
  const title = String(node.attrs.title || '');

  return (
    <NodeViewWrapper
      className={`my-4 not-prose rounded-xl border bg-slate-50 overflow-hidden transition ${
        selected ? 'border-[#058fd3] ring-2 ring-[#058fd3]/25' : 'border-slate-300'
      }`}
      contentEditable={false}
    >
      <div className="px-3 py-2 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#058fd3]/10 text-[#015F91] px-2.5 py-0.5 text-[11px] font-bold shrink-0">
            <Video className="w-3.5 h-3.5" />
            Video Artikel
          </span>
          {title && <span className="text-xs text-slate-600 truncate">{title}</span>}
        </div>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => deleteNode()}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[11px] font-semibold text-red-600 shrink-0"
        >
          <Trash2 className="w-3 h-3" />
          <span>Hapus</span>
        </button>
      </div>
      {src ? (
        <video
          src={src}
          controls
          playsInline
          preload="metadata"
          className="w-full max-h-[380px] bg-slate-950 block"
        />
      ) : (
        <div className="p-6 text-center text-xs text-slate-500">URL video kosong.</div>
      )}
    </NodeViewWrapper>
  );
};

const VideoBlock = Node.create({
  name: 'videoBlock',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return {
      src: { default: null },
      title: { default: '' },
    };
  },
  parseHTML() {
    return [{ tag: 'video[src]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'video',
      mergeAttributes(
        {
          controls: 'true',
          playsinline: 'true',
          preload: 'metadata',
          class: 'dosman-article-video',
        },
        HTMLAttributes
      ),
    ];
  },
  addNodeView() {
    return ReactNodeViewRenderer(VideoNodeView);
  },
});

function normalizeEmbedUrl(rawUrl: string): string {
  const url = rawUrl.trim();
  // Google Drive file link: https://drive.google.com/file/d/<ID>/view... -> .../preview
  const gdriveFile = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (gdriveFile?.[1]) {
    return `https://drive.google.com/file/d/${gdriveFile[1]}/preview`;
  }
  const gdriveOpen = url.match(/drive\.google\.com\/open\?id=([^&]+)/i);
  if (gdriveOpen?.[1]) {
    return `https://drive.google.com/file/d/${gdriveOpen[1]}/preview`;
  }
  // YouTube watch / short link -> embed
  const ytWatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/i);
  if (ytWatch?.[1]) {
    return `https://www.youtube.com/embed/${ytWatch[1]}`;
  }
  return url;
}

/** Hapus komentar blok WordPress agar isi mudah diedit secara visual. */
function stripWpComments(html: string): string {
  return (html || '').replace(/<!--[\s\S]*?-->/g, '').trim();
}

type ToolButton = {
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
};

function Divider() {
  return <span aria-hidden="true" className="w-px h-5 bg-slate-200 mx-1 shrink-0" />;
}

export default function RichTextEditor({
  value,
  onChange,
  resetKey,
  onUploadImage,
  placeholder = 'Tulis isi konten di sini...',
  maxPhotos = null,
}: RichTextEditorProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLInputElement | null>(null);
  const pdfRef = useRef<HTMLInputElement | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [uploading, setUploading] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoProgress, setVideoProgress] = useState<number | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [slideshowModalOpen, setSlideshowModalOpen] = useState(false);
  const [editingSlideshow, setEditingSlideshow] = useState<{
    pos: number;
    config: SlideshowConfig;
  } | null>(null);
  const editSlideshowRef = useRef<(payload: { pos: number; config: SlideshowConfig }) => void>(
    () => {}
  );
  editSlideshowRef.current = (payload) => {
    setEditingSlideshow(payload);
    setSlideshowModalOpen(true);
  };

  const uploadImageFile = async (file: File): Promise<string | null> => {
    if (onUploadImage) return onUploadImage(file);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.url) {
        void swalError(json.error || 'Gagal mengunggah gambar');
        return null;
      }
      return String(json.url);
    } catch {
      void swalError('Terjadi kesalahan jaringan saat mengunggah gambar.');
      return null;
    }
  };

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: {
          openOnClick: false,
          autolink: true,
          HTMLAttributes: { rel: 'noopener noreferrer', target: '_blank' },
        },
      }),
      Image.configure({ HTMLAttributes: { loading: 'lazy' } }),
      IframeEmbed,
      VideoBlock,
      PhotoSlideshow.configure({
        onEdit: (payload: { pos: number; config: SlideshowConfig }) =>
          editSlideshowRef.current(payload),
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Highlight,
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder }),
      CharacterCount,
    ],
    content: stripWpComments(value),
    editorProps: {
      attributes: {
        class:
          'tiptap wp-content min-h-[360px] max-h-[600px] overflow-y-auto px-4 py-3 text-sm focus:outline-none',
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChangeRef.current(ed.isEmpty ? '' : ed.getHTML());
    },
  });

  // Muat ulang isi saat berpindah antara berita baru / berita yang diedit.
  useEffect(() => {
    if (!editor) return;
    const clean = stripWpComments(value);
    editor.commands.setContent(clean, { emitUpdate: false });
    if (clean !== value) onChangeRef.current(clean);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetKey, editor]);

  if (!editor) {
    return (
      <div className="border border-slate-300 rounded-lg min-h-[320px] bg-slate-50 animate-pulse" />
    );
  }

  const addLink = async () => {
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = await swalPrompt({
      title: 'Masukkan Alamat Tautan',
      inputLabel: 'URL (diawali https:// atau http://)',
      inputValue: previous || 'https://',
      inputPlaceholder: 'https://...',
      confirmText: 'Pasang Tautan',
    });
    if (url === null) return;
    if (url.trim() === '' || url.trim() === 'https://') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) {
      void swalWarning('Tautan harus diawali https:// atau http://');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  let photoCount = 0;
  editor.state.doc.descendants((node) => {
    if (node.type.name === 'image' && node.attrs?.src) {
      photoCount += 1;
    } else if (node.type.name === 'photoSlideshow') {
      const slides = Array.isArray(node.attrs?.slides) ? node.attrs.slides : [];
      photoCount += slides.length;
    }
  });
  const photoLimitReached = maxPhotos != null && photoCount >= maxPhotos;
  const photoLimitExceeded = maxPhotos != null && photoCount > maxPhotos;

  const notifyPhotoLimitReached = () => {
    if (maxPhotos == null) return;
    void swalWarning(
      `Maksimal ${maxPhotos} foto per artikel untuk akun ekstrakurikuler (termasuk foto di dalam slideshow). Hapus foto lama terlebih dahulu jika ingin menambah foto baru.`
    );
  };

  const slideshowMaxSlides =
    maxPhotos == null
      ? null
      : Math.max(
          0,
          maxPhotos - (photoCount - (editingSlideshow ? editingSlideshow.config.slides.length : 0))
        );

  const handleImage = async (file: File) => {
    if (!onUploadImage) return;
    if (maxPhotos != null && photoCount >= maxPhotos) {
      notifyPhotoLimitReached();
      return;
    }
    setUploading(true);
    try {
      const url = await onUploadImage(file);
      if (url) editor.chain().focus().setImage({ src: url, alt: file.name.replace(/\.[^.]+$/, '') }).run();
    } finally {
      setUploading(false);
    }
  };

  const insertEmbed = (src: string, title: string, downloadUrl?: string) => {
    const cleanSrc = normalizeEmbedUrl(src);
    const nodes: Array<Record<string, unknown>> = [
      {
        type: 'iframe',
        attrs: {
          src: cleanSrc,
          title: title || 'Dokumen PDF',
          width: '100%',
          height: '720',
          style: 'width:100%;min-height:680px;border:1px solid #e2e8f0;border-radius:12px;',
        },
      },
    ];
    if (downloadUrl) {
      nodes.push({
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: `📄 Unduh / Buka ${title || 'Dokumen PDF'} di Tab Baru`,
            marks: [{ type: 'link', attrs: { href: downloadUrl, target: '_blank', rel: 'noopener noreferrer' } }],
          },
        ],
      });
    }
    editor.chain().focus().insertContent(nodes).run();
  };

  const handleVideoUpload = async (file: File) => {
    const maxBytes = 50 * 1024 * 1024;
    if (file.size > maxBytes) {
      void swalWarning(
        'Ukuran video maksimal 50 MB. Untuk video yang lebih besar, unggah ke YouTube/Google Drive lalu gunakan tombol "Embed Link".'
      );
      return;
    }

    setUploadingVideo(true);
    setVideoProgress(0);
    try {
      const url = await new Promise<string | null>((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', '/api/upload');
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && event.total > 0) {
            setVideoProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
          }
        };
        xhr.onload = () => {
          try {
            const json = JSON.parse(xhr.responseText || '{}');
            if (xhr.status >= 200 && xhr.status < 300 && json.url) {
              setVideoProgress(100);
              resolve(String(json.url));
            } else {
              void swalError(json.error || 'Gagal mengunggah video');
              resolve(null);
            }
          } catch {
            void swalError('Gagal memproses respons upload video.');
            resolve(null);
          }
        };
        xhr.onerror = () => {
          void swalError('Terjadi kesalahan jaringan saat mengunggah video.');
          resolve(null);
        };
        const fd = new FormData();
        fd.append('file', file);
        xhr.send(fd);
      });

      if (url) {
        const cleanTitle = file.name.replace(/\.[^.]+$/, '');
        editor
          .chain()
          .focus()
          .insertContent([
            { type: 'videoBlock', attrs: { src: url, title: cleanTitle } },
            { type: 'paragraph' },
          ])
          .run();
      }
    } finally {
      setUploadingVideo(false);
      setVideoProgress(null);
    }
  };

  const handlePdfUpload = async (file: File) => {
    setUploadingPdf(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.url) {
        void swalError(json.error || 'Gagal mengunggah file PDF');
        return;
      }
      const label = file.name.replace(/\.pdf$/i, '');
      insertEmbed(json.url as string, label, json.url as string);
    } catch {
      void swalError('Terjadi kesalahan jaringan saat mengunggah PDF.');
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleEmbedLink = async () => {
    const raw = await swalPrompt({
      title: 'Embed Link PDF / Drive / YouTube',
      inputLabel: 'Masukkan link PDF, Google Drive, atau YouTube (https://...)',
      inputValue: 'https://',
      inputPlaceholder: 'https://...',
      confirmText: 'Sematkan',
    });
    if (!raw || raw.trim() === '' || raw.trim() === 'https://') return;
    if (!/^https?:\/\//i.test(raw.trim()) && !raw.trim().startsWith('/')) {
      void swalWarning('Link harus diawali https:// atau http://');
      return;
    }
    const isPdfOrDrive = /\.pdf(\?|$)/i.test(raw) || /drive\.google\.com/i.test(raw);
    insertEmbed(raw.trim(), isPdfOrDrive ? 'Dokumen PDF' : 'Konten Embed', isPdfOrDrive ? raw.trim() : undefined);
  };

  const inTable = editor.isActive('table');

  const groups: ToolButton[][] = [
    [
      { label: 'Urungkan', Icon: Undo2, onClick: () => editor.chain().focus().undo().run(), disabled: !editor.can().undo() },
      { label: 'Ulangi', Icon: Redo2, onClick: () => editor.chain().focus().redo().run(), disabled: !editor.can().redo() },
    ],
    [
      { label: 'Judul besar', Icon: Heading2, onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }) },
      { label: 'Judul sedang', Icon: Heading3, onClick: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active: editor.isActive('heading', { level: 3 }) },
      { label: 'Judul kecil', Icon: Heading4, onClick: () => editor.chain().focus().toggleHeading({ level: 4 }).run(), active: editor.isActive('heading', { level: 4 }) },
    ],
    [
      { label: 'Tebal', Icon: Bold, onClick: () => editor.chain().focus().toggleBold().run(), active: editor.isActive('bold') },
      { label: 'Miring', Icon: Italic, onClick: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive('italic') },
      { label: 'Garis bawah', Icon: Underline, onClick: () => editor.chain().focus().toggleUnderline().run(), active: editor.isActive('underline') },
      { label: 'Coret', Icon: Strikethrough, onClick: () => editor.chain().focus().toggleStrike().run(), active: editor.isActive('strike') },
      { label: 'Stabilo', Icon: Highlighter, onClick: () => editor.chain().focus().toggleHighlight().run(), active: editor.isActive('highlight') },
    ],
    [
      { label: 'Rata kiri', Icon: AlignLeft, onClick: () => editor.chain().focus().setTextAlign('left').run(), active: editor.isActive({ textAlign: 'left' }) },
      { label: 'Rata tengah', Icon: AlignCenter, onClick: () => editor.chain().focus().setTextAlign('center').run(), active: editor.isActive({ textAlign: 'center' }) },
      { label: 'Rata kanan', Icon: AlignRight, onClick: () => editor.chain().focus().setTextAlign('right').run(), active: editor.isActive({ textAlign: 'right' }) },
      { label: 'Rata kiri-kanan', Icon: AlignJustify, onClick: () => editor.chain().focus().setTextAlign('justify').run(), active: editor.isActive({ textAlign: 'justify' }) },
    ],
    [
      { label: 'Daftar poin', Icon: List, onClick: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive('bulletList') },
      { label: 'Daftar nomor', Icon: ListOrdered, onClick: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive('orderedList') },
      { label: 'Kutipan', Icon: Quote, onClick: () => editor.chain().focus().toggleBlockquote().run(), active: editor.isActive('blockquote') },
      { label: 'Garis pemisah', Icon: Minus, onClick: () => editor.chain().focus().setHorizontalRule().run() },
    ],
    [
      { label: 'Sisipkan / ubah tautan', Icon: Link2, onClick: addLink, active: editor.isActive('link') },
      { label: 'Hapus tautan', Icon: Link2Off, onClick: () => editor.chain().focus().extendMarkRange('link').unsetLink().run(), disabled: !editor.isActive('link') },
      { label: 'Sisipkan tabel', Icon: Table2, onClick: () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
      { label: 'Hapus format', Icon: Eraser, onClick: () => editor.chain().focus().unsetAllMarks().clearNodes().run() },
    ],
  ];

  const tableButtons: ToolButton[] = [
    { label: 'Tambah baris', Icon: Rows3, onClick: () => editor.chain().focus().addRowAfter().run() },
    { label: 'Tambah kolom', Icon: Columns3, onClick: () => editor.chain().focus().addColumnAfter().run() },
    { label: 'Hapus baris', Icon: Minus, onClick: () => editor.chain().focus().deleteRow().run() },
    { label: 'Hapus kolom', Icon: Minus, onClick: () => editor.chain().focus().deleteColumn().run() },
    { label: 'Hapus tabel', Icon: Trash2, onClick: () => editor.chain().focus().deleteTable().run() },
  ];

  const renderButton = ({ label, Icon, onClick, active, disabled }: ToolButton) => (
    <button
      key={label}
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active ? true : undefined}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`p-1.5 rounded-md transition disabled:opacity-35 disabled:cursor-not-allowed ${
        active
          ? 'bg-[#058fd3] text-white shadow-sm'
          : 'text-slate-600 hover:bg-white hover:text-[#058fd3] hover:shadow-sm'
      }`}
    >
      <Icon className="w-4 h-4" />
    </button>
  );

  const characters = editor.storage.characterCount.characters() as number;
  const words = editor.storage.characterCount.words() as number;

  return (
    <div className="border border-slate-300 rounded-lg overflow-hidden bg-white focus-within:border-[#058fd3] focus-within:ring-2 focus-within:ring-[#058fd3]/15">
      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 bg-slate-50 border-b border-slate-200">
        {groups.map((group, gi) => (
          <React.Fragment key={gi}>
            {gi > 0 && <Divider />}
            {group.map(renderButton)}
          </React.Fragment>
        ))}

        {onUploadImage && (
          <>
            <Divider />
            <button
              type="button"
              title="Sisipkan foto"
              aria-label="Sisipkan foto"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (photoLimitReached) {
                  notifyPhotoLimitReached();
                  return;
                }
                fileRef.current?.click();
              }}
              disabled={uploading}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-600 hover:bg-white hover:text-[#058fd3] hover:shadow-sm transition disabled:opacity-50"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
              <span className="text-[11px] font-semibold">Foto</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void handleImage(f);
              }}
            />
          </>
        )}

        <Divider />
        <button
          type="button"
          title="Sisipkan Foto Slideshow (banyak foto sekaligus)"
          aria-label="Sisipkan Foto Slideshow"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (photoLimitReached) {
              notifyPhotoLimitReached();
              return;
            }
            setEditingSlideshow(null);
            setSlideshowModalOpen(true);
          }}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-600 hover:bg-white hover:text-[#058fd3] hover:shadow-sm transition"
        >
          <Images className="w-4 h-4" />
          <span className="text-[11px] font-semibold">Slideshow</span>
        </button>
        <button
          type="button"
          title="Upload Video (MP4 / WebM / MOV, maks. 50 MB)"
          aria-label="Upload Video"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => videoRef.current?.click()}
          disabled={uploadingVideo}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-600 hover:bg-white hover:text-[#058fd3] hover:shadow-sm transition disabled:opacity-50"
        >
          {uploadingVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Video className="w-4 h-4" />}
          <span className="text-[11px] font-semibold">
            {uploadingVideo && videoProgress !== null ? `${videoProgress}%` : 'Video'}
          </span>
        </button>
        <input
          ref={videoRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.m4v"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void handleVideoUpload(f);
          }}
        />
        <button
          type="button"
          title="Upload & Embed PDF (maks. 12 MB)"
          aria-label="Upload & Embed PDF"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => pdfRef.current?.click()}
          disabled={uploadingPdf}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-600 hover:bg-white hover:text-[#058fd3] hover:shadow-sm transition disabled:opacity-50"
        >
          {uploadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
          <span className="text-[11px] font-semibold">PDF</span>
        </button>
        <input
          ref={pdfRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void handlePdfUpload(f);
          }}
        />
        <button
          type="button"
          title="Embed link PDF / Google Drive / YouTube"
          aria-label="Embed link PDF / Google Drive / YouTube"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleEmbedLink}
          className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-slate-600 hover:bg-white hover:text-[#058fd3] hover:shadow-sm transition"
        >
          <Globe className="w-4 h-4" />
          <span className="text-[11px] font-semibold">Embed Link</span>
        </button>
      </div>

      {inTable && (
        <div className="flex flex-wrap items-center gap-0.5 px-2 py-1 bg-[#F4F9FF] border-b border-slate-200">
          <span className="text-[11px] font-semibold text-[#015F91] mr-1.5">Tabel:</span>
          {tableButtons.map(renderButton)}
        </div>
      )}

      <EditorContent editor={editor} />

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
        <span>Ketik teks langsung &mdash; tidak perlu kode HTML.</span>
        <div className="flex items-center gap-3 tabular-nums">
          <span
            className={
              maxPhotos != null
                ? photoLimitExceeded
                  ? 'font-bold text-red-600'
                  : photoLimitReached
                    ? 'font-semibold text-amber-700'
                    : 'text-slate-600 font-medium'
                : 'text-slate-500'
            }
          >
            {maxPhotos != null
              ? `Foto: ${photoCount}/${maxPhotos}`
              : `Foto: ${photoCount} (tanpa batas)`}
          </span>
          <span aria-hidden="true">&bull;</span>
          <span>
            {words} kata &bull; {characters} karakter
          </span>
        </div>
      </div>

      <SlideshowBuilderModal
        open={slideshowModalOpen}
        initialConfig={editingSlideshow?.config ?? null}
        maxSlides={slideshowMaxSlides}
        onClose={() => {
          setSlideshowModalOpen(false);
          setEditingSlideshow(null);
        }}
        onUploadImage={uploadImageFile}
        onSave={(config) => {
          if (editingSlideshow && editingSlideshow.pos >= 0) {
            editor
              .chain()
              .focus()
              .setNodeSelection(editingSlideshow.pos)
              .updateAttributes('photoSlideshow', config)
              .run();
          } else {
            editor
              .chain()
              .focus()
              .insertContent([
                { type: 'photoSlideshow', attrs: config },
                { type: 'paragraph' },
              ])
              .run();
          }
        }}
      />
    </div>
  );
}
