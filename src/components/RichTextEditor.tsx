'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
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
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  /** Ganti nilai ini (mis. id berita) agar editor memuat ulang isi awal. */
  resetKey: string | number;
  onUploadImage?: (file: File) => Promise<string | null>;
  placeholder?: string;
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
}: RichTextEditorProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [uploading, setUploading] = useState(false);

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

  const addLink = () => {
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Masukkan alamat tautan (https://...)', previous || 'https://');
    if (url === null) return;
    if (url.trim() === '' || url.trim() === 'https://') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    if (!/^https?:\/\//i.test(url) && !url.startsWith('/')) {
      alert('Tautan harus diawali https:// atau http://');
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  const handleImage = async (file: File) => {
    if (!onUploadImage) return;
    setUploading(true);
    try {
      const url = await onUploadImage(file);
      if (url) editor.chain().focus().setImage({ src: url, alt: file.name.replace(/\.[^.]+$/, '') }).run();
    } finally {
      setUploading(false);
    }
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
              onClick={() => fileRef.current?.click()}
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
      </div>

      {inTable && (
        <div className="flex flex-wrap items-center gap-0.5 px-2 py-1 bg-[#F4F9FF] border-b border-slate-200">
          <span className="text-[11px] font-semibold text-[#015F91] mr-1.5">Tabel:</span>
          {tableButtons.map(renderButton)}
        </div>
      )}

      <EditorContent editor={editor} />

      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
        <span>Ketik teks langsung &mdash; tidak perlu kode HTML.</span>
        <span className="tabular-nums">
          {words} kata &bull; {characters} karakter
        </span>
      </div>
    </div>
  );
}
