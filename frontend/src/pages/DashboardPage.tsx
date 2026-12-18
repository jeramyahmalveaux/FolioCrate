import { useEffect, useRef, useState } from 'react';
import type { AuthUser } from '../api/authApi';
import { getDocuments, uploadDocument, downloadDocument, deleteDocument } from '../api/fileApi';
import type { DocumentSummary } from '../api/fileApi';
import { formatFileSize, validateUpload, getDocumentStats, searchDocuments } from '../utils/documents';
import AccountMenu from '../components/AccountMenu';
import DocumentDetails from '../components/DocumentDetails';
import FileCard from '../components/FileCard';
import DocumentTable from '../components/DocumentTable';
import Icon from '../components/Icon';
export default function DashboardPage({ user, onLogout }: {
    user: AuthUser;
    onLogout: () => void;
}) {
    const [documents, setDocuments] = useState<DocumentSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reload, setReload] = useState(0);
    const [query, setQuery] = useState('');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [uploading, setUploading] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const input = useRef<HTMLInputElement>(null);
    const uploadLock = useRef(false);
    const dragDepth = useRef(0);
    const selectionTrigger = useRef<HTMLElement | null>(null);
    useEffect(() => {
        let cancelled = false;
        getDocuments().then(data => { if (!cancelled)
            setDocuments(data); })
            .catch(err => { if (!cancelled)
            setLoadError(err instanceof Error ? err.message : 'Unable to load documents.'); })
            .finally(() => { if (!cancelled)
            setLoading(false); });
        return () => { cancelled = true; };
    }, [reload]);
    const filtered = searchDocuments(documents, query);
    const selected = documents.find(file => file.id === selectedId);
    const stats = getDocumentStats(documents);
    function closeDetails() { setSelectedId(null); requestAnimationFrame(() => (selectionTrigger.current?.isConnected ? selectionTrigger.current : window.document.querySelector<HTMLElement>('.upload-button'))?.focus()); }
    function select(file: DocumentSummary, trigger: HTMLElement) { selectionTrigger.current = trigger; setSelectedId(file.id); setError(''); }
    async function upload(files: FileList | null) {
        if (!files?.length || uploadLock.current || loading || loadError)
            return;
        setError('');
        setNotice('');
        if (files.length !== 1) {
            setError('Please upload one document at a time.');
            return;
        }
        const file = files[0];
        const validation = validateUpload(file);
        if (validation) {
            setError(validation);
            return;
        }
        uploadLock.current = true;
        setUploading(true);
        try {
            const uploaded = await uploadDocument(file);
            setDocuments(current => [uploaded, ...current.filter(item => item.id !== uploaded.id)]);
            setNotice(`“${uploaded.originalFilename}” was uploaded successfully.`);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
        }
        finally {
            uploadLock.current = false;
            setUploading(false);
            if (input.current)
                input.current.value = '';
        }
    }
    async function download(file: DocumentSummary) {
        if (downloadingId)
            return;
        setDownloadingId(file.id);
        setError('');
        try {
            await downloadDocument(file);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Download failed. Please try again.');
        }
        finally {
            setDownloadingId(null);
        }
    }
    async function remove(file: DocumentSummary) {
        if (deletingId || !window.confirm(`Permanently delete “${file.originalFilename}”? This cannot be undone.`))
            return;
        setDeletingId(file.id);
        setError('');
        setNotice('');
        try {
            await deleteDocument(file.id);
            setDocuments(current => current.filter(item => item.id !== file.id));
            setSelectedId(current => current === file.id ? null : current);
            setNotice(`“${file.originalFilename}” was deleted.`);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Deletion failed. Please try again.');
        }
        finally {
            setDeletingId(null);
        }
    }
    return <div className="dashboard">
    <a className="skip-link" href="#main-content">Skip to documents</a>
    <header className="site-header"><div className="header-top"><a className="brand" href="/" aria-label="FolioCrate home">FolioCrate<span className="brand-dot">.</span></a><AccountMenu email={user.email} onLogout={onLogout}/></div>
      <div className="header-bottom"><nav aria-label="Main navigation"><a className="nav-active" href="#main-content" aria-current="page">Dashboard</a></nav><div className="search-field"><Icon name="search" size={19}/><input aria-label="Search documents by filename" placeholder="Search your files…" type="search" value={query} onChange={event => { const value = event.target.value; setQuery(value); if (selected && !selected.originalFilename.toLowerCase().includes(value.trim().toLowerCase()))
        setSelectedId(null); }}/>{query && <button className="icon-button" aria-label="Clear search" onClick={() => setQuery('')}><Icon name="close" size={17}/></button>}</div></div>
    </header>
    <main id="main-content" className="dashboard-main" onDragEnter={event => { if (event.dataTransfer.types.includes('Files')) {
        event.preventDefault();
        dragDepth.current++;
        setDragging(true);
    } }} onDragOver={event => { if (event.dataTransfer.types.includes('Files'))
        event.preventDefault(); }} onDragLeave={event => { event.preventDefault(); dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current)
        setDragging(false); }} onDrop={event => { event.preventDefault(); dragDepth.current = 0; setDragging(false); void upload(event.dataTransfer.files); }}>
      <div className="page-heading"><div><span className="eyebrow">YOUR PERSONAL WORKSPACE</span><h1>A place for every document.</h1><p>Keep your important files close, and everything in order.</p></div><button className="button primary upload-button" disabled={uploading || loading || !!loadError} onClick={() => input.current?.click()}><Icon name="upload"/>{uploading ? 'Uploading…' : 'Upload document'}</button></div>
      <input className="visually-hidden" ref={input} type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" aria-label="Choose a document to upload" tabIndex={-1} onChange={event => { void upload(event.target.files); event.target.value = ''; }}/>
      <div className="upload-hint"><Icon name="upload" size={14}/> Drop a file anywhere here, or choose Upload document <span>PDF, Word, PNG, JPEG · Up to 10 MB</span></div>
      <div aria-live="polite">{uploading && <p className="feedback" role="status">Uploading your document. Please keep this page open.</p>}{notice && <p className="feedback success" role="status"><Icon name="check" size={18}/>{notice}</p>}</div>
      {error && <p className="feedback error" role="alert">{error}</p>}
      {loadError && <div className="feedback error" role="alert">{loadError}<button className="text-button" onClick={() => { setLoading(true); setLoadError(''); setReload(value => value + 1); }}>Try again</button></div>}
      <div className={`workspace${selected ? ' has-details' : ''}`}><div className="workspace-content" aria-busy={loading}>
        <section aria-labelledby="recent-title"><div className="section-heading"><h2 id="recent-title">Added recently</h2><span>{query ? 'Matching documents' : 'Your latest uploads'}</span></div>
          {loading ? <div className="recent-grid">{Array.from({ length: 6 }, (_, i) => <div className="skeleton file-skeleton" key={i}/>)}</div> : !loadError && (filtered.length ? <div className="recent-grid">{filtered.slice(0, 6).map(file => <FileCard key={file.id} document={file} selected={file.id === selectedId} onSelect={trigger => select(file, trigger)} />)}</div> : <div className="empty-state"><span className="empty-icon"><Icon name={query ? 'search' : 'file'} size={30}/></span><h3>{query ? 'No matching documents' : 'Your workspace starts here'}</h3><p>{query ? 'Try another filename or clear your search.' : 'Upload your first document to give it a home.'}</p><button className="text-button" onClick={() => query ? setQuery('') : input.current?.click()}>{query ? 'Clear search' : 'Upload a document'}<Icon name="arrow" size={16}/></button></div>)}
        </section>
        <section className="summary-section" aria-labelledby="summary-title"><div className="section-heading"><h2 id="summary-title">Summary</h2><span>At a glance</span></div><div className="summary-grid">
          <div className="stat"><Icon name="file" size={30}/><div><strong>{loading || loadError ? '—' : stats.total}</strong><span>Total files</span></div></div>
          <div className="stat"><Icon name="storage" size={32}/><div><strong>{loading || loadError ? '—' : formatFileSize(stats.sizeBytes)}</strong><span>Storage used</span></div></div>
          <div className="stat"><Icon name="clock" size={32}/><div><strong>{loading || loadError ? '—' : stats.recent}</strong><span>Uploads in the last 7 days</span></div></div>
        </div></section>
        <section aria-labelledby="files-title"><div className="section-heading"><h2 id="files-title">All files</h2><span>{!loading && !loadError && `${filtered.length} ${filtered.length === 1 ? 'document' : 'documents'}`}</span></div>
          <DocumentTable documents={filtered} selectedId={selectedId} loading={loading} loadError={loadError} query={query} downloading={!!downloadingId} deleting={!!deletingId} onSelect={select} onDownload={file => void download(file)} onDelete={file => void remove(file)} />
        </section>
        <footer className="dashboard-footer"><span>FolioCrate</span><p>A little more organized. A lot more peace of mind.</p></footer>
      </div><div className="details-slot">{selected && <DocumentDetails key={selected.id} document={selected} onClose={closeDetails} onDownload={() => void download(selected)} onDelete={() => void remove(selected)} downloading={!!downloadingId} deleting={!!deletingId} actionError={error}/>}</div></div>
      {dragging && <div className="drop-overlay"><Icon name="upload" size={48}/><h2>Drop your document here</h2><p>PDF, Word, PNG, JPEG · Up to 10 MB</p></div>}
    </main>
  </div>;
}
