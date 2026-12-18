import { useEffect, useRef, useState } from 'react';
import { getDocumentBlob } from '../api/fileApi';
import type { DocumentSummary } from '../api/fileApi';
import { fileKind, formatDate, formatFileSize, typeLabels } from '../utils/documents';
import FileIcon from './FileIcon';
import Icon from './Icon';
interface Props {
    document: DocumentSummary;
    onClose: () => void;
    onDownload: () => void;
    onDelete: () => void;
    downloading: boolean;
    deleting: boolean;
    actionError: string;
}
export default function DocumentDetails({ document: file, onClose, onDownload, onDelete, downloading, deleting, actionError }: Props) {
    const dialog = useRef<HTMLDialogElement>(null);
    const [preview, setPreview] = useState<{
        url?: string;
        error?: string;
    }>({});
    const [attempt, setAttempt] = useState(0);
    const kind = fileKind(file);
    useEffect(() => {
        const element = dialog.current!;
        const media = window.matchMedia('(max-width: 900px)');
        const previous = window.document.activeElement as HTMLElement | null;
        function display() { element.close(); if (media.matches)
            element.showModal();
        else
            element.show(); }
        display();
        media.addEventListener('change', display);
        return () => {
            media.removeEventListener('change', display);
            element.close();
            if (previous?.isConnected) previous.focus();
            else window.document.querySelector<HTMLElement>('.upload-button')?.focus();
        };
    }, []);
    useEffect(() => {
        if (kind !== 'pdf' && kind !== 'image')
            return;
        const controller = new AbortController();
        let url: string | undefined;
        getDocumentBlob(file.id, controller.signal).then(blob => {
            if (controller.signal.aborted)
                return;
            url = URL.createObjectURL(new Blob([blob], { type: file.contentType }));
            setPreview({ url });
        }).catch(() => { if (!controller.signal.aborted)
            setPreview({ error: 'We couldn’t load this preview. You can still download the file.' }); });
        return () => { controller.abort(); if (url)
            URL.revokeObjectURL(url); };
    }, [file.id, file.contentType, kind, attempt]);
    return <dialog ref={dialog} className="details-panel" aria-labelledby="details-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="panel-heading"><span className="eyebrow">DOCUMENT DETAILS</span><button className="icon-button" onClick={onClose} aria-label="Close document details" autoFocus><Icon name="close"/></button></div>
    <div className="details-title"><FileIcon document={file}/><h2 id="details-title">{file.originalFilename}</h2></div>
    <div className={`preview ${kind}`}>
      {kind === 'word' || kind === 'file' ? <div className="preview-fallback"><FileIcon document={file} large/><p>Preview unavailable</p><span>Download this document to open it.</span></div>
            : preview.error ? <div className="preview-fallback"><Icon name="file" size={40}/><p role="status">{preview.error}</p><button className="text-button" onClick={() => { setPreview({}); setAttempt(value => value + 1); }}>Try again</button></div>
                : !preview.url ? <div className="preview-fallback" role="status"><span className="spinner"/><p>Loading preview…</p></div>
                    : kind === 'image' ? <img src={preview.url} alt={file.originalFilename} onError={() => setPreview({ error: 'This image could not be displayed. Download it to view the original.' })}/>
                        : <><object data={preview.url} type="application/pdf" aria-label={`Preview of ${file.originalFilename}`}><div className="preview-fallback"><p>Your browser cannot display this PDF.</p><button className="text-button" onClick={onDownload} disabled={downloading}>Download to view</button></div></object><small>PDF not displaying? Use Download below.</small></>}
    </div>
    <h3>File information</h3>
    <dl className="metadata"><div><dt>File size</dt><dd>{formatFileSize(file.sizeBytes)}</dd></div><div><dt>File type</dt><dd>{typeLabels[kind]}</dd></div><div><dt>Uploaded</dt><dd>{formatDate(file.uploadedAt)}</dd></div></dl>
    {actionError && <p className="feedback error" role="alert">{actionError}</p>}
    <div className="panel-actions"><button className="button primary" onClick={onDownload} disabled={downloading}><Icon name="download" size={18}/>{downloading ? 'Downloading…' : 'Download'}</button><button className="button danger" onClick={onDelete} disabled={deleting}><Icon name="trash" size={18}/>{deleting ? 'Deleting…' : 'Delete'}</button></div>
  </dialog>;
}
