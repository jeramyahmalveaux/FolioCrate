import type { DocumentSummary } from '../api/fileApi';
import { formatDate, formatFileSize } from '../utils/documents';
import FileIcon from './FileIcon';
import Icon from './Icon';

interface Props {
  documents: DocumentSummary[];
  selectedId: string | null;
  loading: boolean;
  loadError: string;
  query: string;
  downloading: boolean;
  deleting: boolean;
  onSelect: (file: DocumentSummary, trigger: HTMLButtonElement) => void;
  onDownload: (file: DocumentSummary) => void;
  onDelete: (file: DocumentSummary) => void;
}

export default function DocumentTable({ documents, selectedId, loading, loadError, query, downloading, deleting, onSelect, onDownload, onDelete }: Props) {
  return (
    <div className="file-table">
      <table>
        <thead>
          <tr>
            <th scope="col">File name</th>
            <th scope="col">Date uploaded</th>
            <th scope="col">File size</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {!loading && !loadError && documents.map(file => (
            <tr key={file.id} className={file.id === selectedId ? 'selected' : ''}>
              <td>
                <button className="file-name-button" onClick={event => onSelect(file, event.currentTarget)} aria-pressed={file.id === selectedId}>
                  <FileIcon document={file} />
                  <span title={file.originalFilename}>{file.originalFilename}</span>
                </button>
              </td>
              <td className="date-cell">{formatDate(file.uploadedAt)}</td>
              <td>{formatFileSize(file.sizeBytes)}</td>
              <td>
                <div className="row-actions">
                  <button className="icon-button" disabled={downloading} onClick={() => onDownload(file)} aria-label={`Download ${file.originalFilename}`} title="Download">
                    <Icon name="download" size={18} />
                  </button>
                  <button className="icon-button delete-action" disabled={deleting} onClick={() => onDelete(file)} aria-label={`Delete ${file.originalFilename}`} title="Delete">
                    <Icon name="trash" size={18} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {loading && <div className="table-loading" role="status"><span className="spinner" />Loading your documents…</div>}
      {!loading && !loadError && !documents.length && <p className="table-empty">{query ? 'No files match your search.' : 'Your uploaded documents will appear here.'}</p>}
    </div>
  );
}
